/* Consistent screen header across all planning views and tools. */
export default function PageHeader({ title, subtitle, children, className = '' }) {
  return (
    <header className={`wf-pagehead no-print ${className}`.trim()}>
      <div className="min-w-0">
        <h1 className="wf-pagehead__title">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-ink-3">{subtitle}</p>}
      </div>
      {children && (
        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          {children}
        </div>
      )}
    </header>
  );
}
