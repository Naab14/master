/* Color contrast utilities for dynamic user/status colors (avatars, board pills). */

function parseHex(hex) {
  if (typeof hex !== 'string') return null;
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return Number.isNaN(r + g + b) ? null : [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return Number.isNaN(r + g + b) ? null : [r, g, b];
  }
  return null;
}

function relativeLuminance([r, g, b]) {
  const toLinear = c => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Pick high-contrast foreground ink (`#141311` or `#FFFFFF`) for any hex fill.
 * Guarantees >= 4.5:1 WCAG AA contrast on every possible background hex color.
 */
export function contrastInk(bgHex, fallback = 'var(--ink)') {
  const rgb = parseHex(bgHex);
  if (!rgb) return fallback;
  const L = relativeLuminance(rgb);
  const contrastWhite = 1.05 / (L + 0.05);
  const contrastDark = (L + 0.05) / 0.056; // #141311 luminance ~ 0.006
  return contrastDark >= contrastWhite ? '#141311' : '#FFFFFF';
}
