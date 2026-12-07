import { useState } from 'react';
import { Button } from './Button';

/**
 * Reusable Card component displaying structured content, badges, tags,
 * expandable extra details (local state), and custom action controls.
 */
export function Card({
  title,
  subtitle,
  description,
  details,
  badge,
  badgeTone = 'indigo',
  tags = [],
  highlighted = false,
  actions,
  children,
  className = '',
}) {
  const [expanded, setExpanded] = useState(false);

  const cardClasses = [
    'ui-card',
    highlighted ? 'ui-card--highlighted' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article className={cardClasses}>
      {(badge || subtitle) && (
        <div className="ui-card__meta">
          {badge && (
            <span className={`ui-badge ui-badge--${badgeTone}`}>{badge}</span>
          )}
          {subtitle && <span className="ui-card__subtitle">{subtitle}</span>}
        </div>
      )}

      {title && <h3 className="ui-card__title">{title}</h3>}
      {description && <p className="ui-card__description">{description}</p>}

      {details && (
        <div className="ui-card__details-block">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
          >
            {expanded ? 'Hide Details' : 'Show Details'}
          </Button>
          {expanded && <p className="ui-card__details-text">{details}</p>}
        </div>
      )}

      {children}

      {tags.length > 0 && (
        <div className="ui-card__tags" aria-label="Technologies">
          {tags.map((tag) => (
            <span key={tag} className="ui-chip">
              {tag}
            </span>
          ))}
        </div>
      )}

      {actions && <div className="ui-card__actions">{actions}</div>}
    </article>
  );
}
