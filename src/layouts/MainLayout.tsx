/**
 * MainLayout Component
 * 
 * Primary application layout with navigation and routing
 */

import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import './MainLayout.css';

export function MainLayout() {
  return (
    <div className="main-layout">
      <Header />
      <main className="main-layout__content">
        <div className="container">
          <Outlet />
        </div>
      </main>
      <footer className="main-layout__footer">
        <div className="container">
          <p>&copy; 2025 FluxCache. Built with React + TypeScript.</p>
        </div>
      </footer>
    </div>
  );
}
