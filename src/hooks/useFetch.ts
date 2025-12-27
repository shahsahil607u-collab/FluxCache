/**
 * useFetch Hook - SWR-style data fetching
 * 
 * Features:
 * - Stale-while-revalidate caching
 * - Request deduplication
 * - Automatic revalidation
 * - Retry logic with exponential backoff
 * - Focus/reconnect refetching
 */

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { cacheStore, serializeKey } from '../cache';
import { useFluxCache } from '../cache/context';
import {
  Fetcher,
  FluxError,
  FluxErrorCode,
  QueryKey,
  UseFetchOptions,
  UseFetchResult,
  CacheStatus,
} from '../types';

/**
 * Creates a FluxError from an unknown error
 */
function createFluxError(error: unknown): FluxError {
  if (error instanceof FluxError) {
    return error;
  }

  if (error instanceof Error) {
    if (error.message === 'Failed to fetch' || error.name === 'TypeError') {
      return new FluxError('Network error occurred', 'NETWORK_ERROR', undefined, error);
    }
    return new FluxError(error.message, 'UNKNOWN_ERROR', undefined, error);
  }

  return new FluxError('An unknown error occurred', 'UNKNOWN_ERROR', undefined, error);
}

/**
 * Sleep utility for retry delays
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * useFetch hook for data fetching with caching
 */
export function useFetch<TData>(
  queryKey: QueryKey,
  fetcher: Fetcher<TData, QueryKey>,
  options: UseFetchOptions<TData> = {}
): UseFetchResult<TData> {
  const { defaultOptions } = useFluxCache();
  
  const mergedOptions = {
    enabled: true,
    staleTime: defaultOptions.staleTime ?? 0,
    cacheTime: defaultOptions.cacheTime ?? 5 * 60 * 1000,
    retryCount: defaultOptions.retryCount ?? 3,
    retryDelay: defaultOptions.retryDelay ?? 1000,
    refetchOnFocus: defaultOptions.refetchOnFocus ?? true,
    refetchOnReconnect: defaultOptions.refetchOnReconnect ?? true,
    dedupe: defaultOptions.dedupe ?? true,
    keepPreviousData: false,
    ...options,
  };

  const {
    enabled,
    staleTime,
    cacheTime,
    retryCount,
    retryDelay,
    refetchInterval,
    refetchOnFocus,
    refetchOnReconnect,
    dedupe,
    onSuccess,
    onError,
    onSettled,
    initialData,
    keepPreviousData,
    persist,
  } = mergedOptions;

  const serializedKey = serializeKey(queryKey);
  const mountedRef = useRef(true);
  const fetchCountRef = useRef(0);

  // Local state for loading and error
  const [isLoading, setIsLoading] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<FluxError | null>(null);
  const [localData, setLocalData] = useState<TData | undefined>(() => {
    const cached = cacheStore.get<TData>(queryKey);
    return cached?.data ?? initialData;
  });

  // Subscribe to cache changes
  const data = useSyncExternalStore(
    useCallback(
      (onStoreChange) => cacheStore.subscribe(() => onStoreChange()),
      []
    ),
    useCallback(() => {
      const cached = cacheStore.get<TData>(queryKey);
      return cached?.data ?? localData;
    }, [serializedKey, localData])
  );

  // Get cache status
  const status = cacheStore.getCacheStatus(queryKey);

  /**
   * Fetch data with retry logic
   */
  const fetchData = useCallback(
    async (isBackground = false): Promise<TData | undefined> => {
      if (!enabled) return undefined;

      const fetchId = ++fetchCountRef.current;
      
      if (!isBackground) {
        setIsLoading(true);
      }
      setIsValidating(true);
      setError(null);

      let lastError: FluxError | null = null;
      let attempts = 0;

      while (attempts <= retryCount) {
        try {
          const fetchFn = async () => {
            const result = await fetcher(queryKey);
            return result;
          };

          const result = dedupe
            ? await cacheStore.dedupe(queryKey, fetchFn)
            : await fetchFn();

          // Only update if this is still the latest fetch
          if (fetchCountRef.current === fetchId && mountedRef.current) {
            cacheStore.set(queryKey, result, { staleTime, cacheTime, persist });
            setLocalData(result);
            setError(null);
            setIsLoading(false);
            setIsValidating(false);
            onSuccess?.(result);
            onSettled?.(result, null);
          }

          return result;
        } catch (err) {
          lastError = createFluxError(err);
          attempts++;

          if (attempts <= retryCount) {
            const delay = typeof retryDelay === 'function' 
              ? retryDelay(attempts) 
              : retryDelay * Math.pow(2, attempts - 1);
            await sleep(delay);
          }
        }
      }

      // All retries failed
      if (fetchCountRef.current === fetchId && mountedRef.current) {
        setError(lastError);
        setIsLoading(false);
        setIsValidating(false);
        onError?.(lastError!);
        onSettled?.(undefined, lastError);
      }

      return undefined;
    },
    [
      enabled,
      serializedKey,
      fetcher,
      retryCount,
      retryDelay,
      staleTime,
      cacheTime,
      dedupe,
      persist,
      onSuccess,
      onError,
      onSettled,
    ]
  );

  /**
   * Mutate function for manual revalidation
   */
  const mutate = useCallback(
    async (
      newData?: TData | Promise<TData> | ((current: TData | undefined) => TData | Promise<TData>),
      options?: { revalidate?: boolean }
    ): Promise<TData | undefined> => {
      const { revalidate = true } = options || {};

      if (newData !== undefined) {
        let resolvedData: TData;

        if (typeof newData === 'function') {
          const fn = newData as (current: TData | undefined) => TData | Promise<TData>;
          resolvedData = await fn(data);
        } else {
          resolvedData = await newData;
        }

        cacheStore.set(queryKey, resolvedData, { staleTime, cacheTime, persist });
        setLocalData(resolvedData);

        if (!revalidate) {
          return resolvedData;
        }
      }

      return fetchData(true);
    },
    [queryKey, data, staleTime, cacheTime, persist, fetchData]
  );

  // Initial fetch
  useEffect(() => {
    if (!enabled) return;

    const cached = cacheStore.get<TData>(queryKey);
    const cacheStatus = cacheStore.getCacheStatus(queryKey);

    // Fetch if no cache or stale
    if (!cached || cacheStatus !== 'fresh') {
      fetchData(!cached);
    }
  }, [serializedKey, enabled]);

  // Refetch on focus
  useEffect(() => {
    if (!refetchOnFocus || !enabled) return;

    const handleFocus = () => {
      const cacheStatus = cacheStore.getCacheStatus(queryKey);
      if (cacheStatus !== 'fresh') {
        fetchData(true);
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [serializedKey, refetchOnFocus, enabled]);

  // Refetch on reconnect
  useEffect(() => {
    if (!refetchOnReconnect || !enabled) return;

    const handleOnline = () => {
      fetchData(true);
    };

    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [serializedKey, refetchOnReconnect, enabled]);

  // Refetch interval
  useEffect(() => {
    if (!refetchInterval || !enabled) return;

    const intervalId = setInterval(() => {
      fetchData(true);
    }, refetchInterval);

    return () => clearInterval(intervalId);
  }, [serializedKey, refetchInterval, enabled]);

  // Cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  return {
    data,
    isLoading: isLoading && !data,
    isInitialLoading: isLoading && !data,
    isValidating,
    error,
    mutate,
    status,
  };
}
