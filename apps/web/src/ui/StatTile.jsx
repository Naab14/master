import { Check, AlertTriangle, AlertCircle } from 'lucide-react';

const TONE_ICONS = {
  ok: Check,
  warn: AlertTriangle,
  bad: AlertCircle,
};

/* Quiet KPI tile with tabular JetBrains Mono value and optional tone signal. */
export default function StatTile({ label, value, detail, tone, onClick, className = '' }) {
  const Icon = tone ? TONE_ICONS[tone] : null;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`ui-stat ${onClick ? 'ui-stat--clickable ui-focus' : ''} ${tone ? `ui-stat--${tone}` : ''} ${className}`.trim()}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="ui-stat__label">{label}</span>
        {Icon && (
          <span className={`ui-stat__icon ui-stat__icon--${tone}`} aria-hidden="true">
            <Icon size={13} strokeWidth={2.25} />
          </span>
        )}
      </div>
      <div className="ui-stat__value">{value}</div>
      {detail && <div className="ui-stat__detail">{detail}</div>}
    </Tag>
  );
}
