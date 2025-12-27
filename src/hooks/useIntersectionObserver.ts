/**
 * useIntersectionObserver Hook
 * 
 * Uses the Intersection Observer API to detect when an element
 * enters the viewport. Perfect for infinite scrolling.
 */

import { useEffect, useRef, RefObject } from 'react';

interface UseIntersectionObserverOptions {
  /** Root element for intersection */
  root?: Element | null;
  /** Margin around root */
  rootMargin?: string;
  /** Visibility threshold (0-1) */
  threshold?: number | number[];
  /** Whether observer is enabled */
  enabled?: boolean;
}

/**
 * useIntersectionObserver hook
 * Returns a ref to attach to the target element
 */
export function useIntersectionObserver<T extends HTMLElement>(
  callback: () => void,
  options: UseIntersectionObserverOptions = {}
): RefObject<T | null> {
  const {
    root = null,
    rootMargin = '0px',
    threshold = 0.1,
    enabled = true,
  } = options;

  const targetRef = useRef<T | null>(null);
  const callbackRef = useRef(callback);

  // Update callback ref
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return;

    const target = targetRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            callbackRef.current();
          }
        });
      },
      {
        root,
        rootMargin,
        threshold,
      }
    );

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, [enabled, root, rootMargin, threshold]);

  return targetRef;
}
