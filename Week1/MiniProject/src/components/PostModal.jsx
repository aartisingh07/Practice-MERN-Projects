import { useEffect } from 'react';

function formatDate(isoDate) {
  return new Date(isoDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Accessible modal reader for viewing the full blog post body.
 */
export function PostModal({ post, isSaved, onToggleSave, onClose }) {
  useEffect(() => {
    if (!post) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [post, onClose]);

  if (!post) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-post-title"
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-panel__top">
          <span className="category-badge">{post.category}</span>
          <div className="modal-panel__actions">
            <button
              type="button"
              className={`bookmark-btn ${isSaved ? 'is-saved' : ''}`}
              onClick={() => onToggleSave(post.id)}
            >
              {isSaved ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              className="pill-btn"
              onClick={onClose}
              aria-label="Close article reader"
            >
              Close &times;
            </button>
          </div>
        </div>

        <h2 id="modal-post-title" className="modal-panel__title">
          {post.title}
        </h2>

        <div className="post-card__meta">
          <span>By {post.author}</span>
          <span aria-hidden="true">&bull;</span>
          <time dateTime={post.date}>{formatDate(post.date)}</time>
          <span aria-hidden="true">&bull;</span>
          <span>{post.readTime} min read</span>
        </div>

        <div className="modal-panel__body">
          {post.content.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        <div className="post-card__tags">
          {post.tags.map((tag) => (
            <span key={tag} className="tag-chip">
              #{tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
