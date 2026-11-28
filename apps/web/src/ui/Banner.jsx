import { Info, AlertTriangle, AlertCircle, CheckCircle2 } from 'lucide-react';

const ICONS = {
  info: Info,
  ok: CheckCircle2,
  warn: AlertTriangle,
  bad: AlertCircle,
};

/* Inline status / notice banner. Pairs a semantic icon with clear copy. */
export default function Banner({ tone = 'info', action, className = '', children, ...rest }) {
  const Icon = ICONS[tone] || Info;
  return (
    <div
      role={tone === 'bad' ? 'alert' : 'status'}
      className={`ui-banner ui-banner--${tone} ${className}`.trim()}
      {...rest}
    >
      <Icon size={16} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-sm">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
