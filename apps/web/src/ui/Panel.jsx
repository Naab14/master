/* Quiet surface panel with crisp hairline border and optional header/actions. */
export default function Panel({ title, subtitle, actions, padded = true, className = '', children, ...rest }) {
  return (
    <section className={`ui-panel ${className}`.trim()} {...rest}>
      {(title || actions) && (
        <header className="ui-panel__head">
          <div className="min-w-0 flex-1">
            {title && <h2 className="ui-panel__title">{title}</h2>}
            {subtitle && <p className="ui-panel__subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={padded ? 'ui-panel__body' : ''}>{children}</div>
    </section>
  );
}
