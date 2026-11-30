import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';

export default function Layout() {
  const { user, isAuthenticated, status, logout, notice, clearNotice } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <>
      <header className="topbar">
        <nav className="container nav">
          <Link to="/" className="brand">📡 Site Tracker</Link>
          <NavLink to="/" end>Sites</NavLink>
          {isAuthenticated && <NavLink to="/watchlist">Watchlist</NavLink>}
          {isAuthenticated && <NavLink to="/profile">Profile</NavLink>}
          <span className="nav-spacer" />
          {status === 'checking' && <span className="muted">…</span>}
          {isAuthenticated && (
            <>
              <span className="nav-user">@{user.username}</span>
              <button type="button" className="btn btn-small" onClick={handleLogout}>Log out</button>
            </>
          )}
          {status === 'anonymous' && (
            <>
              <NavLink to="/login">Log in</NavLink>
              <Link to="/signup" className="btn btn-small btn-primary">Sign up</Link>
            </>
          )}
        </nav>
      </header>
      <main className="container">
        {notice && (
          <div className="alert alert-warning" role="alert">
            <span>{notice}</span>
            <button type="button" className="btn btn-small" onClick={clearNotice}>Dismiss</button>
          </div>
        )}
        <Outlet />
      </main>
    </>
  );
}
