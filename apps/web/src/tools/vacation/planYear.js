/* Which year a Vacations leave block belongs to.
 *
 * Blocks are saved as ISO week numbers. Blocks saved before December 2026
 * carry no year: the planner could only show the current year, and every one
 * of them was planned for 2026. Without this rule the Schedule and Dashboard
 * would read them as "this year" and move all of them into 2027 on 1 January.
 * New blocks are saved with their year. */
export const LEGACY_PLAN_YEAR = 2026;

export const blockYear = b => (Number.isInteger(b?.year) ? b.year : LEGACY_PLAN_YEAR);

export const blocksInYear = (blocks, year) => (blocks || []).filter(b => blockYear(b) === year);

/** ISO week-numbering year of a local date (29 Dec 2025 belongs to 2026). */
export function isoWeekYear(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  return d.getUTCFullYear();
}
