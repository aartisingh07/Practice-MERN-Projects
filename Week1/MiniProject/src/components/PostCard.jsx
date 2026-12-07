function formatDate(isoDate) {
  return new Date(isoDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Editorial blog post card displaying JSON post metadata, excerpt,
 * clickable filter tags, bookmark toggle, and read button.
 */
export function PostCard({
  post,
  isSaved,
  selectedTag,
  onToggleSave,
  onSelectTag,
  onReadPost,
}) {
  return (
    <article className={`post-card ${post.featured ? 'post-card--featured' : ''}`}>
      <div className="post-card__header">
        <div className="post-card__badges">
          <span className="category-badge">{post.category}</span>
          {post.featured && <span className="featured-badge">Featured</span>}
        </div>

        <button
          type="button"
          className={`bookmark-btn ${isSaved ? 'is-saved' : ''}`}
          onClick={() => onToggleSave(post.id)}
          aria-pressed={isSaved}
          aria-label={isSaved ? 'Remove bookmark' : 'Bookmark article'}
        >
          {isSaved ? 'Saved' : 'Save'}
        </button>
      </div>

      <div className="post-card__meta">
        <time dateTime={post.date}>{formatDate(post.date)}</time>
        <span aria-hidden="true">&bull;</span>
        <span>{post.readTime} min read</span>
      </div>

      <h2 className="post-card__title">
        <button
          type="button"
          className="post-card__title-btn"
          onClick={() => onReadPost(post)}
        >
          {post.title}
        </button>
      </h2>

      <p className="post-card__excerpt">{post.excerpt}</p>

      <div className="post-card__tags" aria-label="Post tags">
        {post.tags.map((tag) => (
          <button
            key={tag}
            type="button"
            className={`tag-chip ${selectedTag === tag ? 'is-active' : ''}`}
            onClick={() => onSelectTag(tag)}
          >
            #{tag}
          </button>
        ))}
      </div>

      <div className="post-card__footer">
        <span className="post-card__author">By {post.author}</span>
        <button
          type="button"
          className="read-more-btn"
          onClick={() => onReadPost(post)}
        >
          Read Article &rarr;
        </button>
      </div>
    </article>
  );
}
