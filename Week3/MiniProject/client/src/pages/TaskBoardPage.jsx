import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['General', 'Work', 'Study', 'Personal', 'Feature', 'Bug'];

const COLUMNS = [
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'done', label: 'Completed' },
];

const EMPTY_FORM = {
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  category: 'General',
  dueDate: '',
};

export function TaskBoardPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // View & Filter state
  const [viewMode, setViewMode] = useState('board');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadTasks = async () => {
    try {
      setError('');
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (priorityFilter !== 'all') params.set('priority', priorityFilter);
      if (categoryFilter !== 'all') params.set('category', categoryFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (sortBy) params.set('sort', sortBy);

      const query = params.toString();
      const res = await apiRequest(`/api/tasks${query ? `?${query}` : ''}`);
      setTasks(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [statusFilter, priorityFilter, categoryFilter, searchQuery, sortBy]);

  const metrics = useMemo(() => {
    const total = tasks.length;
    const todo = tasks.filter((t) => t.status === 'todo').length;
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, todo, inProgress, done, percent };
  }, [tasks]);

  const openCreateModal = () => {
    setEditingTask(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || '',
      status: task.status || 'todo',
      priority: task.priority || 'medium',
      category: task.category || 'General',
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
    });
    setModalOpen(true);
  };

  const handleSaveModal = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) return;

    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        category: form.category,
        dueDate: form.dueDate || null,
      };

      if (editingTask) {
        const res = await apiRequest(`/api/tasks/${editingTask._id}`, {
          method: 'PUT',
          body: payload,
        });
        setTasks((prev) =>
          prev.map((t) => (t._id === editingTask._id ? res.data : t))
        );
      } else {
        const res = await apiRequest('/api/tasks', {
          method: 'POST',
          body: payload,
        });
        setTasks((prev) => [res.data, ...prev]);
      }

      setModalOpen(false);
      setEditingTask(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangeStatus = async (id, nextStatus) => {
    setBusyId(id);
    setError('');
    try {
      const res = await apiRequest(`/api/tasks/${id}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      setTasks((prev) => prev.map((t) => (t._id === id ? res.data : t)));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTask = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await apiRequest(`/api/tasks/${id}`, { method: 'DELETE' });
      setTasks((prev) => prev.filter((t) => t._id !== id));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setCategoryFilter('all');
    setSortBy('newest');
  };

  const renderTaskCard = (task) => (
    <article
      key={task._id}
      className={`panel task-card ${task.status === 'done' ? 'is-done' : ''}`}
    >
      <div className="task-badges">
        <span className={`badge priority-${task.priority}`}>{task.priority}</span>
        <span className="badge category-pill">{task.category}</span>
      </div>

      <h3 className="task-title">{task.title}</h3>
      {task.description && <p className="task-desc">{task.description}</p>}

      <p className="task-date">
        {task.dueDate
          ? `Due ${new Date(task.dueDate).toLocaleDateString()}`
          : 'No due date'}
      </p>

      <div className="task-actions">
        {task.status !== 'in_progress' && (
          <button
            type="button"
            className="btn btn-sky btn-sm"
            disabled={busyId === task._id}
            onClick={() => handleChangeStatus(task._id, 'in_progress')}
          >
            In Progress
          </button>
        )}

        {task.status !== 'done' ? (
          <button
            type="button"
            className="btn btn-success btn-sm"
            disabled={busyId === task._id}
            onClick={() => handleChangeStatus(task._id, 'done')}
          >
            {busyId === task._id ? 'Saving...' : 'Mark Complete'}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={busyId === task._id}
            onClick={() => handleChangeStatus(task._id, 'todo')}
          >
            Reopen
          </button>
        )}

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => openEditModal(task)}
        >
          Edit
        </button>

        <button
          type="button"
          className="btn btn-danger btn-sm"
          disabled={busyId === task._id}
          onClick={() => handleDeleteTask(task._id)}
        >
          Delete
        </button>
      </div>
    </article>
  );

  return (
    <div className="workspace">
      {/* Header Summary + Progress */}
      <section className="panel summary-banner">
        <div className="summary-top">
          <div>
            <span className="eyebrow">Workspace • {user?.name}</span>
            <h1 className="page-title">Task Manager</h1>
            <p className="muted-copy">
              Track tasks across To Do, In Progress, and Completed stages with live
              MongoDB persistence.
            </p>
          </div>

          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            + New Task
          </button>
        </div>

        <div className="progress-block">
          <div className="progress-labels">
            <span>
              Completion Progress ({metrics.done}/{metrics.total} done)
            </span>
            <strong>{metrics.percent}%</strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${metrics.percent}%` }} />
          </div>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="panel toolbar" aria-label="Task filtering controls">
        <div className="toolbar-row">
          <input
            type="search"
            className="input search-field"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, description, or category..."
            aria-label="Search tasks"
          />

          <div className="view-switch" role="group" aria-label="View mode">
            <button
              type="button"
              className={`chip-btn ${viewMode === 'board' ? 'is-active' : ''}`}
              onClick={() => setViewMode('board')}
            >
              Board View
            </button>
            <button
              type="button"
              className={`chip-btn ${viewMode === 'list' ? 'is-active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              List View
            </button>
          </div>
        </div>

        <div className="toolbar-row">
          <div className="select-filters">
            <select
              className="input select-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Completed</option>
            </select>

            <select
              className="input select-sm"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
            >
              <option value="all">All Priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              className="input select-sm"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              className="input select-sm"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort tasks"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="dueDate">Due Date</option>
            </select>
          </div>

          <button type="button" className="btn btn-outline btn-sm" onClick={handleResetFilters}>
            Reset Filters
          </button>
        </div>
      </section>

      {error && <p className="alert-error">{error}</p>}

      {loading ? (
        <div className="panel">
          <p className="muted-copy">Loading tasks from MongoDB...</p>
        </div>
      ) : viewMode === 'board' ? (
        <section className="board-grid" aria-label="Kanban Task Board">
          {COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.key);
            return (
              <div key={col.key} className="board-col">
                <div className="board-col__head">
                  <h2>{col.label}</h2>
                  <span className="col-count">{colTasks.length}</span>
                </div>
                <div className="board-col__list">
                  {colTasks.length === 0 ? (
                    <div className="empty-col">No tasks in {col.label}</div>
                  ) : (
                    colTasks.map(renderTaskCard)
                  )}
                </div>
              </div>
            );
          })}
        </section>
      ) : tasks.length === 0 ? (
        <div className="panel empty-col">
          No tasks match your current filters. Click &ldquo;+ New Task&rdquo; or reset filters.
        </div>
      ) : (
        <section className="list-grid" aria-label="Task List">
          {tasks.map(renderTaskCard)}
        </section>
      )}

      {modalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div className="panel modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>{editingTask ? 'Edit Task' : 'Create New Task'}</h2>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setModalOpen(false)}
              >
                Close &times;
              </button>
            </div>

            <form className="stack-form" onSubmit={handleSaveModal}>
              <div className="field">
                <label htmlFor="m-title">Title</label>
                <input
                  id="m-title"
                  type="text"
                  className="input"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Implement task filtering"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="m-desc">Description</label>
                <textarea
                  id="m-desc"
                  rows={3}
                  className="input"
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Optional details..."
                />
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="m-status">Status</label>
                  <select
                    id="m-status"
                    className="input"
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Completed</option>
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="m-priority">Priority</label>
                  <select
                    id="m-priority"
                    className="input"
                    value={form.priority}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, priority: e.target.value }))
                    }
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="m-category">Category</label>
                  <select
                    id="m-category"
                    className="input"
                    value={form.category}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, category: e.target.value }))
                    }
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="m-due">Due Date</label>
                  <input
                    id="m-due"
                    type="date"
                    className="input"
                    value={form.dueDate}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, dueDate: e.target.value }))
                    }
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingTask
                    ? 'Save Changes'
                    : 'Create Task'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
