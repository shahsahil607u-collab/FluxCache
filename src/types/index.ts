/**
 * Core Types for FluxCache Data Fetching System
 * 
 * This module defines all TypeScript types used throughout the application
 * for type-safe data fetching, caching, and state management.
 */

// ============================================================================
// Cache Types
// ============================================================================

/**
 * Represents the state of cached data
 */
export type CacheStatus = 'fresh' | 'stale' | 'expired';

/**
 * Cache entry structure for storing fetched data
 */
export interface CacheEntry<TData> {
  /** The cached data */
  data: TData;
  /** Timestamp when the data was cached */
  timestamp: number;
  /** Time-to-live in milliseconds before data becomes stale */
  staleTime: number;
  /** Time in milliseconds before data is considered expired */
  cacheTime: number;
  /** Error from the last fetch attempt, if any */
  error: FluxError | null;
  /** Whether a background revalidation is in progress */
  isRevalidating: boolean;
}

/**
 * Options for cache configuration
 */
export interface CacheOptions {
  /** Time in ms before data is considered stale (default: 0) */
  staleTime?: number;
  /** Time in ms before cache entry is garbage collected (default: 5 minutes) */
  cacheTime?: number;
  /** Whether to persist cache to localStorage */
  persist?: boolean;
  /** Custom storage key prefix for persistence */
  persistKey?: string;
}

// ============================================================================
// Fetch Types
// ============================================================================

/**
 * Query key - Used to uniquely identify cached queries
 * Can be a string or array of strings/numbers/objects
 */
export type QueryKey = string | readonly unknown[];

/**
 * Fetcher function type - Returns a promise of data
 */
export type Fetcher<TData, TKey extends QueryKey = QueryKey> = (
  key: TKey
) => Promise<TData> | TData;

/**
 * Options for useFetch hook
 */
export interface UseFetchOptions<TData> {
  /** Whether the query is enabled (default: true) */
  enabled?: boolean;
  /** Time in ms before data is considered stale */
  staleTime?: number;
  /** Time in ms before cache entry is garbage collected */
  cacheTime?: number;
  /** Number of retry attempts on failure */
  retryCount?: number;
  /** Delay in ms between retries (can be a function for exponential backoff) */
  retryDelay?: number | ((attempt: number) => number);
  /** Refetch interval in ms (0 = disabled) */
  refetchInterval?: number;
  /** Refetch on window focus */
  refetchOnFocus?: boolean;
  /** Refetch on network reconnection */
  refetchOnReconnect?: boolean;
  /** Deduplicate identical requests */
  dedupe?: boolean;
  /** Persist to localStorage */
  persist?: boolean;
  /** Callback on success */
  onSuccess?: (data: TData) => void;
  /** Callback on error */
  onError?: (error: FluxError) => void;
  /** Callback on settlement (success or error) */
  onSettled?: (data: TData | undefined, error: FluxError | null) => void;
  /** Initial data */
  initialData?: TData;
  /** Keep previous data while fetching new data */
  keepPreviousData?: boolean;
}

/**
 * Result object from useFetch hook
 */
export interface UseFetchResult<TData> {
  /** The fetched data */
  data: TData | undefined;
  /** Loading state */
  isLoading: boolean;
  /** Error object if request failed */
  error: FluxError | null;
  /** Whether data is being validated in background */
  isValidating: boolean;
  /** Whether this is the first fetch */
  isInitialLoading: boolean;
  /** Manual refetch function */
  mutate: (
    data?: TData | Promise<TData> | ((current: TData | undefined) => TData | Promise<TData>),
    options?: { revalidate?: boolean }
  ) => Promise<TData | undefined>;
  /** Cache status */
  status: CacheStatus | null;
}

// ============================================================================
// Mutation Types
// ============================================================================

/**
 * Mutation function type
 */
export type MutationFn<TData, TVariables> = (variables: TVariables) => Promise<TData>;

/**
 * Options for useMutation hook
 */
export interface UseMutationOptions<TData, TVariables, TError = FluxError> {
  /** Callback before mutation */
  onMutate?: (variables: TVariables) => Promise<unknown> | unknown;
  /** Callback on success */
  onSuccess?: (data: TData, variables: TVariables, context: unknown) => Promise<void> | void;
  /** Callback on error */
  onError?: (error: TError, variables: TVariables, context: unknown) => Promise<void> | void;
  /** Callback on settlement */
  onSettled?: (
    data: TData | undefined,
    error: TError | null,
    variables: TVariables,
    context: unknown
  ) => Promise<void> | void;
  /** Retry count */
  retryCount?: number;
  /** Retry delay */
  retryDelay?: number;
}

