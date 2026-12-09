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
        <NavLink to={user ? '/tasks' : '/login'} className="brand-link">
          <span className="brand-badge">TF</span>
          <div>
            <span className="brand-title">TaskFlow</span>
            <span className="brand-sub">MERN To-Do App</span>
          </div>
        </NavLink>

        <nav className="nav-links" aria-label="Main Navigation">
          {user ? (
            <>
              <NavLink
                to="/tasks"
                className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`}
              >
                Tasks
              </NavLink>
              <NavLink
                to="/profile"
                className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`}
              >
                Profile
              </NavLink>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`}
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`}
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
