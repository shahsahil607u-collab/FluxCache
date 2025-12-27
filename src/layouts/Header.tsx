/**
 * Header Component
 * 
 * Navigation header with links and active state
 */

import { NavLink } from 'react-router-dom';
import './Header.css';

export function Header() {
  return (
    <header className="header">
      <div className="container">
        <div className="header__content">
          <div className="header__logo">
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
            <h1>FluxCache</h1>
          </div>

          <nav className="header__nav">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                isActive ? 'header__nav-link header__nav-link--active' : 'header__nav-link'
              }
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/posts"
              className={({ isActive }) =>
                isActive ? 'header__nav-link header__nav-link--active' : 'header__nav-link'
              }
            >
              Posts
            </NavLink>
          </nav>
        </div>
      </div>
    </header>
  );
}
