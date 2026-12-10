export function ActivityDrawer({ activities, onClose }) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Board Activity Log"
      onClick={onClose}
    >
      <aside className="panel activity-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="eyebrow">Audit Trail</span>
            <h2 className="modal-title">Board Activity</h2>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Close &times;
          </button>
        </div>

        {activities.length === 0 ? (
          <p className="muted-copy">No recorded activity yet.</p>
        ) : (
          <ul className="activity-list">
            {activities.map((item) => (
              <li key={item._id} className="activity-item">
                <p>
                  <strong>{item.actorName}</strong> {item.action}
                </p>
                <span className="activity-time">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
