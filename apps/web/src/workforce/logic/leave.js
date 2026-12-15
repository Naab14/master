/* One leave record (UPGRADE-2026-12.md §5a): leave is saved only as dated
 * attendance entries. One request is a group of entries sharing a `leaveId`,
 * one per working day, each with its own `leaveStatus`. The Vacations week
 * grid shows those groups as week blocks; these helpers turn its edits into
 * entry operations, and old week blocks into entries (the migration).
 * Pure functions: the caller passes `isWorkDay(personId, date)`. */
import { addDays, dateRange, isoWeek, isoWeekStart, isoWeekYear as weekYear } from './time';

export const LEAVE_STATUSES = ['draft', 'pending', 'requested', 'approved'];
const entryId = (leaveId, date) => `${leaveId}_${date}`;

/** Dates of a week range in an ISO year that the person works; Mon–Fri when they work none. */
export function leaveDates(personId, year, startWeek, endWeek, isWorkDay) {
  const all = dateRange(isoWeekStart(year, startWeek), addDays(isoWeekStart(year, endWeek), 6));
  const work = all.filter(d => isWorkDay(personId, d));
  if (work.length) return work;
  return all.filter(d => { const w = new Date(`${d}T12:00:00Z`).getUTCDay(); return w >= 1 && w <= 5; });
}

function entry(leaveId, personId, date, status, { reasonId, note }) {
  return {
    id: entryId(leaveId, date), personId, date, reasonId, fullDay: true, hours: null, start: null, end: null,
    comment: note || '', tentative: status !== 'approved', leaveId, leaveStatus: status,
  };
}

/** Leave groups from entries: leaveId -> { leaveId, personId, entries (by date) }. */
export function leaveGroups(entries) {
  const out = new Map();
  for (const e of entries || []) {
    if (!e.leaveId) continue;
    const g = out.get(e.leaveId) || { leaveId: e.leaveId, personId: e.personId, entries: [] };
    g.entries.push(e);
    out.set(e.leaveId, g);
  }
  for (const g of out.values()) g.entries.sort((a, b) => a.date.localeCompare(b.date));
  return out;
}

/** The status most of a group's days have (ties: the more advanced one). */
function mainStatus(entries) {
  const n = {};
  for (const e of entries) n[e.leaveStatus || 'approved'] = (n[e.leaveStatus || 'approved'] || 0) + 1;
  return Object.keys(n).sort((a, b) => n[b] - n[a] || LEAVE_STATUSES.indexOf(b) - LEAVE_STATUSES.indexOf(a))[0];
}

/**
 * Week blocks for the Vacations grid, in its own shape. Only operators linked
 * to a profile (`personId`) show leave; nothing is matched by name.
 */
export function blocksFromEntries(entries, operators) {
  const opOf = new Map();
  for (const o of operators || []) if (o.personId && !opOf.has(o.personId)) opOf.set(o.personId, o.id);
  const blocks = [];
  for (const g of leaveGroups(entries).values()) {
    const operatorId = opOf.get(g.personId);
    if (!operatorId || !g.entries.length) continue;
    // A request across New Year shows as one block per ISO year, so each
    // year's plan and coverage see their part. The first part keeps the
    // request id; later ones are `leaveId#year` (see `blockPart`).
    const years = [...new Set(g.entries.map(e => weekYear(e.date)))];
    years.forEach((year, i) => {
      const part = g.entries.filter(e => weekYear(e.date) === year);
      const status = mainStatus(part);
      const dayStatuses = {};
      for (const e of part) if ((e.leaveStatus || 'approved') !== status) dayStatuses[e.date] = e.leaveStatus;
      // Weekly coverage reads one status per week: each week keeps its own
      // when it differs from the request's (an approved week stays approved).
      const weekStatuses = {};
      const byWeek = new Map();
      for (const e of part) byWeek.set(isoWeek(e.date), [...(byWeek.get(isoWeek(e.date)) || []), e]);
      for (const [w, es] of byWeek) { const ws = mainStatus(es); if (ws !== status) weekStatuses[w] = ws; }
      // A week inside the range with no entry left isn't leave at all.
      for (let w = isoWeek(part[0].date); w <= isoWeek(part[part.length - 1].date); w++) if (!byWeek.has(w)) weekStatuses[w] = 'none';
      blocks.push({
        id: i === 0 ? g.leaveId : `${g.leaveId}#${year}`, leaveId: g.leaveId, operatorId, personId: g.personId, year, status,
        startWeek: isoWeek(part[0].date), endWeek: isoWeek(part[part.length - 1].date),
        dates: part.map(e => e.date),
        ...(Object.keys(dayStatuses).length ? { dayStatuses } : {}),
        ...(Object.keys(weekStatuses).length ? { weekStatuses } : {}),
        ...(part[0].comment ? { note: part[0].comment } : {}),
      });
    });
  }
  return blocks;
}

/** The entries behind one block id: the whole request, or one year's part of it. */
export function blockPart(groups, blockId) {
  const [leaveId, year] = String(blockId).split('#');
  const g = groups.get(leaveId);
  if (!g) return null;
  if (!year) {
    const first = weekYear(g.entries[0].date);
    return { ...g, entries: g.entries.filter(e => weekYear(e.date) === first) };
  }
  return { ...g, entries: g.entries.filter(e => weekYear(e.date) === Number(year)) };
}

