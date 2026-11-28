import { Check, AlertTriangle, AlertCircle, Minus } from 'lucide-react';

const ICONS = {
  ok: Check,
  warn: AlertTriangle,
  bad: AlertCircle,
  idle: Minus,
};

/* Status badge for coverage and work status (ok | warn | bad | idle).
 * Never relies on color alone: always pairs a semantic Lucide icon with text. */
export default function StatusBadge({ tone = 'idle', className = '', children, ...rest }) {
  const Icon = ICONS[tone] || Minus;
  return (
    <span className={`ui-pill ui-pill--${tone} ${className}`.trim()} {...rest}>
      <Icon size={12} strokeWidth={2.25} className="shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}