/**
 * Result object from useMutation hook
 */
export interface UseMutationResult<TData, TVariables> {
  /** Mutation trigger function */
  mutate: (variables: TVariables) => Promise<TData>;
  /** Mutate without throwing errors */
  mutateAsync: (variables: TVariables) => Promise<TData>;
  /** Reset mutation state */
  reset: () => void;
  /** The mutation result data */
  data: TData | undefined;
  /** Error from mutation */
  error: FluxError | null;
  /** Loading state */
  isLoading: boolean;
  /** Success state */
  isSuccess: boolean;
  /** Error state */
  isError: boolean;
  /** Idle state */
  isIdle: boolean;
}

// ============================================================================
// Infinite Query Types
// ============================================================================

/**
 * Page param type for infinite queries
 */
export type PageParam = number | string | null | undefined;

/**
 * Options for useInfiniteQuery hook
 */
export interface UseInfiniteQueryOptions<TData, TPageParam = PageParam>
  extends Omit<UseFetchOptions<TData>, 'initialData'> {
  /** Function to get next page param */
  getNextPageParam?: (lastPage: TData, allPages: TData[]) => TPageParam | undefined;
  /** Function to get previous page param */
  getPreviousPageParam?: (firstPage: TData, allPages: TData[]) => TPageParam | undefined;
  /** Initial page param */
  initialPageParam?: TPageParam;
}

/**
 * Result from useInfiniteQuery hook
 */
export interface UseInfiniteQueryResult<TData> extends Omit<UseFetchResult<TData[]>, 'mutate'> {
  /** All pages of data */
  data: TData[] | undefined;
  /** Fetch next page */
  fetchNextPage: () => Promise<void>;
  /** Fetch previous page */
  fetchPreviousPage: () => Promise<void>;
  /** Whether there's a next page */
  hasNextPage: boolean;
  /** Whether there's a previous page */
  hasPreviousPage: boolean;
  /** Loading next page */
  isFetchingNextPage: boolean;
  /** Loading previous page */
  isFetchingPreviousPage: boolean;
}

// ============================================================================
// Error Types
// ============================================================================

/**
 * Error codes for categorizing errors
 */
export type FluxErrorCode =
  | 'NETWORK_ERROR'
  | 'TIMEOUT_ERROR'
  | 'PARSE_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'SERVER_ERROR'
  | 'UNKNOWN_ERROR'
  | 'VALIDATION_ERROR'
  | 'ABORT_ERROR';

/**
 * Custom error class for FluxCache
 */
export class FluxError extends Error {
  code: FluxErrorCode;
  status?: number;
  cause?: unknown;

  constructor(
    message: string,
    code: FluxErrorCode = 'UNKNOWN_ERROR',
    status?: number,
    cause?: unknown
  ) {
    super(message);
    this.name = 'FluxError';
    this.code = code;
    this.status = status;
    this.cause = cause;

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, FluxError);
    }
  }
}

// ============================================================================
// Configuration Types
// ============================================================================

/**
 * Global FluxCache configuration
 */
export interface FluxCacheConfig {
  /** Default options for all queries */
  defaultOptions?: Partial<UseFetchOptions<unknown>>;
  /** Enable devtools */
  devtools?: boolean;
}

/**
 * Cache event subscriber
 */
export type CacheSubscriber = (event: CacheEvent) => void;

/**
 * Cache event types
 */
export interface CacheEvent {
  type: 'set' | 'invalidate' | 'clear' | 'expire';
  key?: string;
  timestamp: number;
}

// ============================================================================
// Application Domain Types
// ============================================================================

/**
 * Post entity
 */
export interface Post {
  id: number;
  title: string;
  body: string;
  userId: number;
  createdAt: string;
  updatedAt: string;
  views?: number;
  likes?: number;
  tags: string[];
}

/**
 * User entity
 */
export interface User {
  id: number;
  name: string;
  email: string;
  avatar?: string;
}

/**
 * Comment entity
 */
export interface Comment {
  id: number;
  postId: number;
  userId: number;
  body: string;
  createdAt: string;
}

/**
 * Dashboard statistics
 */
export interface Stats {
  totalPosts: number;
  totalViews: number;
  totalLikes: number;
  avgViewsPerPost: number;
  recentPosts: Post[];
  topPosts: Post[];
}

/**
 * API Response wrapper
 */
export interface ApiResponse<T> {
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

/**
 * Filter and sort options for posts
 */
export interface PostFilters {
  search?: string;
  tags?: string[];
  sortBy?: 'date' | 'views' | 'likes';
  sortOrder?: 'asc' | 'desc';
}
