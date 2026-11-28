import { Check, Clock, FileEdit, HelpCircle } from 'lucide-react';

const ICONS = {
  approved: Check,
  pending: Clock,
  draft: FileEdit,
  requested: HelpCircle,
};

/* Leave status badge (approved | pending | draft | requested).
 * Pairs distinct border styles (solid/dashed/soft/dotted) and an icon with text. */
export default function LeaveBadge({ status = 'approved', className = '', children, ...rest }) {
  const Icon = ICONS[status] || Check;
  return (
    <span className={`ui-pill ui-pill--${status} ${className}`.trim()} {...rest}>
      <Icon size={12} strokeWidth={2.25} className="shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}
