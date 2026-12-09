import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'medium',
  dueDate: '',
};

export function TasksDashboardPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create form state
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Filter & search state
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Inline editing & toggle loading state
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [togglingId, setTogglingId] = useState(null);

  const loadTasks = async () => {
    try {
      setError('');
      const res = await apiRequest('/api/tasks');
      setTasks(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const high = tasks.filter((t) => t.priority === 'high' && !t.completed).length;
    return { total, completed, pending, high };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'completed' && task.completed) ||
        (statusFilter === 'pending' && !task.completed);
      const matchesPriority =
        priorityFilter === 'all' || task.priority === priorityFilter;
      const matchesQuery =
        !query ||
        task.title.toLowerCase().includes(query) ||
        (task.description || '').toLowerCase().includes(query);

      return matchesStatus && matchesPriority && matchesQuery;
    });
  }, [tasks, statusFilter, priorityFilter, searchQuery]);

  const handleCreateTask = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) return;

    setSaving(true);
    setError('');
    try {
      const res = await apiRequest('/api/tasks', {
        method: 'POST',
        body: {
          title: form.title.trim(),
          description: form.description.trim(),
          priority: form.priority,
          dueDate: form.dueDate || null,
        },
      });
      setTasks((prev) => [res.data, ...prev]);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTask = async (id) => {
    setError('');
    setTogglingId(id);
    try {
      const res = await apiRequest(`/api/tasks/${id}/toggle`, { method: 'PATCH' });
      setTasks((prev) => prev.map((t) => (t._id === id ? res.data : t)));
    } catch (err) {
      setError(err.message);
    } finally {
      setTogglingId(null);
    }
  };

  const startEdit = (task) => {
    setEditingId(task._id);
    setEditForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority || 'medium',
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
    });
  };

  const handleSaveEdit = async (id) => {
    if (!editForm.title.trim()) return;
    setError('');
    try {
      const res = await apiRequest(`/api/tasks/${id}`, {
        method: 'PUT',
        body: {
          title: editForm.title.trim(),
          description: editForm.description.trim(),
          priority: editForm.priority,
          dueDate: editForm.dueDate || null,
        },
      });
      setTasks((prev) => prev.map((t) => (t._id === id ? res.data : t)));
      setEditingId(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTask = async (id) => {
    setError('');
    try {
      await apiRequest(`/api/tasks/${id}`, { method: 'DELETE' });
      setTasks((prev) => prev.filter((t) => t._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="dashboard-layout">
      {/* Greeting + Stats */}
      <section className="panel-card dashboard-hero">
        <div>
          <span className="eyebrow">Workspace • {user?.name}</span>
          <h1 className="dashboard-title">Your To-Do Dashboard</h1>
          <p className="muted-copy">
            Connected live to Express + MongoDB Atlas with JWT authorization.
          </p>
        </div>

        <div className="stats-row">
          <div className="stat-pill">
            <span className="stat-num">{stats.total}</span>
            <span className="stat-txt">Total</span>
          </div>
          <div className="stat-pill">
            <span className="stat-num">{stats.pending}</span>
            <span className="stat-txt">Pending</span>
          </div>
          <div className="stat-pill">
            <span className="stat-num">{stats.completed}</span>
            <span className="stat-txt">Done</span>
          </div>
          <div className="stat-pill stat-pill--warn">
            <span className="stat-num">{stats.high}</span>
            <span className="stat-txt">High Priority</span>
          </div>
        </div>
      </section>

      {error && <p className="alert-error">{error}</p>}

      <div className="dashboard-grid">
        {/* Left: Create Task Form */}
        <aside className="panel-card">
          <h2 className="panel-heading">Add New Task</h2>
          <form className="stack-form" onSubmit={handleCreateTask}>
            <div className="field-group">
              <label htmlFor="task-title">Title</label>
              <input
                id="task-title"
                type="text"
                className="input-control"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g., Review Week 3 PR"
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="task-desc">Description</label>
              <textarea
                id="task-desc"
                rows={3}
                className="input-control"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Optional task details..."
              />
            </div>

            <div className="field-row">
              <div className="field-group">
                <label htmlFor="task-priority">Priority</label>
                <select
                  id="task-priority"
                  className="input-control"
                  value={form.priority}
                  onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div className="field-group">
                <label htmlFor="task-due">Due Date</label>
                <input
                  id="task-due"
                  type="date"
                  className="input-control"
                  value={form.dueDate}
                  onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={saving}>
              {saving ? 'Adding...' : 'Create Task'}
            </button>
          </form>
        </aside>

        {/* Right: Filter Bar + Tasks List */}
        <section className="tasks-column">
          <div className="panel-card filter-panel">
            <input
              type="search"
              className="input-control"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks by title or description..."
              aria-label="Search tasks"
            />

            <div className="filter-controls">
              <div className="chip-group" role="group" aria-label="Status filter">
                {['all', 'pending', 'completed'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`chip-btn ${statusFilter === status ? 'is-active' : ''}`}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status[0].toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>

              <select
                className="input-control select-compact"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                aria-label="Filter by priority"
              >
                <option value="all">All Priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="panel-card">
              <p className="muted-copy">Loading tasks from MongoDB...</p>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="panel-card empty-box">
              <p className="panel-heading">No tasks match your filters</p>
              <p className="muted-copy">Create a new task or adjust your filters.</p>
            </div>
          ) : (
            <div className="tasks-list">
              {filteredTasks.map((task) => {
                const isEditing = editingId === task._id;
                return (
                  <article
                    key={task._id}
                    className={`panel-card task-card ${task.completed ? 'is-done' : ''}`}
                  >
                    {isEditing ? (
                      <div className="stack-form">
                        <input
                          type="text"
                          className="input-control"
                          value={editForm.title}
                          onChange={(e) =>
                            setEditForm((p) => ({ ...p, title: e.target.value }))
                          }
                        />
                        <textarea
                          rows={2}
                          className="input-control"
                          value={editForm.description}
                          onChange={(e) =>
                            setEditForm((p) => ({ ...p, description: e.target.value }))
                          }
                        />
                        <div className="field-row">
                          <select
                            className="input-control"
                            value={editForm.priority}
                            onChange={(e) =>
                              setEditForm((p) => ({ ...p, priority: e.target.value }))
                            }
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                          </select>
                          <input
                            type="date"
                            className="input-control"
                            value={editForm.dueDate}
                            onChange={(e) =>
                              setEditForm((p) => ({ ...p, dueDate: e.target.value }))
                            }
                          />
                        </div>
                        <div className="task-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleSaveEdit(task._id)}
                          >
                            Save Changes
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="task-top">
                          <div className="task-title-wrap">
                            <input
                              type="checkbox"
                              checked={task.completed}
                              onChange={() => handleToggleTask(task._id)}
                              aria-label={`Mark ${task.title} as ${
                                task.completed ? 'pending' : 'completed'
                              }`}
                            />
                            <h3 className="task-title">{task.title}</h3>
                          </div>

                          <span className={`priority-badge priority-${task.priority}`}>
                            {task.priority}
                          </span>
                        </div>

                        {task.description && (
                          <p className="task-desc">{task.description}</p>
                        )}

                        <div className="task-bottom">
                          <span className="task-meta">
                            {task.dueDate
                              ? `Due ${new Date(task.dueDate).toLocaleDateString()}`
                              : 'No due date'}
                          </span>

                          <div className="task-actions">
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                task.completed ? 'btn-completed' : 'btn-success'
                              }`}
                              disabled={togglingId === task._id}
                              onClick={() => handleToggleTask(task._id)}
                            >
                              {togglingId === task._id
                                ? 'Saving...'
                                : task.completed
                                  ? 'Mark Pending'
                                  : 'Mark Complete'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => startEdit(task)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteTask(task._id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
