import { initials } from '../workforce/logic/model';
import { contrastInk } from './color';

/* Operator / member avatar with WCAG-safe computed foreground ink.
 * Accepts either `person` ({ name, avatar, color }) or direct `name`/`color`/`src`. */
export default function Avatar({ person, name, color, src, size = 28, className = '' }) {
  const displayName = person?.name ?? name ?? '';
  const bg = person?.color ?? color;
  const img = person?.avatar ?? src;
  const fg = bg ? contrastInk(bg, '#FFFFFF') : 'var(--ink)';
  const style = {
    width: size,
    height: size,
    fontSize: Math.max(10, Math.round(size * 0.4)),
    background: bg || 'var(--surface-soft)',
    color: fg,
  };
  if (img) {
    return <img src={img} alt="" className={`ui-avatar ${className}`.trim()} style={style} />;
  }
  return (
    <span className={`ui-avatar ${className}`.trim()} style={style} aria-hidden="true">
      {initials(displayName)}
    </span>
  );
}
