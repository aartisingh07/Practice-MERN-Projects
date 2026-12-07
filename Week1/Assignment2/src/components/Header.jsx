import { useState } from 'react';
import { Button } from './Button';

/**
 * Reusable Header component with brand mark, dynamic navigation items,
 * theme toggle button, and responsive mobile drawer state.
 */
export function Header({
  brand = 'AS',
  title = 'Component Studio',
  navItems = [],
  activeNav,
  onSelectNav,
  theme = 'dark',
  onToggleTheme,
  badgeText,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNavClick = (itemValue) => {
    onSelectNav?.(itemValue);
    setMenuOpen(false);
  };

  return (
    <header className="ui-header">
      <div className="ui-container ui-header__inner">
        <div className="ui-header__brand">
          <span className="ui-brand-mark">&lt;{brand} /&gt;</span>
          <div className="ui-brand-copy">
            <span className="ui-brand-title">{title}</span>
            {badgeText && <span className="ui-brand-badge">{badgeText}</span>}
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="ui-header__menu-btn"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? 'Close' : 'Menu'}
        </Button>

        <nav
          className={`ui-header__nav ${menuOpen ? 'is-open' : ''}`}
          aria-label="Primary Navigation"
        >
          <ul className="ui-header__list">
            {navItems.map((item) => (
              <li key={item.value}>
                <Button
                  variant={activeNav === item.value ? 'primary' : 'ghost'}
                  size="sm"
                  active={activeNav === item.value}
                  onClick={() => handleNavClick(item.value)}
                >
                  {item.label}
                </Button>
              </li>
            ))}
          </ul>

          {onToggleTheme && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
