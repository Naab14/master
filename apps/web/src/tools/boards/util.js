export function statusColumn(board) {
  return board.columns.find(c => c.type === 'status');
}

export function initials(name) {
  return name
    .split(/\s+/)
    .map(w => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

const AVATAR_PALETTE = ['#0073ea', '#a25ddc', '#00c875', '#e2445c', '#fdab3d', '#579bfc', '#ff642e'];

export function avatarColor(name) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_PALETTE[h % AVATAR_PALETTE.length];
}

/** A date cell holds YYYY-MM-DD; anything else is shown as typed. */
export const isIsoDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '');

/* Text on a user-chosen colour: near-black or white, whichever reads better
 * (WCAG contrast). Unknown colours keep white. */
const lum = hex => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return null;
  const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function textOn(hex) {
  const L = lum(hex);
  if (L === null) return '#ffffff';
  const dark = 0.012; // #1c1b19
  return (L + 0.05) / (dark + 0.05) >= 1.05 / (L + 0.05) ? '#1c1b19' : '#ffffff';
}
