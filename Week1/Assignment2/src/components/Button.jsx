/**
 * Reusable Button component supporting variants, sizes, active toggle state,
 * and standard HTML button attributes.
 */
export function Button({
  children,
  label,
  variant = 'primary',
  size = 'md',
  type = 'button',
  active = false,
  disabled = false,
  fullWidth = false,
  onClick,
  className = '',
  ...rest
}) {
  const classes = [
    'ui-btn',
    `ui-btn--${variant}`,
    `ui-btn--${size}`,
    active ? 'is-active' : '',
    fullWidth ? 'ui-btn--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled}
      onClick={onClick}
      aria-pressed={active || undefined}
      {...rest}
    >
      {children ?? label}
    </button>
  );
}
