/**
 * Reusable Footer component rendering branding, quick links,
 * and dynamic live summary stats passed via props.
 */
export function Footer({
  brand = 'Aarti Arvind Singh',
  tagline = 'Reusable React Components Practice (Props & State)',
  links = [],
  stats = [],
}) {
  return (
    <footer className="ui-footer">
      <div className="ui-container ui-footer__inner">
        <div className="ui-footer__info">
          <p className="ui-footer__brand">{brand}</p>
          <p className="ui-footer__tagline">{tagline}</p>
        </div>

        {stats.length > 0 && (
          <div className="ui-footer__stats" aria-label="Workspace Statistics">
            {stats.map((stat) => (
              <div key={stat.label} className="ui-footer__stat">
                <span className="ui-footer__stat-value">{stat.value}</span>
                <span className="ui-footer__stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        )}

        {links.length > 0 && (
          <ul className="ui-footer__links">
            {links.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  target={link.external ? '_blank' : undefined}
                  rel={link.external ? 'noopener noreferrer' : undefined}
                  className="ui-footer__link"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </footer>
  );
}
