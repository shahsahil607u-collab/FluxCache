/**
 * API Client - Mock REST API
 * 
 * Simulates a REST API with realistic delays and error handling
 * In production, replace with actual API calls
 */

import { ApiResponse, Post, User, Comment, Stats } from '../types';

// Simulated network delay
const delay = (ms: number = 500) => new Promise(resolve => setTimeout(resolve, ms));

// Simulate random failures for testing error handling
const shouldSimulateError = () => Math.random() < 0.05; // 5% failure rate

// Mock data storage
let mockPosts: Post[] = Array.from({ length: 50 }, (_, i) => ({
  id: i + 1,
  title: `Post ${i + 1}: ${generateTitle(i)}`,
  body: generateBody(i),
  userId: (i % 10) + 1,
  createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
  updatedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
  views: Math.floor(Math.random() * 1000),
  likes: Math.floor(Math.random() * 100),
  tags: generateTags(i),
}));

const mockUsers: User[] = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1,
  name: `User ${i + 1}`,
  email: `user${i + 1}@example.com`,
  avatar: `https://i.pravatar.cc/150?img=${i + 1}`,
}));

function generateTitle(index: number): string {
  const titles = [
    'Advanced React Patterns',
    'TypeScript Best Practices',
    'Building Scalable Applications',
    'Data Fetching Strategies',
    'Optimistic UI Updates',
    'Caching Techniques',
    'Performance Optimization',
    'Modern Web Development',
    'State Management Solutions',
    'Component Architecture',
  ];
  return titles[index % titles.length];
}

function generateBody(index: number): string {
  const bodies = [
    'Explore advanced patterns in React development including render props, HOCs, and custom hooks. Learn how to build reusable and maintainable components.',
    'Discover TypeScript best practices for large-scale applications. Type safety, generics, and advanced type patterns explained.',
    'Building scalable applications requires careful architecture planning. Learn about modular design, separation of concerns, and code organization.',
    'Master data fetching in React with modern patterns like SWR, React Query, and custom hooks. Handle loading states, errors, and caching efficiently.',
    'Implement optimistic UI updates to create instant user experiences. Learn rollback strategies and conflict resolution.',
    'Advanced caching techniques for web applications. Stale-while-revalidate, cache invalidation, and persistence strategies.',
    'Performance optimization techniques including code splitting, lazy loading, memoization, and bundle size reduction.',
    'Modern web development with the latest tools and frameworks. Stay up to date with industry best practices.',
    'Compare different state management solutions: Context, Redux, Zustand, Jotai. Choose the right tool for your needs.',
    'Component architecture patterns for maintainable React applications. Composition, props design, and component organization.',
  ];
  return bodies[index % bodies.length];
}

function generateTags(index: number): string[] {
  const allTags = [
    ['react', 'typescript', 'frontend'],
    ['javascript', 'best-practices', 'coding'],
    ['architecture', 'scalability', 'design'],
    ['data-fetching', 'api', 'hooks'],
    ['ui-ux', 'performance', 'optimization'],
    ['caching', 'state-management', 'patterns'],
    ['performance', 'optimization', 'web-vitals'],
    ['development', 'tools', 'workflow'],
    ['state', 'redux', 'context'],
    ['components', 'design-systems', 'reusability'],
  ];
  return allTags[index % allTags.length];
}

/**
 * API Client
 */
export const api = {
  /**
   * Fetch paginated posts
   */
  async getPosts(page: number = 1, limit: number = 10): Promise<ApiResponse<Post[]>> {
    await delay(300);
    
    if (shouldSimulateError()) {
      throw new Error('Network error: Failed to fetch posts');
    }

    const start = (page - 1) * limit;
    const end = start + limit;
    const data = mockPosts.slice(start, end);
    
    return {
      data,
      meta: {
        page,
        limit,
        total: mockPosts.length,
        totalPages: Math.ceil(mockPosts.length / limit),
      },
    };
  },

  /**
   * Fetch single post by ID
   */
  async getPost(id: number): Promise<Post> {
    await delay(200);
    
    if (shouldSimulateError()) {
      throw new Error('Network error: Failed to fetch post');
    }

    const post = mockPosts.find(p => p.id === id);
    if (!post) {
      throw new Error(`Post with id ${id} not found`);
    }
    
    return post;
  },

  /**
   * Create new post
   */
  async createPost(data: Omit<Post, 'id' | 'createdAt' | 'updatedAt' | 'views' | 'likes'>): Promise<Post> {
    await delay(400);
    
    if (shouldSimulateError()) {
      throw new Error('Network error: Failed to create post');
    }

    const newPost: Post = {
      ...data,
      id: Math.max(...mockPosts.map(p => p.id)) + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      views: 0,
      likes: 0,
    };
    
    mockPosts = [newPost, ...mockPosts];
    return newPost;
  },

  /**
   * Update existing post
   */
  async updatePost(id: number, data: Partial<Post>): Promise<Post> {
    await delay(400);
    
    if (shouldSimulateError()) {
      throw new Error('Network error: Failed to update post');
    }

    const index = mockPosts.findIndex(p => p.id === id);
    if (index === -1) {
      throw new Error(`Post with id ${id} not found`);
    }
    
    mockPosts[index] = {
      ...mockPosts[index],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    
    return mockPosts[index];
  },

  /**
   * Delete post
   */
  async deletePost(id: number): Promise<void> {
    await delay(300);
    
    if (shouldSimulateError()) {
      throw new Error('Network error: Failed to delete post');
    }

    mockPosts = mockPosts.filter(p => p.id !== id);
  },

  /**
   * Like/unlike post
   */
  async toggleLike(id: number): Promise<Post> {
    await delay(200);
    
    const post = mockPosts.find(p => p.id === id);
    if (!post) {
      throw new Error(`Post with id ${id} not found`);
    }
    
    post.likes = (post.likes || 0) + 1;
    return post;
  },

  /**
   * Get user by ID
   */
  async getUser(id: number): Promise<User> {
    await delay(200);
    
    const user = mockUsers.find(u => u.id === id);
    if (!user) {
      throw new Error(`User with id ${id} not found`);
    }
    
    return user;
  },

  /**
   * Get dashboard stats
   */
  async getStats(): Promise<Stats> {
    await delay(300);
    
    if (shouldSimulateError()) {
      throw new Error('Network error: Failed to fetch stats');
    }

    return {
      totalPosts: mockPosts.length,
      totalViews: mockPosts.reduce((sum, p) => sum + (p.views || 0), 0),
      totalLikes: mockPosts.reduce((sum, p) => sum + (p.likes || 0), 0),
      avgViewsPerPost: Math.floor(mockPosts.reduce((sum, p) => sum + (p.views || 0), 0) / mockPosts.length),
      recentPosts: mockPosts.slice(0, 5),
      topPosts: [...mockPosts].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5),
    };
  },

  /**
   * Search posts
   */
  async searchPosts(query: string): Promise<Post[]> {
    await delay(300);
    
    const lowerQuery = query.toLowerCase();
    return mockPosts.filter(
      post =>
        post.title.toLowerCase().includes(lowerQuery) ||
        post.body.toLowerCase().includes(lowerQuery) ||
        post.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
  },
};
