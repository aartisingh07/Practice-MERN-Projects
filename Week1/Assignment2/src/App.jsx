import { useMemo, useState } from 'react';
import { Button, Card, Footer, Form, Header } from './components';

const INITIAL_PROJECTS = [
  {
    id: 'where-to',
    title: 'Where To? — Collaborative Hangout Platform',
    category: 'Real-Time',
    subtitle: 'Socket.io + MERN + OAuth 2.0',
    description:
      'Real-time collaborative decision app supporting passwordless 6-character room lobbies, live 30s voting rounds, synchronized Pomodoro timers, and direct messaging.',
    details:
      'Includes a squad centroid midpoint algorithm paired with Geoapify Places API for 3-tier venue ranking, Cloudinary media pipelines, and MongoDB TTL indexes for automated cleanup.',
    tags: ['React', 'Node.js', 'Socket.io', 'MongoDB', 'OAuth 2.0'],
    pinned: true,
  },
  {
    id: 'campass',
    title: 'CamPass — Digital Railway Concession System',
    category: 'Full-Stack',
    subtitle: 'MERN + Tesseract.js OCR',
    description:
      'Digitizes the campus railway concession workflow with automated PDF generation, OCR-based Aadhaar verification, and role-based approval dashboards.',
    details:
      'Supports pagination, sorting, and advanced filtering across student and admin dashboards to manage high-volume concession applications.',
    tags: ['MongoDB', 'Express.js', 'React', 'Node.js', 'Tesseract.js'],
    pinned: false,
  },
  {
    id: 'upskillr',
    title: 'UpSkillR — Learning Management System',
    category: 'Full-Stack',
    subtitle: 'MERN + Role-Based Access Control',
    description:
      'Modular LMS platform built to deliver structured courses, monitor student progress, and run interactive skill assessments.',
    details:
      'Implements JWT authentication and strict RBAC separation between administrative course management and student learning views.',
    tags: ['React', 'Express.js', 'MongoDB', 'JWT', 'REST APIs'],
    pinned: false,
  },
  {
    id: 'ui-kit',
    title: 'Reusable React Component Library',
    category: 'UI Components',
    subtitle: 'Props & State Architecture',
    description:
      'Five composable UI primitives (Header, Footer, Card, Button, Form) built with clean prop contracts and reactive state updates.',
    details:
      'Demonstrates controlled form validation, dynamic card filtering, pin/highlight state lifting, local expandable card state, and dark/light theme switching.',
    tags: ['React 19', 'Props', 'useState', 'CSS Variables'],
    pinned: true,
  },
];

const NAV_ITEMS = [
  { label: 'All', value: 'All' },
  { label: 'Full-Stack', value: 'Full-Stack' },
  { label: 'Real-Time', value: 'Real-Time' },
  { label: 'UI Components', value: 'UI Components' },
];

const FORM_FIELDS = [
  {
    name: 'title',
    label: 'Project / Component Title',
    type: 'text',
    placeholder: 'e.g., AI Study Planner',
    required: true,
    minLength: 3,
  },
  {
    name: 'category',
    label: 'Category',
    type: 'select',
    options: ['Full-Stack', 'Real-Time', 'UI Components'],
    defaultValue: 'Full-Stack',
    required: true,
  },
  {
    name: 'subtitle',
    label: 'Stack / Subtitle',
    type: 'text',
    placeholder: 'e.g., React + Express + MongoDB',
    required: true,
  },
  {
    name: 'description',
    label: 'Short Description',
    type: 'textarea',
    rows: 3,
    placeholder: 'Describe what it builds and how props/state or APIs are used...',
    required: true,
    minLength: 10,
  },
  {
    name: 'tags',
    label: 'Tags (comma-separated)',
    type: 'text',
    placeholder: 'React, Node.js, CSS3',
    defaultValue: 'React, JavaScript',
  },
];

