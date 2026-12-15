/* Links into Schedule's day view for one shift and line, e.g. from a
 * qualification gap on the Dashboard: #/schedule/day/2026-12-16/<shift>/<line>. */
const DAY = /^#\/schedule\/day\/(\d{4}-\d{2}-\d{2})(?:\/([^/]+))?(?:\/([^/]+))?$/;

export function dayLink(date, shiftId, reqId) {
  return ['#/schedule/day', date, shiftId, reqId].filter(Boolean).map(s => (s.startsWith('#') ? s : encodeURIComponent(s))).join('/');
}

export function parseDayLink(hash) {
  const m = DAY.exec(hash || '');
  if (!m) return null;
  return { date: m[1], shiftId: m[2] ? decodeURIComponent(m[2]) : null, reqId: m[3] ? decodeURIComponent(m[3]) : null };
}
