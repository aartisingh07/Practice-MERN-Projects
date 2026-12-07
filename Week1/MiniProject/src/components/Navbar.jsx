/**
 * Top navigation masthead for the React Blog UI.
 */
export function Navbar({
  totalPosts,
  savedCount,
  showSavedOnly,
  onToggleSavedOnly,
  theme,
  onToggleTheme,
}) {
  return (
    <header className="blog-navbar">
      <div className="blog-container blog-navbar__inner">
        <div className="blog-brand">
          <span className="blog-brand__mark">DN</span>
          <div>
            <p className="blog-brand__title">DevNotes Blog</p>
            <p className="blog-brand__sub">
              Engineering notes by Aarti Singh • {totalPosts} articles
            </p>
          </div>
        </div>

        <div className="blog-navbar__actions">
          <button
            type="button"
            className={`pill-btn ${showSavedOnly ? 'is-active' : ''}`}
            onClick={onToggleSavedOnly}
            aria-pressed={showSavedOnly}
          >
            Saved ({savedCount})
          </button>

          <button
            type="button"
            className="pill-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </div>
    </header>
  );
}