const CATEGORY_TONES = {
  'Full-Stack': 'indigo',
  'Real-Time': 'emerald',
  'UI Components': 'sky',
};

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [projects, setProjects] = useState(INITIAL_PROJECTS);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);

  const visibleProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return projects.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      const matchesPinned = !showPinnedOnly || item.pinned;
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.tags.some((tag) => tag.toLowerCase().includes(query));
      return matchesCategory && matchesPinned && matchesQuery;
    });
  }, [projects, selectedCategory, showPinnedOnly, searchQuery]);

  const pinnedCount = useMemo(
    () => projects.filter((item) => item.pinned).length,
    [projects]
  );

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleAddProject = (formValues) => {
    const parsedTags = String(formValues.tags ?? '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);

    const newProject = {
      id: `item-${Date.now()}`,
      title: formValues.title.trim(),
      category: formValues.category,
      subtitle: formValues.subtitle.trim(),
      description: formValues.description.trim(),
      details: 'Added dynamically via the reusable Form component state.',
      tags: parsedTags.length > 0 ? parsedTags : ['React'],
      pinned: false,
    };

    setProjects((prev) => [newProject, ...prev]);
    setSelectedCategory('All');
    setShowPinnedOnly(false);
  };

  const handleTogglePin = (id) => {
    setProjects((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, pinned: !item.pinned } : item
      )
    );
  };

  const handleRemoveProject = (id) => {
    setProjects((prev) => prev.filter((item) => item.id !== id));
  };

  const handleResetDemo = () => {
    setProjects(INITIAL_PROJECTS);
    setSelectedCategory('All');
    setSearchQuery('');
    setShowPinnedOnly(false);
  };

  return (
    <div className="app-shell" data-theme={theme}>
      {/* 1. Reusable Header Component */}
      <Header
        brand="AS"
        title="React Component Showcase"
        badgeText="Assignment 2"
        navItems={NAV_ITEMS}
        activeNav={selectedCategory}
        onSelectNav={setSelectedCategory}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main className="ui-container main-layout">
        {/* Intro + Filter Bar */}
        <section className="hero-banner">
          <div>
            <span className="eyebrow">5 Reusable Components • Props &amp; State</span>
            <h1 className="hero-heading">
              Dynamic Project &amp; Component Board
            </h1>
            <p className="hero-copy">
              Built with modular <code>Header</code>, <code>Footer</code>,{' '}
              <code>Card</code>, <code>Button</code>, and <code>Form</code>{' '}
              components. Filter categories, pin highlights, toggle card details,
              switch themes, or add new cards dynamically below.
            </p>
          </div>

          <div className="toolbar">
            <div className="toolbar-filters" role="group" aria-label="Category filters">
              {NAV_ITEMS.map((item) => (
                <Button
                  key={item.value}
                  variant={selectedCategory === item.value ? 'primary' : 'outline'}
                  size="sm"
                  active={selectedCategory === item.value}
                  onClick={() => setSelectedCategory(item.value)}
                >
                  {item.label}
                </Button>
              ))}
              <Button
                variant={showPinnedOnly ? 'secondary' : 'outline'}
                size="sm"
                active={showPinnedOnly}
                onClick={() => setShowPinnedOnly((prev) => !prev)}
              >
                Pinned ({pinnedCount})
              </Button>
            </div>

            <div className="toolbar-search">
              <input
                type="search"
                className="ui-input search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, description, or tag..."
                aria-label="Search projects"
              />
              <Button variant="ghost" size="sm" onClick={handleResetDemo}>
                Reset Board
              </Button>
            </div>
          </div>
        </section>

        {/* Main Split: Dynamic Cards Grid + Reusable Form & Button Showcase */}
        <div className="workspace-grid">
          <section aria-label="Dynamic Cards List" className="cards-section">
            <div className="section-bar">
              <h2 className="section-heading">
                Showing {visibleProjects.length} of {projects.length} Items
              </h2>
              <span className="section-meta">
                Filter: <strong>{selectedCategory}</strong>
              </span>
            </div>

            {visibleProjects.length === 0 ? (
              /* 3. Reusable Card used for Empty State */
              <Card
                title="No matching items found"
                badge="Empty State"
                badgeTone="sky"
                description="Try clearing your search query, turning off the Pinned filter, or resetting the board."
                actions={
                  <Button variant="primary" size="sm" onClick={handleResetDemo}>
                    Restore Default Items
                  </Button>
                }
              />
            ) : (
              <div className="cards-grid">
                {visibleProjects.map((item) => (
                  <Card
                    key={item.id}
                    title={item.title}
                    subtitle={item.subtitle}
                    description={item.description}
                    details={item.details}
                    badge={item.category}
                    badgeTone={CATEGORY_TONES[item.category] ?? 'indigo'}
                    tags={item.tags}
                    highlighted={item.pinned}
                    actions={
                      <>
                        {/* 4. Reusable Button Components */}
                        <Button
                          variant={item.pinned ? 'primary' : 'outline'}
                          size="sm"
                          active={item.pinned}
                          onClick={() => handleTogglePin(item.id)}
                        >
                          {item.pinned ? 'Pinned' : 'Pin Card'}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleRemoveProject(item.id)}
                        >
                          Remove
                        </Button>
                      </>
                    }
                  />
                ))}
              </div>
            )}
          </section>

          <aside className="sidebar-panel" aria-label="Create Item and Button Variants">
            {/* 5. Reusable Form Component */}
            <Card highlighted>
              <Form
                title="Add Dynamic Card"
                subtitle="Submits controlled state into the Card list."
                fields={FORM_FIELDS}
                submitLabel="Add Card"
                resetLabel="Clear"
                onSubmit={handleAddProject}
              />
            </Card>

            {/* Button Variants Reference Card */}
            <Card
              title="Reusable Button Variants"
              badge="Props Demo"
              badgeTone="sky"
              description="Same Button component rendered with different variant and size props."
            >
              <div className="button-showcase">
                <Button variant="primary" size="sm">Primary</Button>
                <Button variant="secondary" size="sm">Secondary</Button>
                <Button variant="outline" size="sm">Outline</Button>
                <Button variant="ghost" size="sm">Ghost</Button>
                <Button variant="danger" size="sm">Danger</Button>
                <Button variant="primary" size="sm" disabled>Disabled</Button>
              </div>
            </Card>
          </aside>
        </div>
      </main>

      {/* 2. Reusable Footer Component */}
      <Footer
        brand="Aarti Arvind Singh"
        tagline="Week 1 • Assignment 2 — Reusable React Components (Header, Footer, Card, Button, Form)"
        stats={[
          { label: 'Total Cards', value: projects.length },
          { label: 'Visible', value: visibleProjects.length },
          { label: 'Pinned', value: pinnedCount },
        ]}
        links={[
          { label: 'GitHub', href: 'https://github.com/aartisingh07', external: true },
          { label: 'LinkedIn', href: 'https://www.linkedin.com/in/aartissingh', external: true },
          { label: 'Live Portfolio', href: 'https://portfolio-aarti-singh.vercel.app/', external: true },
        ]}
      />
    </div>
  );
}
