/**
 * Skeleton Component - Loading placeholder
 * 
 * Provides animated skeleton screens for better perceived performance
 */

import { CSSProperties } from 'react';
import './Skeleton.css';

interface SkeletonProps {
  /** Skeleton variant */
  variant?: 'text' | 'circular' | 'rectangular' | 'rounded';
  /** Width of skeleton */
  width?: string | number;
  /** Height of skeleton */
  height?: string | number;
  /** Custom className */
  className?: string;
  /** Animation type */
  animation?: 'pulse' | 'wave' | 'none';
  /** Number of lines (for text variant) */
  count?: number;
}

export function Skeleton({
  variant = 'text',
  width,
  height,
  className = '',
  animation = 'pulse',
  count = 1,
}: SkeletonProps) {
  const style: CSSProperties = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
  };

  const skeletonClass = `skeleton skeleton--${variant} skeleton--${animation} ${className}`;

  if (count > 1) {
    return (
      <div className="skeleton-group">
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className={skeletonClass} style={style} />
        ))}
      </div>
    );
  }

  return <div className={skeletonClass} style={style} />;
}

/**
 * Skeleton variants for common use cases
 */
export function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <Skeleton variant="rectangular" height={200} />
      <div className="skeleton-card__content">
        <Skeleton variant="text" width="60%" height={24} />
        <Skeleton variant="text" width="100%" count={3} />
        <div className="skeleton-card__footer">
          <Skeleton variant="circular" width={40} height={40} />
          <Skeleton variant="text" width="30%" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonList({ count = 5 }: { count?: number }) {
  return (
    <div className="skeleton-list">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="skeleton-list-item">
          <Skeleton variant="circular" width={48} height={48} />
          <div className="skeleton-list-item__content">
            <Skeleton variant="text" width="40%" height={20} />
            <Skeleton variant="text" width="80%" height={16} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="skeleton-table">
      <div className="skeleton-table__header">
        {Array.from({ length: columns }).map((_, index) => (
          <Skeleton key={index} variant="text" height={20} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="skeleton-table__row">
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton key={colIndex} variant="text" height={16} />
          ))}
        </div>
      ))}
    </div>
  );
}
