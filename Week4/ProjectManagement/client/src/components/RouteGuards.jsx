import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="center-page">
        <p className="muted-copy">Restoring workspace session...</p>
      </div>
    );
  }
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

export function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="center-page">
        <p className="muted-copy">Loading...</p>
      </div>
    );
  }
  return user ? <Navigate to="/boards" replace /> : <Outlet />;
}
