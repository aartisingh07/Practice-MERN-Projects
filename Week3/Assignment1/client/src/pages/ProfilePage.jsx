import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const [taskCount, setTaskCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);

  useEffect(() => {
    apiRequest('/api/tasks')
      .then((res) => {
        const items = res.data || [];
        setTaskCount(items.length);
        setCompletedCount(items.filter((item) => item.completed).length);
      })
      .catch(() => {});
  }, []);

  return (
    <section className="auth-wrapper">
      <div className="panel-card auth-card">
        <span className="eyebrow">Account Profile</span>
        <h1 className="auth-title">{user?.name}</h1>
        <p className="muted-copy">{user?.email}</p>

        <div className="profile-details">
          <div className="detail-row">
            <span>User ID</span>
            <code>{user?.id}</code>
          </div>
          <div className="detail-row">
            <span>Total Tasks</span>
            <strong>{taskCount}</strong>
          </div>
          <div className="detail-row">
            <span>Completed Tasks</span>
            <strong>{completedCount}</strong>
          </div>
        </div>

        <div className="task-actions">
          <Link to="/tasks" className="btn btn-primary">
            Back to Tasks
          </Link>
          <button type="button" className="btn btn-danger" onClick={logout}>
            Sign Out
          </button>
        </div>
      </div>
    </section>
  );
}
