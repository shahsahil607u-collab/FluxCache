/**
 * Dashboard Page
 * 
 * Main dashboard showing statistics and recent posts
 */

import { useFetch } from '../../hooks/useFetch';
import { api } from '../../api';
import { Stats } from '../../types';
import { SkeletonCard } from '../../components/Skeleton';
import { EmptyStateError } from '../../components/EmptyState';
import { FadeIn, StaggerContainer, TiltCard } from '../../components/Motion';
import { formatNumber, formatRelativeTime } from '../../utils';
import { Link } from 'react-router-dom';
import './Dashboard.css';

export function Dashboard() {
  const {
    data: stats,
    isLoading,
    error,
    mutate,
  } = useFetch<Stats>(['stats'], () => api.getStats(), {
    staleTime: 30 * 1000, // 30 seconds
  });

  if (isLoading) {
    return (
      <div className="dashboard">
        <div className="dashboard__header">
          <h2>Dashboard</h2>
        </div>
        <div className="dashboard__stats">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="dashboard">
        <EmptyStateError onRetry={() => mutate()} />
      </div>
    );
  }

  return (
    <FadeIn className="dashboard">
      <div className="dashboard__header">
        <h2>Dashboard</h2>
        <p className="dashboard__subtitle">
          Welcome back! Here's an overview of your content.
        </p>
      </div>

      {/* Stats Grid */}
      <StaggerContainer className="dashboard__stats" staggerDelay={0.1}>
        <TiltCard className="stat-card">
          <div className="stat-card__icon stat-card__icon--primary">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="12" y1="18" x2="12" y2="12" />
              <line x1="9" y1="15" x2="15" y2="15" />
            </svg>
          </div>
          <div className="stat-card__content">
            <h3 className="stat-card__value">{formatNumber(stats.totalPosts)}</h3>
            <p className="stat-card__label">Total Posts</p>
          </div>
        </TiltCard>

        <TiltCard className="stat-card">
          <div className="stat-card__icon stat-card__icon--success">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </div>
          <div className="stat-card__content">
            <h3 className="stat-card__value">{formatNumber(stats.totalViews)}</h3>
            <p className="stat-card__label">Total Views</p>
          </div>
        </TiltCard>

        <TiltCard className="stat-card">
          <div className="stat-card__icon stat-card__icon--error">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </div>
          <div className="stat-card__content">
            <h3 className="stat-card__value">{formatNumber(stats.totalLikes)}</h3>
            <p className="stat-card__label">Total Likes</p>
          </div>
        </TiltCard>

        <TiltCard className="stat-card">
          <div className="stat-card__icon stat-card__icon--warning">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="12" y1="20" x2="12" y2="10" />
              <line x1="18" y1="20" x2="18" y2="4" />
              <line x1="6" y1="20" x2="6" y2="16" />
            </svg>
          </div>
          <div className="stat-card__content">
            <h3 className="stat-card__value">{formatNumber(stats.avgViewsPerPost)}</h3>
            <p className="stat-card__label">Avg Views/Post</p>
          </div>
        </TiltCard>
      </StaggerContainer>

      {/* Recent Posts */}
      <section className="dashboard__section">
        <div className="dashboard__section-header">
          <h3>Recent Posts</h3>
          <Link to="/posts" className="btn btn-sm btn-outline">
            View All
          </Link>
        </div>
        <div className="posts-grid">
          {stats.recentPosts.map((post) => (
            <Link
              key={post.id}
              to={`/posts/${post.id}`}
              className="post-card"
            >
              <div className="post-card__header">
                <h4 className="post-card__title">{post.title}</h4>
                <span className="post-card__time">
                  {formatRelativeTime(post.createdAt)}
                </span>
              </div>
              <p className="post-card__body">{post.body}</p>
              <div className="post-card__footer">
                <div className="post-card__tags">
                  {post.tags.slice(0, 2).map((tag) => (
                    <span key={tag} className="badge">
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="post-card__stats">
                  <span className="post-card__stat">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    {post.views}
                  </span>
                  <span className="post-card__stat">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                    {post.likes}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Top Posts */}
      <section className="dashboard__section">
        <div className="dashboard__section-header">
          <h3>Top Performing Posts</h3>
        </div>
        <div className="top-posts-list">
          {stats.topPosts.map((post, index) => (
            <Link
              key={post.id}
              to={`/posts/${post.id}`}
              className="top-post-item"
            >
              <span className="top-post-item__rank">#{index + 1}</span>
              <div className="top-post-item__content">
                <h4>{post.title}</h4>
                <div className="top-post-item__stats">
                  <span>{post.views} views</span>
                  <span>•</span>
                  <span>{post.likes} likes</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </FadeIn>
  );
}
