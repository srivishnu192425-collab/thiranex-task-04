import { BookOpen, Feather, LogOut, PenSquare, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getInitials } from '../utils/format.js';

export function Navbar({ activeView, onNavigate, onOpenAuth }) {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onNavigate('feed')}
          aria-label="Inkwell Home"
        >
          <span className="brand-mark">
            <Feather size={18} />
          </span>
          <span className="brand-text">Inkwell</span>
        </button>

        <nav className="nav-links" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-link ${activeView === 'feed' ? 'active' : ''}`}
            onClick={() => onNavigate('feed')}
          >
            <BookOpen size={16} />
            <span>Explore</span>
          </button>

          {user && (
            <button
              type="button"
              className={`nav-link ${activeView === 'my-posts' ? 'active' : ''}`}
              onClick={() => onNavigate('my-posts')}
            >
              <User size={16} />
              <span>My Posts</span>
            </button>
          )}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onNavigate('create')}
              >
                <PenSquare size={16} />
                <span>Write Post</span>
              </button>

              <div className="user-pill" title={user.email}>
                <span
                  className="avatar avatar-sm"
                  style={{ backgroundColor: user.avatar_color }}
                >
                  {getInitials(user.username)}
                </span>
                <span className="user-pill-name">@{user.username}</span>
              </div>

              <button
                type="button"
                className="btn btn-ghost"
                onClick={logout}
                title="Sign out"
              >
                <LogOut size={16} />
                <span className="hide-mobile">Sign out</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onOpenAuth('login')}
              >
                Sign in
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenAuth('register')}
              >
                Get started
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
