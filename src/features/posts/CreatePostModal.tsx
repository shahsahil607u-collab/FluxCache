/**
 * CreatePostModal Component
 * 
 * Modal for creating new posts with form validation
 */

import { useState, FormEvent } from 'react';
import { useMutation } from '../../hooks/useMutation';
import { useInvalidateQueries } from '../../cache';
import { api } from '../../api';
import { Post } from '../../types';
import './CreatePostModal.css';

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreatePostModal({ isOpen, onClose }: CreatePostModalProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tags, setTags] = useState('');
  const invalidateQueries = useInvalidateQueries();

  const { mutate: createPost, isLoading, error } = useMutation(
    (data: Omit<Post, 'id' | 'createdAt' | 'updatedAt' | 'views' | 'likes'>) =>
      api.createPost(data),
    {
      onSuccess: () => {
        invalidateQueries(['posts']);
        invalidateQueries(['stats']);
        resetForm();
        onClose();
      },
    }
  );

  const resetForm = () => {
    setTitle('');
    setBody('');
    setTags('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !body.trim()) {
      return;
    }

    const tagArray = tags
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);

    createPost({
      title: title.trim(),
      body: body.trim(),
      tags: tagArray,
      userId: 1, // Mock user ID
    });
  };

  const handleClose = () => {
    if (!isLoading) {
      resetForm();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2>Create New Post</h2>
          <button
            className="modal__close"
            aria-label="Close modal"
            title="Close modal"
            onClick={handleClose}
            disabled={isLoading}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal__form">
          <div className="form-group">
            <label htmlFor="title" className="form-label">
              Title *
            </label>
            <input
              id="title"
              type="text"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter post title"
              required
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="body" className="form-label">
              Content *
            </label>
            <textarea
              id="body"
              className="input textarea"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your post content..."
              rows={6}
              required
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="tags" className="form-label">
              Tags
            </label>
            <input
              id="tags"
              type="text"
              className="input"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="react, typescript, frontend (comma-separated)"
              disabled={isLoading}
            />
            <small className="form-hint">
              Enter tags separated by commas
            </small>
          </div>

          {error && (
            <div className="form-error">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              {error.message}
            </div>
          )}

          <div className="modal__footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleClose}
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isLoading || !title.trim() || !body.trim()}
            >
              {isLoading ? (
                <>
                  <span className="spinner" />
                  Creating...
                </>
              ) : (
                'Create Post'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
