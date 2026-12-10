import { useState } from 'react';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

export function CardModal({
  card,
  lists,
  members,
  canEdit,
  onSave,
  onMove,
  onAddComment,
  onDelete,
  onClose,
}) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description || '');
  const [priority, setPriority] = useState(card.priority || 'medium');
  const [labelsInput, setLabelsInput] = useState((card.labels || []).join(', '));
  const [dueDate, setDueDate] = useState(
    card.dueDate ? card.dueDate.slice(0, 10) : ''
  );
  const [assignee, setAssignee] = useState(
    card.assignee?._id || card.assignee || ''
  );
  const [checklist, setChecklist] = useState(card.checklist || []);
  const [newCheckItem, setNewCheckItem] = useState('');
  const [commentText, setCommentText] = useState('');
  const [saving, setSaving] = useState(false);

  const completedChecks = checklist.filter((item) => item.completed).length;

  const handleSave = async (event) => {
    event.preventDefault();
    if (!canEdit || !title.trim()) return;
    setSaving(true);
    try {
      const labels = labelsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await onSave(card._id, {
        title: title.trim(),
        description: description.trim(),
        priority,
        labels,
        dueDate: dueDate || null,
        assignee: assignee || null,
        checklist,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleAddCheckItem = () => {
    if (!canEdit || !newCheckItem.trim()) return;
    setChecklist((prev) => [
      ...prev,
      { text: newCheckItem.trim(), completed: false },
    ]);
    setNewCheckItem('');
  };

  const handleToggleCheckItem = (index) => {
    if (!canEdit) return;
    setChecklist((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const handleRemoveCheckItem = (index) => {
    if (!canEdit) return;
    setChecklist((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCommentSubmit = async (event) => {
    event.preventDefault();
    if (!canEdit || !commentText.trim()) return;
    await onAddComment(card._id, commentText.trim());
    setCommentText('');
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Card Details"
      onClick={onClose}
    >
      <div className="panel modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="eyebrow">Task Card Details</span>
            <h2 className="modal-title">{card.title}</h2>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Close &times;
          </button>
        </div>

        <form className="stack-form" onSubmit={handleSave}>
          <div className="field">
            <label htmlFor="card-title">Title</label>
            <input
              id="card-title"
              type="text"
              className="input"
              value={title}
              disabled={!canEdit}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="card-desc">Description</label>
            <textarea
              id="card-desc"
              rows={3}
              className="input"
              value={description}
              disabled={!canEdit}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add acceptance criteria or implementation notes..."
            />
          </div>

          <div className="field-grid-3">
            <div className="field">
              <label htmlFor="card-list">List / Stage</label>
              <select
                id="card-list"
                className="input"
                value={String(card.list)}
                disabled={!canEdit}
                onChange={(e) => onMove(card._id, e.target.value, 0)}
              >
                {lists.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="card-priority">Priority</label>
              <select
                id="card-priority"
                className="input"
                value={priority}
                disabled={!canEdit}
                onChange={(e) => setPriority(e.target.value)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="card-due">Due Date</label>
              <input
                id="card-due"
                type="date"
                className="input"
                value={dueDate}
                disabled={!canEdit}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="card-assignee">Assignee</label>
              <select
                id="card-assignee"
                className="input"
                value={assignee}
                disabled={!canEdit}
                onChange={(e) => setAssignee(e.target.value)}
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user._id} value={m.user._id}>
                    {m.user.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="card-labels">Labels (comma-separated)</label>
              <input
                id="card-labels"
                type="text"
                className="input"
                value={labelsInput}
                disabled={!canEdit}
                onChange={(e) => setLabelsInput(e.target.value)}
                placeholder="Frontend, API, RBAC"
              />
            </div>
          </div>

          {/* Checklist */}
          <div className="subpanel">
            <div className="subpanel-head">
              <h3>
                Checklist ({completedChecks}/{checklist.length})
              </h3>
            </div>

            {checklist.length > 0 && (
              <ul className="checklist">
                {checklist.map((item, idx) => (
                  <li key={idx} className="checklist-item">
                    <label className="checklist-label">
                      <input
                        type="checkbox"
                        checked={item.completed}
                        disabled={!canEdit}
                        onChange={() => handleToggleCheckItem(idx)}
                      />
                      <span className={item.completed ? 'is-checked' : ''}>
                        {item.text}
                      </span>
                    </label>
                    {canEdit && (
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => handleRemoveCheckItem(idx)}
                        aria-label="Remove checklist item"
                      >
                        &times;
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {canEdit && (
              <div className="inline-add">
                <input
                  type="text"
                  className="input"
                  value={newCheckItem}
                  onChange={(e) => setNewCheckItem(e.target.value)}
                  placeholder="Add subtask..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCheckItem();
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleAddCheckItem}
                >
                  Add
                </button>
              </div>
            )}
          </div>

          {canEdit && (
            <div className="modal-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  onDelete(card._id);
                  onClose();
                }}
              >
                Delete Card
              </button>
            </div>
          )}
        </form>

        {/* Comments */}
        <div className="subpanel">
          <div className="subpanel-head">
            <h3>Comments ({(card.comments || []).length})</h3>
          </div>

          <div className="comments-list">
            {(card.comments || []).length === 0 ? (
              <p className="muted-copy">No comments yet.</p>
            ) : (
              card.comments.map((comment) => (
                <div key={comment._id} className="comment-item">
                  <div className="comment-meta">
                    <strong>{comment.authorName}</strong>
                    <span>
                      {new Date(comment.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p>{comment.text}</p>
                </div>
              ))
            )}
          </div>

          {canEdit && (
            <form className="inline-add" onSubmit={handleCommentSubmit}>
              <input
                type="text"
                className="input"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Post
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
