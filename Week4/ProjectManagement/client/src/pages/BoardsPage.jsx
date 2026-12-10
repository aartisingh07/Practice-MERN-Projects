import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const ACCENT_OPTIONS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899'];

export function BoardsPage() {
  const { user } = useAuth();
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create Board form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [accentColor, setAccentColor] = useState('#6366f1');
  const [seedStarter, setSeedStarter] = useState(true);
  const [creating, setCreating] = useState(false);

  const canCreateBoard = user?.role !== 'viewer';

  const loadBoards = async () => {
    try {
      setError('');
      const res = await apiRequest('/api/boards');
      setBoards(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoards();
  }, []);

  const handleCreateBoard = async (event) => {
    event.preventDefault();
    if (!title.trim() || !canCreateBoard) return;

    setCreating(true);
    setError('');
    try {
      const res = await apiRequest('/api/boards', {
        method: 'POST',
        body: {
          title: title.trim(),
          description: description.trim(),
          accentColor,
          seedStarter,
        },
      });
      setBoards((prev) => [res.data, ...prev]);
      setTitle('');
      setDescription('');
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteBoard = async (id) => {
    setError('');
    try {
      await apiRequest(`/api/boards/${id}`, { method: 'DELETE' });
      setBoards((prev) => prev.filter((b) => b._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="boards-page">
      <section className="panel workspace-hero">
        <div>
          <span className="eyebrow">Workspace • {user?.name}</span>
          <h1 className="page-title">Project Boards</h1>
          <p className="muted-copy">
            Open a board to drag and drop task cards across lists, assign team
            members, and manage permissions.
          </p>
        </div>
        <div className="hero-role-box">
          <span className="muted-copy">Workspace Role</span>
          <span className={`role-badge role-${user?.role}`}>{user?.role}</span>
        </div>
      </section>

      {error && <p className="alert-error">{error}</p>}

      <div className="boards-layout">
        {/* Create Board Panel */}
        <aside className="panel">
          <h2 className="panel-title">Create New Board</h2>
          {!canCreateBoard ? (
            <div className="readonly-banner">
              Your workspace role is <strong>Viewer</strong> (read-only). Ask an
              Admin or Manager to invite you to a board.
            </div>
          ) : (
            <form className="stack-form" onSubmit={handleCreateBoard}>
              <div className="field">
                <label htmlFor="board-title">Board Name</label>
                <input
                  id="board-title"
                  type="text"
                  className="input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Product Launch Q4"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="board-desc">Description</label>
                <textarea
                  id="board-desc"
                  rows={2}
                  className="input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Goals, deliverables, or sprint focus..."
                />
              </div>

              <div className="field">
                <label>Board Accent</label>
                <div className="color-row">
                  {ACCENT_OPTIONS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`color-swatch ${
                        accentColor === color ? 'is-selected' : ''
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => setAccentColor(color)}
                      aria-label={`Select color ${color}`}
                    />
                  ))}
                </div>
              </div>

              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={seedStarter}
                  onChange={(e) => setSeedStarter(e.target.checked)}
                />
                <span>Include starter lists &amp; sample cards</span>
              </label>

              <button type="submit" className="btn btn-primary btn-full" disabled={creating}>
                {creating ? 'Creating...' : 'Create Board'}
              </button>
            </form>
          )}
        </aside>

        {/* Boards Grid */}
        <section aria-label="Accessible Boards">
          {loading ? (
            <div className="panel">
              <p className="muted-copy">Loading boards from MongoDB...</p>
            </div>
          ) : boards.length === 0 ? (
            <div className="panel empty-box">
              <h2 className="panel-title">No boards yet</h2>
              <p className="muted-copy">
                Create your first project board on the left or wait for a team
                invite.
              </p>
            </div>
          ) : (
            <div className="boards-grid">
              {boards.map((board) => (
                <article
                  key={board._id}
                  className="panel board-card"
                  style={{ borderTop: `3px solid ${board.accentColor || '#6366f1'}` }}
                >
                  <div className="board-card__top">
                    <span className={`role-badge role-${board.currentUserRole}`}>
                      {board.currentUserRole}
                    </span>
                    <span className="board-counts">
                      {board.listCount} lists &bull; {board.cardCount} cards
                    </span>
                  </div>

                  <h3 className="board-card__title">{board.title}</h3>
                  <p className="board-card__desc">
                    {board.description || 'No description provided.'}
                  </p>

                  <div className="board-card__footer">
                    <Link to={`/boards/${board._id}`} className="btn btn-primary btn-sm">
                      Open Board &rarr;
                    </Link>

                    {board.currentUserRole === 'admin' && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteBoard(board._id)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
