/**
 * Application Entry Point
 * 
 * Initializes the React application with providers and global configuration
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { FluxCacheProvider } from './cache';
import App from './App';
import './styles/global.css';

// Cache configuration
const cacheConfig = {
  defaultOptions: {
    staleTime: 30 * 1000, // 30 seconds
    cacheTime: 5 * 60 * 1000, // 5 minutes
    retryCount: 3,
    retryDelay: 1000,
    refetchOnFocus: true,
    refetchOnReconnect: true,
    dedupe: true,
  },
  devtools: true,
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <FluxCacheProvider config={cacheConfig}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </FluxCacheProvider>
  </React.StrictMode>
);
