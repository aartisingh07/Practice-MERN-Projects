import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="top-nav">
      <div className="app-container top-nav__inner">
        <NavLink to={user ? '/board' : '/login'} className="brand">
          <span className="brand-mark">TG</span>
          <div>
            <span className="brand-name">TrackGrid</span>
            <span className="brand-sub">Task Manager • MERN</span>
          </div>
        </NavLink>

        <nav className="nav-menu" aria-label="Primary Navigation">
          {user ? (
            <>
              <NavLink
                to="/board"
                className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
              >
                Task Board
              </NavLink>
              <NavLink
                to="/overview"
                className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
              >
                Overview
              </NavLink>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
              >
                Register
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
