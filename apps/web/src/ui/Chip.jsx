/* Compact filter/selection chip with >=44px coarse touch target. */
export default function Chip({ active = false, className = '', children, ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`ui-chip ui-focus ${active ? 'ui-chip--active' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
