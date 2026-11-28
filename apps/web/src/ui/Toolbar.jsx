/* Compact horizontal toolbar row that wraps gracefully on narrow screens. */
export default function Toolbar({ className = '', children, ...rest }) {
  return (
    <div className={`ui-toolbar ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
