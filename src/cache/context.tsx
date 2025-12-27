/**
 * FluxCache Context Provider
 * 
 * Provides global cache configuration and access to the cache store
 * throughout the React component tree.
 */

import React, { createContext, useContext, useCallback, useMemo, ReactNode } from 'react';
import { cacheStore, serializeKey } from './store';
import { FluxCacheConfig, QueryKey, UseFetchOptions, CacheSubscriber } from '../types';

/**
 * Context value type
 */
interface FluxCacheContextValue {
  /** Default options for queries */
  defaultOptions: Partial<UseFetchOptions<unknown>>;
  /** Invalidate queries matching a key pattern */
  invalidateQueries: (keys: QueryKey | QueryKey[]) => void;
  /** Prefetch data into cache */
  prefetchQuery: <TData>(
    key: QueryKey,
    fetcher: () => Promise<TData>,
    options?: Partial<UseFetchOptions<TData>>
  ) => Promise<void>;
  /** Set query data directly */
  setQueryData: <TData>(key: QueryKey, data: TData | ((prev: TData | undefined) => TData)) => void;
  /** Get query data from cache */
  getQueryData: <TData>(key: QueryKey) => TData | undefined;
  /** Clear all cache */
  clear: () => void;
  /** Subscribe to cache events */
  subscribe: (subscriber: CacheSubscriber) => () => void;
}

const FluxCacheContext = createContext<FluxCacheContextValue | null>(null);

/**
 * Default configuration
 */
const defaultConfig: FluxCacheConfig = {
  defaultOptions: {
    staleTime: 0,
    cacheTime: 5 * 60 * 1000,
    retryCount: 3,
    retryDelay: 1000,
    refetchOnFocus: true,
    refetchOnReconnect: true,
    dedupe: true,
  },
  devtools: process.env.NODE_ENV === 'development',
};

/**
 * FluxCache Provider Props
 */
interface FluxCacheProviderProps {
  children: ReactNode;
  config?: FluxCacheConfig;
}

/**
 * FluxCache Provider Component
 */
export function FluxCacheProvider({
  children,
  config = {},
}: FluxCacheProviderProps): React.ReactElement {
  const mergedConfig = useMemo(
    () => ({
      ...defaultConfig,
      ...config,
      defaultOptions: {
        ...defaultConfig.defaultOptions,
        ...config.defaultOptions,
      },
    }),
    [config]
  );

  const invalidateQueries = useCallback((keys: QueryKey | QueryKey[]) => {
    const keyArray = Array.isArray(keys) && typeof keys[0] !== 'string' 
      ? keys as QueryKey[]
      : [keys as QueryKey];
    
    keyArray.forEach((key) => {
      const serialized = serializeKey(key);
      cacheStore.invalidate(key);
      cacheStore.invalidateMatching((k) => k.startsWith(serialized));
    });
  }, []);

  const prefetchQuery = useCallback(
    async <TData,>(
      key: QueryKey,
      fetcher: () => Promise<TData>,
      options?: Partial<UseFetchOptions<TData>>
    ): Promise<void> => {
      const existing = cacheStore.get<TData>(key);
      const status = cacheStore.getCacheStatus(key);

      if (existing && status === 'fresh') {
        return;
      }

      try {
        const data = await fetcher();
        cacheStore.set(key, data, {
          staleTime: options?.staleTime ?? mergedConfig.defaultOptions?.staleTime,
          cacheTime: options?.cacheTime ?? mergedConfig.defaultOptions?.cacheTime,
          persist: options?.persist,
        });
      } catch (error) {
        if (mergedConfig.devtools) {
          console.warn('Prefetch failed for key:', key, error);
        }
      }
    },
    [mergedConfig]
  );

  const setQueryData = useCallback(
    <TData,>(key: QueryKey, data: TData | ((prev: TData | undefined) => TData)) => {
      const existing = cacheStore.get<TData>(key);
      const newData = typeof data === 'function'
        ? (data as (prev: TData | undefined) => TData)(existing?.data)
        : data;
      
      cacheStore.set(key, newData, {
        staleTime: mergedConfig.defaultOptions?.staleTime,
        cacheTime: mergedConfig.defaultOptions?.cacheTime,
      });
    },
    [mergedConfig]
  );

  const getQueryData = useCallback(<TData,>(key: QueryKey): TData | undefined => {
    return cacheStore.get<TData>(key)?.data;
  }, []);

  const clear = useCallback(() => {
    cacheStore.clear();
  }, []);

  const subscribe = useCallback((subscriber: CacheSubscriber) => {
    return cacheStore.subscribe(subscriber);
  }, []);

  const contextValue = useMemo(
    () => ({
      defaultOptions: mergedConfig.defaultOptions || {},
      invalidateQueries,
      prefetchQuery,
      setQueryData,
      getQueryData,
      clear,
      subscribe,
    }),
    [mergedConfig, invalidateQueries, prefetchQuery, setQueryData, getQueryData, clear, subscribe]
  );

  return (
    <FluxCacheContext.Provider value={contextValue}>
      {children}
    </FluxCacheContext.Provider>
  );
}

/**
 * Hook to access FluxCache context
 */
export function useFluxCache(): FluxCacheContextValue {
  const context = useContext(FluxCacheContext);
  
  if (!context) {
    throw new Error('useFluxCache must be used within a FluxCacheProvider');
  }
  
  return context;
}

/**
 * Hook to invalidate queries
 */
export function useInvalidateQueries(): (keys: QueryKey | QueryKey[]) => void {
  const { invalidateQueries } = useFluxCache();
  return invalidateQueries;
}

/**
 * Hook to set query data directly
 */
export function useSetQueryData<TData>(): (
  key: QueryKey,
  data: TData | ((prev: TData | undefined) => TData)
) => void {
  const { setQueryData } = useFluxCache();
  return setQueryData;
}

/**
 * Hook to get query data from cache
 */
export function useGetQueryData<TData>(): (key: QueryKey) => TData | undefined {
  const { getQueryData } = useFluxCache();
  return getQueryData as (key: QueryKey) => TData | undefined;
}
