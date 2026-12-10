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
        <NavLink to={user ? '/boards' : '/login'} className="brand">
          <span className="brand-mark">SB</span>
          <div>
            <span className="brand-name">SprintBoard</span>
            <span className="brand-sub">Project Management • RBAC</span>
          </div>
        </NavLink>

        <nav className="nav-menu" aria-label="Primary Navigation">
          {user ? (
            <>
              <NavLink
                to="/boards"
                className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
              >
                Boards
              </NavLink>

              <div className="user-pill">
                <span className="user-pill__name">{user.name}</span>
                <span className={`role-badge role-${user.role}`}>{user.role}</span>
              </div>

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
