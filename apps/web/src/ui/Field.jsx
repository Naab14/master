/* Labeled form field wrapper. */
export default function Field({ label, children, hint, error, className = '' }) {
  return (
    <label className={`ui-field ${className}`.trim()}>
      <span className="text-xs font-semibold text-ink-3">{label}</span>
      {children}
      {hint && <small className="ui-field__hint">{hint}</small>}
      {error && <small className="ui-field__error" role="alert">{error}</small>}
    </label>
  );
}
