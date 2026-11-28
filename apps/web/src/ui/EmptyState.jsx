/* Quiet empty-state card with optional icon, copy and primary action. */
export default function EmptyState({ icon: Icon, title, children, action, className = '' }) {
  return (
    <div className={`mx-auto my-8 max-w-md rounded-panel border border-dashed border-line-strong bg-panel/60 p-6 text-center ${className}`.trim()}>
      {Icon && (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-soft text-ink-3" aria-hidden="true">
          <Icon size={18} strokeWidth={1.75} />
        </div>
      )}
      <h3 className="t-section">{title}</h3>
      {children && <p className="mt-2 text-sm text-ink-2">{children}</p>}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
