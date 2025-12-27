/**
 * useMutation Hook - Mutation handling with optimistic updates
 * 
 * Features:
 * - Optimistic UI updates
 * - Automatic rollback on failure
 * - Loading and error states
 * - Retry logic
 */

import { useState, useCallback, useRef } from 'react';
import {
  MutationFn,
  UseMutationOptions,
  UseMutationResult,
  FluxError,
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

/**
 * useMutation hook for data mutations
 */
export function useMutation<TData, TVariables>(
  mutationFn: MutationFn<TData, TVariables>,
  options: UseMutationOptions<TData, TVariables> = {}
): UseMutationResult<TData, TVariables> {
  const {
    onMutate,
    onSuccess,
    onError,
    onSettled,
    retryCount = 0,
    retryDelay = 1000,
  } = options;

  const [state, setState] = useState<{
    data: TData | undefined;
    error: FluxError | null;
    isLoading: boolean;
    isSuccess: boolean;
    isError: boolean;
  }>({
    data: undefined,
    error: null,
    isLoading: false,
    isSuccess: false,
    isError: false,
  });

  const mountedRef = useRef(true);

  /**
   * Reset mutation state
   */
  const reset = useCallback(() => {
    setState({
      data: undefined,
      error: null,
      isLoading: false,
      isSuccess: false,
      isError: false,
    });
  }, []);

  /**
   * Execute mutation with retry logic
   */
  const executeMutation = useCallback(
    async (variables: TVariables): Promise<TData> => {
      let context: unknown;
      let lastError: FluxError | null = null;
      let attempts = 0;

      setState((prev) => ({
        ...prev,
        isLoading: true,
        isSuccess: false,
        isError: false,
        error: null,
      }));

      try {
        // Call onMutate for optimistic updates
        if (onMutate) {
          context = await onMutate(variables);
        }

        while (attempts <= retryCount) {
          try {
            const result = await mutationFn(variables);

            if (mountedRef.current) {
              setState({
                data: result,
                error: null,
                isLoading: false,
                isSuccess: true,
                isError: false,
              });
            }

            await onSuccess?.(result, variables, context);
            await onSettled?.(result, null, variables, context);

            return result;
          } catch (err) {
            lastError = createFluxError(err);
            attempts++;

            if (attempts <= retryCount) {
              await new Promise((resolve) =>
                setTimeout(resolve, retryDelay * Math.pow(2, attempts - 1))
              );
            }
          }
        }

        // All retries failed
        throw lastError;
      } catch (err) {
        const error = createFluxError(err);

        if (mountedRef.current) {
          setState({
            data: undefined,
            error,
            isLoading: false,
            isSuccess: false,
            isError: true,
          });
        }

        await onError?.(error, variables, context);
        await onSettled?.(undefined, error, variables, context);

        throw error;
      }
    },
    [mutationFn, onMutate, onSuccess, onError, onSettled, retryCount, retryDelay]
  );

  /**
   * Mutate function that throws on error
   */
  const mutate = useCallback(
    (variables: TVariables): Promise<TData> => {
      return executeMutation(variables);
    },
    [executeMutation]
  );

  /**
   * MutateAsync - same as mutate but explicitly named
   */
  const mutateAsync = useCallback(
    (variables: TVariables): Promise<TData> => {
      return executeMutation(variables);
    },
    [executeMutation]
  );

  return {
    mutate,
    mutateAsync,
    reset,
    data: state.data,
    error: state.error,
    isLoading: state.isLoading,
    isSuccess: state.isSuccess,
    isError: state.isError,
    isIdle: !state.isLoading && !state.isSuccess && !state.isError,
  };
}
