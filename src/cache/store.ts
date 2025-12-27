/**
 * FluxCache Store - Core caching logic
 * 
 * Implements stale-while-revalidate caching with:
 * - Request deduplication
 * - Background revalidation
 * - Cache invalidation
 * - Optional localStorage persistence
 */

import { CacheEntry, CacheOptions, CacheStatus, CacheSubscriber, CacheEvent, QueryKey } from '../types';

/**
 * Serialize query key to string for storage
 */
export function serializeKey(key: QueryKey): string {
  if (typeof key === 'string') return key;
  return JSON.stringify(key);
}

/**
 * Deserialize string back to query key
 */
export function deserializeKey(key: string): QueryKey {
  try {
    return JSON.parse(key);
  } catch {
    return key;
  }
}

/**
 * FluxCache Store Class
 */
export class FluxCacheStore {
  private cache = new Map<string, CacheEntry<unknown>>();
  private subscribers = new Set<CacheSubscriber>();
  private pendingRequests = new Map<string, Promise<unknown>>();

  /**
   * Get cached data
   */
  get<TData>(key: QueryKey): CacheEntry<TData> | undefined {
    const serialized = serializeKey(key);
    const entry = this.cache.get(serialized);
    
    if (!entry) return undefined;
    
    // Check if cache has expired
    const now = Date.now();
    if (now - entry.timestamp > entry.cacheTime) {
      this.cache.delete(serialized);
      return undefined;
    }
    
    return entry as CacheEntry<TData>;
  }

  /**
   * Set cached data
   */
  set<TData>(
    key: QueryKey,
    data: TData,
    options: CacheOptions = {}
  ): void {
    const serialized = serializeKey(key);
    const { staleTime = 0, cacheTime = 5 * 60 * 1000, persist = false, persistKey } = options;

    const entry: CacheEntry<TData> = {
      data,
      timestamp: Date.now(),
      staleTime,
      cacheTime,
      error: null,
      isRevalidating: false,
    };

    this.cache.set(serialized, entry);

    // Persist to localStorage if enabled
    if (persist) {
      try {
        const storageKey = persistKey || `flux_cache_${serialized}`;
        localStorage.setItem(storageKey, JSON.stringify(entry));
      } catch (e) {
        console.warn('Failed to persist cache:', e);
      }
    }

    this.notify({ type: 'set', key: serialized, timestamp: Date.now() });
  }

  /**
   * Get cache status for a key
   */
  getCacheStatus(key: QueryKey): CacheStatus | null {
    const entry = this.get(key);
    if (!entry) return null;

    const now = Date.now();
    const age = now - entry.timestamp;

    if (age < entry.staleTime) return 'fresh';
    if (age < entry.cacheTime) return 'stale';
    return 'expired';
  }

  /**
   * Invalidate cache entry
   */
  invalidate(key: QueryKey): void {
    const serialized = serializeKey(key);
    this.cache.delete(serialized);
    this.notify({ type: 'invalidate', key: serialized, timestamp: Date.now() });
  }

  /**
   * Invalidate entries matching a predicate
   */
  invalidateMatching(predicate: (key: string) => boolean): void {
    for (const key of this.cache.keys()) {
      if (predicate(key)) {
        this.cache.delete(key);
        this.notify({ type: 'invalidate', key, timestamp: Date.now() });
      }
    }
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear();
    this.notify({ type: 'clear', timestamp: Date.now() });
  }

  /**
   * Subscribe to cache events
   */
  subscribe(subscriber: CacheSubscriber): () => void {
    this.subscribers.add(subscriber);
    return () => this.subscribers.delete(subscriber);
  }

  /**
   * Notify all subscribers
   */
  private notify(event: CacheEvent): void {
    this.subscribers.forEach((sub) => sub(event));
  }

  /**
   * Deduplicate requests - returns existing promise if one is pending
   */
  dedupe<TData>(key: QueryKey, fetcher: () => Promise<TData>): Promise<TData> {
    const serialized = serializeKey(key);
    
    const pending = this.pendingRequests.get(serialized);
    if (pending) {
      return pending as Promise<TData>;
    }

    const promise = fetcher().finally(() => {
      this.pendingRequests.delete(serialized);
    });

    this.pendingRequests.set(serialized, promise);
    return promise;
  }

  /**
   * Get snapshot for useSyncExternalStore
   */
  getSnapshot<TData>(key: QueryKey): CacheEntry<TData> | undefined {
    return this.get<TData>(key);
  }

  /**
   * Load persisted cache from localStorage
   */
  loadPersisted(key: QueryKey, persistKey?: string): void {
    const serialized = serializeKey(key);
    const storageKey = persistKey || `flux_cache_${serialized}`;
    
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const entry = JSON.parse(stored) as CacheEntry<unknown>;
        // Only restore if not expired
        if (Date.now() - entry.timestamp < entry.cacheTime) {
          this.cache.set(serialized, entry);
        }
      }
    } catch (e) {
      console.warn('Failed to load persisted cache:', e);
    }
  }
}

// Singleton instance
export const cacheStore = new FluxCacheStore();
