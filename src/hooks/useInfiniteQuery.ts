/**
 * useInfiniteQuery Hook - Infinite scrolling support
 * 
 * Features:
 * - Cursor/offset-based pagination
 * - Automatic page caching
 * - Fetch next/previous page
 * - Loading states for each direction
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { cacheStore, serializeKey } from '../cache';
import { useFluxCache } from '../cache/context';
import {
  QueryKey,
  UseInfiniteQueryOptions,
  UseInfiniteQueryResult,
  FluxError,
  PageParam,
} from '../types';

/**
 * Creates a FluxError from an unknown error
 */
function createFluxError(error: unknown): FluxError {
  if (error instanceof FluxError) {
    return error;
  }

  if (error instanceof Error) {
    return new FluxError(error.message, 'UNKNOWN_ERROR', undefined, error);
  }

  return new FluxError('An unknown error occurred', 'UNKNOWN_ERROR', undefined, error);
}

interface FetcherContext<TPageParam> {
  pageParam: TPageParam;
}

/**
 * useInfiniteQuery hook for paginated data
 */
export function useInfiniteQuery<TData, TPageParam = PageParam>(
  queryKey: QueryKey,
  fetcher: (context: FetcherContext<TPageParam>) => Promise<TData>,
  options: UseInfiniteQueryOptions<TData, TPageParam> = {}
): UseInfiniteQueryResult<TData> {
  const { defaultOptions } = useFluxCache();

  const {
    enabled = true,
    staleTime = defaultOptions.staleTime ?? 0,
    cacheTime = defaultOptions.cacheTime ?? 5 * 60 * 1000,
    getNextPageParam,
    getPreviousPageParam,
    initialPageParam,
    onSuccess,
    onError,
  } = options;

  const serializedKey = serializeKey(queryKey);
  const mountedRef = useRef(true);

  const [pages, setPages] = useState<TData[]>([]);
  const [pageParams, setPageParams] = useState<TPageParam[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);
  const [isFetchingPreviousPage, setIsFetchingPreviousPage] = useState(false);
  const [error, setError] = useState<FluxError | null>(null);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [hasPreviousPage, setHasPreviousPage] = useState(false);

  /**
   * Fetch a single page
   */
  const fetchPage = useCallback(
    async (pageParam: TPageParam): Promise<TData> => {
      const result = await fetcher({ pageParam });
      return result;
    },
    [fetcher]
  );

  /**
   * Fetch initial page
   */
  const fetchInitialPage = useCallback(async () => {
    if (!enabled) return;

    setIsLoading(true);
    setError(null);

    try {
      const firstPageParam = initialPageParam as TPageParam;
      const firstPage = await fetchPage(firstPageParam);

      if (mountedRef.current) {
        setPages([firstPage]);
        setPageParams([firstPageParam]);

        // Determine if there are more pages
        if (getNextPageParam) {
          const nextParam = getNextPageParam(firstPage, [firstPage]);
          setHasNextPage(nextParam !== undefined);
        }

        if (getPreviousPageParam) {
          const prevParam = getPreviousPageParam(firstPage, [firstPage]);
          setHasPreviousPage(prevParam !== undefined);
        }

        // Cache the pages
        cacheStore.set(queryKey, [firstPage], { staleTime, cacheTime });
        
        onSuccess?.(firstPage);
      }
    } catch (err) {
      const fluxError = createFluxError(err);
      if (mountedRef.current) {
        setError(fluxError);
        onError?.(fluxError);
      }
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [enabled, initialPageParam, fetchPage, getNextPageParam, getPreviousPageParam, staleTime, cacheTime, onSuccess, onError, serializedKey]);

  /**
   * Fetch next page
   */
  const fetchNextPage = useCallback(async () => {
    if (!hasNextPage || isFetchingNextPage || !getNextPageParam) return;

    const lastPage = pages[pages.length - 1];
    const nextParam = getNextPageParam(lastPage, pages);

    if (nextParam === undefined) return;

    setIsFetchingNextPage(true);
    setIsValidating(true);

    try {
      const newPage = await fetchPage(nextParam);

      if (mountedRef.current) {
        const newPages = [...pages, newPage];
        const newParams = [...pageParams, nextParam];

        setPages(newPages);
        setPageParams(newParams);

        // Check for more pages
        const nextNextParam = getNextPageParam(newPage, newPages);
        setHasNextPage(nextNextParam !== undefined);

        // Update cache
        cacheStore.set(queryKey, newPages, { staleTime, cacheTime });
      }
    } catch (err) {
      const fluxError = createFluxError(err);
      if (mountedRef.current) {
        setError(fluxError);
      }
    } finally {
      if (mountedRef.current) {
        setIsFetchingNextPage(false);
        setIsValidating(false);
      }
    }
  }, [hasNextPage, isFetchingNextPage, getNextPageParam, pages, pageParams, fetchPage, staleTime, cacheTime, serializedKey]);

  /**
   * Fetch previous page
   */
  const fetchPreviousPage = useCallback(async () => {
    if (!hasPreviousPage || isFetchingPreviousPage || !getPreviousPageParam) return;

    const firstPage = pages[0];
    const prevParam = getPreviousPageParam(firstPage, pages);

    if (prevParam === undefined) return;

    setIsFetchingPreviousPage(true);
    setIsValidating(true);

    try {
      const newPage = await fetchPage(prevParam);

      if (mountedRef.current) {
        const newPages = [newPage, ...pages];
        const newParams = [prevParam, ...pageParams];

        setPages(newPages);
        setPageParams(newParams);

        // Check for more pages
        const nextPrevParam = getPreviousPageParam(newPage, newPages);
        setHasPreviousPage(nextPrevParam !== undefined);

        // Update cache
        cacheStore.set(queryKey, newPages, { staleTime, cacheTime });
      }
    } catch (err) {
      const fluxError = createFluxError(err);
      if (mountedRef.current) {
        setError(fluxError);
      }
    } finally {
      if (mountedRef.current) {
        setIsFetchingPreviousPage(false);
        setIsValidating(false);
      }
    }
  }, [hasPreviousPage, isFetchingPreviousPage, getPreviousPageParam, pages, pageParams, fetchPage, staleTime, cacheTime, serializedKey]);

  // Initial fetch
  useEffect(() => {
    if (enabled && pages.length === 0) {
      fetchInitialPage();
    }
  }, [serializedKey, enabled]);

  // Cleanup
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  return {
    data: pages.length > 0 ? pages : undefined,
    isLoading: isLoading && pages.length === 0,
    isInitialLoading: isLoading && pages.length === 0,
    isValidating,
    error,
    status: null,
    fetchNextPage,
    fetchPreviousPage,
    hasNextPage,
    hasPreviousPage,
    isFetchingNextPage,
    isFetchingPreviousPage,
  };
}
