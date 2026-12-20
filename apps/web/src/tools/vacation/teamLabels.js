/* Team names for Vacations (requirement 10), labels only.
 *
 * Vacations still saves its own two groups per operator (`shift`: 'S1' or
 * 'S2') and still counts coverage per group, exactly as before. What changes
 * is what people see: a linked operator shows the team their People profile
 * belongs to in planning, and each group is named after the planning teams of
 * the people in it. A group with nobody linked is called "Group 1" / "Group 2".
 */

export const GROUPS = ['S1', 'S2'];

/**
 * @param operators  Vacations operators
 * @param teamNameOf (personId) => planning team name or null
 * @param t          i18n
 * @returns { teamOf: Map(operatorId → name|null), group: { S1: heading, S2: heading }, short: { S1: 'Group 1', S2: 'Group 2' } }
 */
export function teamLabels(operators, teamNameOf, t) {
  const teamOf = new Map();
  const names = { S1: [], S2: [] };
  for (const op of operators) {
    const name = op.personId ? teamNameOf(op.personId) || null : null;
    teamOf.set(op.id, name);
    if (name && op.active !== false && names[op.shift] && !names[op.shift].includes(name)) names[op.shift].push(name);
  }
  const group = {};
  const short = {};
  GROUPS.forEach((g, i) => {
    const list = names[g].sort((a, b) => a.localeCompare(b));
    const base = t('Group {n}', { n: i + 1 });
    short[g] = base;
    // The group number always stays, so two groups never read the same (the
    // same team can have people in both). One or two teams are named; more
    // than that would crowd the heading.
    group[g] = !list.length ? base
      : list.length <= 2 ? t('{group} · {teams}', { group: base, teams: list.join(' + ') })
      : t('{group} · {n} teams', { group: base, n: list.length });
  });
  return { teamOf, group, short };
}
