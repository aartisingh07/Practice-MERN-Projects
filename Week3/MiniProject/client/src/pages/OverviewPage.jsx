import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function OverviewPage() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    apiRequest('/api/tasks')
      .then((res) => setTasks(res.data || []))
      .catch(() => {});
  }, []);

  const summary = useMemo(() => {
    const byStatus = { todo: 0, in_progress: 0, done: 0 };
    const byCategory = {};

    for (const task of tasks) {
      byStatus[task.status] = (byStatus[task.status] || 0) + 1;
      byCategory[task.category] = (byCategory[task.category] || 0) + 1;
    }

    return { byStatus, byCategory, total: tasks.length };
  }, [tasks]);

  return (
    <section className="overview-grid">
      <div className="panel">
        <span className="eyebrow">Account</span>
        <h1 className="page-title">{user?.name}</h1>
        <p className="muted-copy">{user?.email}</p>

        <div className="kv-list">
          <div className="kv-row">
            <span>Total Tasks</span>
            <strong>{summary.total}</strong>
          </div>
          <div className="kv-row">
            <span>To Do</span>
            <strong>{summary.byStatus.todo}</strong>
          </div>
          <div className="kv-row">
            <span>In Progress</span>
            <strong>{summary.byStatus.in_progress}</strong>
          </div>
          <div className="kv-row">
            <span>Completed</span>
            <strong>{summary.byStatus.done}</strong>
          </div>
        </div>

        <div className="task-actions">
          <Link to="/board" className="btn btn-primary btn-sm">
            Back to Board
          </Link>
          <button type="button" className="btn btn-danger btn-sm" onClick={logout}>
            Sign Out
          </button>
        </div>
      </div>

      <div className="panel">
        <span className="eyebrow">Category Breakdown</span>
        <h2 className="panel-title">Tasks by Category</h2>

        {Object.keys(summary.byCategory).length === 0 ? (
          <p className="muted-copy">No tasks created yet.</p>
        ) : (
          <div className="kv-list">
            {Object.entries(summary.byCategory).map(([cat, count]) => (
              <div key={cat} className="kv-row">
                <span>{cat}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
