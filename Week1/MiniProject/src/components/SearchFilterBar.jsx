/**
 * Search input, category filter pills, active tag pill, and sort controls.
 */
export function SearchFilterBar({
  searchQuery,
  onSearchChange,
  categories,
  selectedCategory,
  onSelectCategory,
  selectedTag,
  onClearTag,
  sortBy,
  onSortChange,
  hasActiveFilters,
  onResetFilters,
}) {
  return (
    <section className="filter-bar" aria-label="Search and filter articles">
      <div className="filter-bar__top">
        <div className="search-box">
          <label htmlFor="blog-search" className="sr-only">
            Search blog posts
          </label>
          <input
            id="blog-search"
            type="search"
            className="search-box__input"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search articles by title, keyword, or tag..."
          />
        </div>

        <div className="sort-box">
          <label htmlFor="blog-sort" className="sort-box__label">
            Sort:
          </label>
          <select
            id="blog-sort"
            className="sort-box__select"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="shortest">Shortest Read</option>
          </select>
        </div>
      </div>

      <div className="filter-bar__bottom">
        <div className="category-pills" role="group" aria-label="Filter by category">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={`filter-pill ${
                selectedCategory === category ? 'is-active' : ''
              }`}
              onClick={() => onSelectCategory(category)}
              aria-pressed={selectedCategory === category}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="filter-bar__meta">
          {selectedTag && (
            <button
              type="button"
              className="active-tag-chip"
              onClick={onClearTag}
              title="Clear tag filter"
            >
              Tag: #{selectedTag} &times;
            </button>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              className="reset-link"
              onClick={onResetFilters}
            >
              Reset all
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
