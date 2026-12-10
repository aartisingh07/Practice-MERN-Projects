import { useState } from 'react';

export function TeamModal({
  board,
  currentUserRole,
  onInviteMember,
  onRemoveMember,
  onClose,
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canManage = currentUserRole === 'admin' || currentUserRole === 'manager';
  const isAdmin = currentUserRole === 'admin';

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    setError('');
    setSubmitting(true);
    try {
      await onInviteMember({ email: email.trim(), role });
      setEmail('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Team and Role Access"
      onClick={onClose}
    >
      <div className="panel modal-md" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="eyebrow">Role-Based Access Control</span>
            <h2 className="modal-title">Board Team &amp; Permissions</h2>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Close &times;
          </button>
        </div>

        <div className="rbac-legend">
          <span><strong>Admin:</strong> Full control &amp; delete board</span>
          <span><strong>Manager:</strong> Manage lists, cards &amp; team</span>
          <span><strong>Member:</strong> Create, edit &amp; drag cards</span>
          <span><strong>Viewer:</strong> Read-only access</span>
        </div>

        {canManage && (
          <form className="invite-form" onSubmit={handleSubmit}>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Registered user email..."
              required
            />
            <select
              className="input select-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              {isAdmin && <option value="admin">Admin</option>}
              <option value="manager">Manager</option>
              <option value="member">Member</option>
              <option value="viewer">Viewer</option>
            </select>
            <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
              {submitting ? 'Saving...' : 'Add / Update'}
            </button>
          </form>
        )}

        {error && <p className="alert-error">{error}</p>}

        <ul className="member-list">
          {(board.members || []).map((entry) => {
            const memberUser = entry.user;
            const isOwner = String(board.owner?._id || board.owner) === String(memberUser._id);
            return (
              <li key={memberUser._id} className="member-row">
                <div>
                  <p className="member-name">
                    {memberUser.name}{' '}
                    {isOwner && <span className="owner-tag">Owner</span>}
                  </p>
                  <p className="muted-copy">{memberUser.email}</p>
                </div>

                <div className="member-actions">
                  <span className={`role-badge role-${entry.role}`}>{entry.role}</span>
                  {isAdmin && !isOwner && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => onRemoveMember(memberUser._id)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
