/**
 * PostsPage Component
 * 
 * Main posts page with infinite scroll, search, and filters
 */

import { useState, useCallback } from 'react';
import { useInfiniteQuery } from '../../hooks/useInfiniteQuery';
import { useIntersectionObserver } from '../../hooks/useIntersectionObserver';
import { useMutation } from '../../hooks/useMutation';
import { useInvalidateQueries } from '../../cache';
import { api } from '../../api';
import { Post, ApiResponse } from '../../types';
import { SkeletonCard } from '../../components/Skeleton';
import { EmptyStateNoPosts, EmptyStateError } from '../../components/EmptyState';
import { FadeIn, StaggerContainer, ListItem } from '../../components/Motion';
import { formatRelativeTime, debounce } from '../../utils';
import { Link } from 'react-router-dom';
import { CreatePostModal } from './CreatePostModal';
import './PostsPage.css';

const POSTS_PER_PAGE = 10;

export function PostsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const invalidateQueries = useInvalidateQueries();

  // Infinite query for posts
  const {
    data: posts,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery<ApiResponse<Post[]>, number>(
    ['posts', searchQuery],
    ({ pageParam = 1 }) => api.getPosts(pageParam, POSTS_PER_PAGE),
    {
      getNextPageParam: (lastPage) => {
        if (!lastPage.meta) return undefined;
        const nextPage = lastPage.meta.page! + 1;
        return nextPage <= lastPage.meta.totalPages! ? nextPage : undefined;
      },
      initialPageParam: 1,
      staleTime: 60 * 1000, // 1 minute
    }
  );

  // Intersection observer for infinite scroll
  const loadMoreRef = useIntersectionObserver<HTMLDivElement>(
    useCallback(() => {
      if (hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    }, [hasNextPage, isFetchingNextPage, fetchNextPage])
  );

  // Delete mutation
  const { mutate: deletePost, isLoading: isDeleting } = useMutation(
    (id: number) => api.deletePost(id),
    {
      onSuccess: () => {
        invalidateQueries(['posts']);
        invalidateQueries(['stats']);
      },
    }
  );

  // Debounced search handler
  const handleSearch = debounce((value: string) => {
    setSearchQuery(value);
  }, 300);

  // Flatten all pages
  const allPosts = posts?.flatMap((page) => page.data) ?? [];

  if (isLoading) {
    return (
      <div className="posts-page">
        <div className="posts-page__header">
          <h2>Posts</h2>
        </div>
        <div className="posts-page__grid">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="posts-page">
        <EmptyStateError onRetry={() => invalidateQueries(['posts'])} />
      </div>
    );
  }

  if (allPosts.length === 0 && !searchQuery) {
    return (
      <div className="posts-page">
        <EmptyStateNoPosts onCreate={() => setIsCreateModalOpen(true)} />
        <CreatePostModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
        />
      </div>
    );
  }

  return (
    <FadeIn className="posts-page">
      <div className="posts-page__header">
        <div>
          <h2>Posts</h2>
          <p className="posts-page__subtitle">
            {allPosts.length} posts available
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setIsCreateModalOpen(true)}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Create Post
        </button>
      </div>

      {/* Search Bar */}
      <div className="posts-page__search">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text"
          placeholder="Search posts..."
          className="input"
          onChange={(e) => handleSearch(e.target.value)}
        />
      </div>

      {/* Posts Grid */}
      <StaggerContainer className="posts-page__grid" staggerDelay={0.05}>
        {allPosts.map((post) => (
          <ListItem key={post.id}>
            <div className="post-card-full">
              <Link to={`/posts/${post.id}`} className="post-card-full__content">
                <div className="post-card-full__header">
                  <h3>{post.title}</h3>
                  <span className="post-card-full__time">
                    {formatRelativeTime(post.createdAt)}
                  </span>
                </div>
                <p className="post-card-full__body">{post.body}</p>
                <div className="post-card-full__footer">
                  <div className="post-card-full__tags">
                    {post.tags.map((tag) => (
                      <span key={tag} className="badge">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="post-card-full__stats">
                    <span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                      {post.views}
                    </span>
                    <span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                      </svg>
                      {post.likes}
                    </span>
                  </div>
                </div>
              </Link>
              <button
                className="post-card-full__delete"
                aria-label="Delete post"
                title="Delete post"
                onClick={() => {
                  if (confirm('Are you sure you want to delete this post?')) {
                    deletePost(post.id);
                  }
                }}
                disabled={isDeleting}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            </div>
          </ListItem>
        ))}
      </StaggerContainer>

      {/* Load More Trigger */}
      {hasNextPage && (
        <div ref={loadMoreRef} className="posts-page__load-more">
          {isFetchingNextPage ? (
            <div className="spinner-large" />
          ) : (
            <p>Scroll to load more...</p>
          )}
        </div>
      )}

      {/* No more posts */}
      {!hasNextPage && allPosts.length > 0 && (
        <div className="posts-page__end">
          <p>You've reached the end!</p>
        </div>
      )}

      {/* Create Post Modal */}
      <CreatePostModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </FadeIn>
  );
}