/** New leave: one entry per working day of the week range. */
export function addLeaveOps({ leaveId, personId, year, startWeek, endWeek, status = 'draft', reasonId, note }, isWorkDay) {
  return leaveDates(personId, year, startWeek, endWeek, isWorkDay)
    .map(d => ({ op: 'put', col: 'entries', id: entryId(leaveId, d), value: entry(leaveId, personId, d, status, { reasonId, note }) }));
}

/** Move or resize. Unchanged range: nothing. A move keeps the request's exact
 * days (and their statuses), shifted by whole weeks. A resize keeps the days
 * already in range and fills only the weeks it adds. */
export function resizeLeaveOps(group, { year, startWeek, endWeek, status, reasonId }, isWorkDay) {
  const have = new Map(group.entries.map(e => [e.date, e]));
  if (!group.entries.length) return [];
  const first = group.entries[0].date, last = group.entries[group.entries.length - 1].date;
  const curYear = weekYear(first), curStart = isoWeek(first), curEnd = isoWeek(last);
  if (curYear === year && curStart === startWeek && curEnd === endWeek) return [];
  const want = new Map(); // date -> entry it comes from (null: a new day)
  if (curYear === year && endWeek - startWeek === curEnd - curStart) {
    const shift = (startWeek - curStart) * 7;
    for (const e of group.entries) want.set(addDays(e.date, shift), e);
  } else {
    const inRange = d => weekYear(d) === year && isoWeek(d) >= startWeek && isoWeek(d) <= endWeek;
    for (const e of group.entries) if (inRange(e.date)) want.set(e.date, e);
    for (const d of leaveDates(group.personId, year, startWeek, endWeek, isWorkDay)) {
      const w = isoWeek(d);
      if (curYear !== year || w < curStart || w > curEnd) want.set(d, null);
    }
  }
  const note = group.entries[0]?.comment;
  const reason = reasonId || group.entries[0]?.reasonId;
  const ops = [];
  for (const [d, e] of have) if (!want.has(d)) ops.push({ op: 'del', col: 'entries', id: e.id });
  for (const [d, src] of want) {
    const cur = have.get(d);
    const st = src ? src.leaveStatus : status;
    if (cur && cur.leaveStatus === st) continue;
    const value = cur ? { ...cur, leaveStatus: st, tentative: st !== 'approved' }
      : src ? { ...src, id: entryId(group.leaveId, d), date: d }
        : entry(group.leaveId, group.personId, d, status, { reasonId: reason, note });
    ops.push({ op: 'put', col: 'entries', id: value.id, value });
  }
  return ops;
}

/** One status for every day of the request (clears per-day statuses). */
export function statusOps(group, status) {
  return group.entries.filter(e => e.leaveStatus !== status)
    .map(e => ({ op: 'put', col: 'entries', id: e.id, value: { ...e, leaveStatus: status, tentative: status !== 'approved' } }));
}

/** One day's status (requirement 5: edit one date). Null if the day has no entry. */
export function dayStatusOps(group, date, status) {
  const e = group.entries.find(x => x.date === date);
  if (!e || e.leaveStatus === status) return e ? [] : null;
  return [{ op: 'put', col: 'entries', id: e.id, value: { ...e, leaveStatus: status, tentative: status !== 'approved' } }];
}

export function noteOps(group, note) {
  const text = (note || '').trim();
  return group.entries.filter(e => (e.comment || '') !== text).map(e => ({ op: 'put', col: 'entries', id: e.id, value: { ...e, comment: text } }));
}

export const deleteLeaveOps = group => group.entries.map(e => ({ op: 'del', col: 'entries', id: e.id }));

/**
 * The migration (needs the owner's go-ahead on production): each block of a
 * linked operator becomes a leave group with the same id, keeping per-day
 * statuses on the days that have an entry. Blocks of unlinked operators are
 * returned in `skipped`, never guessed.
 */
export function migrateBlocks(blocks, operators, { reasonId, legacyYear = 2026 }, isWorkDay) {
  const ops = [];
  const skipped = [];
  for (const b of blocks || []) {
    const personId = (operators || []).find(o => o.id === b.operatorId)?.personId;
    if (!personId) { skipped.push(b.id); continue; }
    const year = Number.isInteger(b.year) ? b.year : legacyYear;
    const leaveId = `lv_${b.id}`;
    for (const d of leaveDates(personId, year, b.startWeek, b.endWeek, isWorkDay)) {
      const status = b.dayStatuses?.[d] || b.status || 'approved';
      if (status === 'off') continue; // a day removed from the week block
      ops.push({ op: 'put', col: 'entries', id: entryId(leaveId, d), value: entry(leaveId, personId, d, status, { reasonId, note: b.note }) });
    }
  }
  return { ops, skipped };
}

/** Remove one day from a request. Null if the day has no entry. */
export function removeDayOps(group, date) {
  const e = group.entries.find(x => x.date === date);
  return e ? [{ op: 'del', col: 'entries', id: e.id }] : null;
}

/** Editing a leave day elsewhere: decided means approved; undecided keeps draft/requested. */
export function leaveStatusFor(prev, tentative) {
  if (!tentative) return 'approved';
  return prev && prev !== 'approved' ? prev : 'requested';
}
