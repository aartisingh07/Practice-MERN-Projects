import { useMemo, useState } from 'react';
import postsData from './data/posts.json';
import { Navbar } from './components/Navbar';
import { SearchFilterBar } from './components/SearchFilterBar';
import { PostCard } from './components/PostCard';
import { PostModal } from './components/PostModal';

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedTag, setSelectedTag] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [savedIds, setSavedIds] = useState(['post-1']);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [activePost, setActivePost] = useState(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(postsData.map((post) => post.category)));
    return ['All', ...unique];
  }, []);

  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = postsData.filter((post) => {
      const matchesCategory =
        selectedCategory === 'All' || post.category === selectedCategory;
      const matchesTag = !selectedTag || post.tags.includes(selectedTag);
      const matchesSaved = !showSavedOnly || savedIds.includes(post.id);
      const matchesQuery =
        !query ||
        post.title.toLowerCase().includes(query) ||
        post.excerpt.toLowerCase().includes(query) ||
        post.author.toLowerCase().includes(query) ||
        post.tags.some((tag) => tag.toLowerCase().includes(query));

      return matchesCategory && matchesTag && matchesSaved && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.date) - new Date(b.date);
      }
      if (sortBy === 'shortest') {
        return a.readTime - b.readTime;
      }
      return new Date(b.date) - new Date(a.date);
    });
  }, [searchQuery, selectedCategory, selectedTag, sortBy, showSavedOnly, savedIds]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCategory !== 'All' ||
    Boolean(selectedTag) ||
    showSavedOnly;

  const handleToggleSave = (id) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectTag = (tag) => {
    setSelectedTag((prev) => (prev === tag ? '' : tag));
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedTag('');
    setShowSavedOnly(false);
    setSortBy('newest');
  };

  return (
    <div className="blog-app" data-theme={theme}>
      <Navbar
        totalPosts={postsData.length}
        savedCount={savedIds.length}
        showSavedOnly={showSavedOnly}
        onToggleSavedOnly={() => setShowSavedOnly((prev) => !prev)}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      <main className="blog-container blog-main">
        <section className="blog-hero">
          <span className="blog-hero__eyebrow">Mini Project • React Blog UI</span>
          <h1 className="blog-hero__title">
            Full-Stack, Real-Time &amp; Frontend Engineering Notes
          </h1>
          <p className="blog-hero__lead">
            Articles rendered dynamically from a structured <code>posts.json</code>{' '}
            dataset with instant keyword search, category &amp; tag filters, sorting,
            bookmarks, and an interactive article reader.
          </p>
        </section>

        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          selectedTag={selectedTag}
          onClearTag={() => setSelectedTag('')}
          sortBy={sortBy}
          onSortChange={setSortBy}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
        />

        <section aria-label="Blog post feed">
          <div className="feed-status">
            <p>
              Showing <strong>{filteredPosts.length}</strong> of{' '}
              <strong>{postsData.length}</strong> posts
            </p>
          </div>

          {filteredPosts.length === 0 ? (
            <div className="empty-state">
              <h2>No matching articles found</h2>
              <p>
                Try adjusting your search keywords, clearing the active tag, or
                resetting filters.
              </p>
              <button
                type="button"
                className="read-more-btn"
                onClick={handleResetFilters}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="posts-grid">
              {filteredPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isSaved={savedIds.includes(post.id)}
                  selectedTag={selectedTag}
                  onToggleSave={handleToggleSave}
                  onSelectTag={handleSelectTag}
                  onReadPost={setActivePost}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="blog-footer">
        <div className="blog-container blog-footer__inner">
          <p>DevNotes • Built with React + JSON post feed</p>
          <p>Aarti Arvind Singh • Week 1 Mini Project</p>
        </div>
      </footer>

      <PostModal
        post={activePost}
        isSaved={activePost ? savedIds.includes(activePost.id) : false}
        onToggleSave={handleToggleSave}
        onClose={() => setActivePost(null)}
      />
    </div>
  );
}
