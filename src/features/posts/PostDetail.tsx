/**
 * PostDetail Component
 * 
 * Detailed view of a single post with edit and like functionality
 */

import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch';
import { useMutation } from '../../hooks/useMutation';
import { useInvalidateQueries, useSetQueryData } from '../../cache';
import { api } from '../../api';
import { Post } from '../../types';
import { SkeletonCard } from '../../components/Skeleton';
import { EmptyStateError } from '../../components/EmptyState';
import { FadeIn, BounceButton } from '../../components/Motion';
import { formatRelativeTime, formatDate } from '../../utils';
import './PostDetail.css';

export function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const invalidateQueries = useInvalidateQueries();
  const setQueryData = useSetQueryData<Post>();
  
  const postId = parseInt(id || '0', 10);

  // Fetch post
  const {
    data: post,
    isLoading,
    error,
    mutate,
  } = useFetch<Post>(['post', postId], () => api.getPost(postId), {
    enabled: !!postId,
    staleTime: 60 * 1000,
  });

  // Like mutation with optimistic updates
  const { mutate: toggleLike, isLoading: isLiking } = useMutation(
    () => api.toggleLike(postId),
    {
      onMutate: async () => {
        // Optimistic update
        if (post) {
          const optimisticPost = {
            ...post,
            likes: (post.likes || 0) + 1,
          };
          setQueryData(['post', postId], optimisticPost);
          return { previousPost: post };
        }
      },
      onError: (error, variables, context: any) => {
        // Rollback on error
        if (context?.previousPost) {
          setQueryData(['post', postId], context.previousPost);
        }
      },
      onSuccess: (data) => {
        // Update with real data
        setQueryData(['post', postId], data);
        invalidateQueries(['stats']);
      },
    }
  );

  // Delete mutation
  const { mutate: deletePost, isLoading: isDeleting } = useMutation(
    () => api.deletePost(postId),
    {
      onSuccess: () => {
        invalidateQueries(['posts']);
        invalidateQueries(['stats']);
        navigate('/posts');
      },
    }
  );

  if (isLoading) {
    return (
      <div className="post-detail">
        <SkeletonCard />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="post-detail">
        <EmptyStateError onRetry={() => mutate()} />
      </div>
    );
  }

  return (
    <FadeIn className="post-detail">
      <button
        className="btn btn-outline btn-sm post-detail__back"
        onClick={() => navigate('/posts')}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
        Back to Posts
      </button>

      <article className="post-detail__article">
        <header className="post-detail__header">
          <div className="post-detail__meta">
            <time className="post-detail__date">{formatDate(post.createdAt)}</time>
            <span className="post-detail__separator">•</span>
            <span className="post-detail__time">
              {formatRelativeTime(post.createdAt)}
            </span>
          </div>
          <h1 className="post-detail__title">{post.title}</h1>
          <div className="post-detail__tags">
            {post.tags.map((tag) => (
              <span key={tag} className="badge">
                {tag}
              </span>
            ))}
          </div>
        </header>

        <div className="post-detail__content">
          <p>{post.body}</p>
        </div>

        <footer className="post-detail__footer">
          <div className="post-detail__stats">
            <div className="post-detail__stat">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>{post.views} views</span>
            </div>
            <div className="post-detail__stat">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              <span>{post.likes} likes</span>
            </div>
          </div>

          <div className="post-detail__actions">
            <BounceButton
              className="btn btn-primary"
              onClick={() => toggleLike()}
              disabled={isLiking}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              Like
            </BounceButton>
            <button
              className="btn btn-outline"
              onClick={() => {
                if (confirm('Are you sure you want to delete this post?')) {
                  deletePost();
                }
              }}
              disabled={isDeleting}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              Delete
            </button>
          </div>
        </footer>
      </article>
    </FadeIn>
  );
}
