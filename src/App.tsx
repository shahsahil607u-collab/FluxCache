/**
 * Root App Component
 * 
 * Sets up routing, error boundaries, and main application structure
 */

import { Routes, Route, Navigate } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MainLayout } from './layouts/MainLayout';
import { Dashboard } from './features/dashboard/Dashboard';
import { PostsPage } from './features/posts/PostsPage';
import { PostDetail } from './features/posts/PostDetail';

function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="posts" element={<PostsPage />} />
          <Route path="posts/:id" element={<PostDetail />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}

export default App;
