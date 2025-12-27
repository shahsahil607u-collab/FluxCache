/**
 * usePersistentState Hook
 * 
 * Like useState but persists to localStorage
 */

import { useState, useEffect, useCallback } from 'react';

/**
 * Hook for state that persists across page reloads
 */
export function usePersistentState<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void] {
  // Initialize state from localStorage or use initial value
  const [state, setState] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    
    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn(`Failed to load state for key "${key}":`, e);
    }
    
    return initialValue;
  });

  // Persist to localStorage whenever state changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch (e) {
      console.warn(`Failed to persist state for key "${key}":`, e);
    }
  }, [key, state]);

  // Wrapped setter that handles function updates
  const setPersistentState = useCallback(
    (value: T | ((prev: T) => T)) => {
      setState((prev) => {
        const newValue = typeof value === 'function' 
          ? (value as (prev: T) => T)(prev) 
          : value;
        return newValue;
      });
    },
    []
  );

  return [state, setPersistentState];
}
