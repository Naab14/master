import { describe, it, expect } from 'vitest';
import { addLeaveOps, blockPart, leaveStatusFor, blocksFromEntries, deleteLeaveOps, dayStatusOps, leaveGroups, migrateBlocks, removeDayOps, resizeLeaveOps, statusOps, noteOps } from './leave';
import { weekday, isoWeek as isoWeekOf } from './time';
import { statusInWeek } from '../../tools/vacation/coverage';

// Works Mon–Thu only, to see that leave lands on working days.
const isWorkDay = (pid, d) => pid === 'p1' && weekday(d) <= 4;
const operators = [{ id: 'op1', personId: 'p1' }, { id: 'op2', personId: null }];
const apply = (entries, ops) => {
  const m = new Map(entries.map(e => [e.id, e]));
  for (const o of ops) { if (o.op === 'put') m.set(o.id, o.value); else m.delete(o.id); }
  return [...m.values()];
};

describe('one leave record', () => {
  const add = addLeaveOps({ leaveId: 'lv1', personId: 'p1', year: 2027, startWeek: 2, endWeek: 3, status: 'requested', reasonId: 'vac' }, isWorkDay);
  const entries = apply([], add);

  it('saves one entry per working day, dated, with its status', () => {
    expect(entries).toHaveLength(8);
    expect(entries[0]).toMatchObject({ date: '2027-01-11', personId: 'p1', leaveId: 'lv1', leaveStatus: 'requested', tentative: true, reasonId: 'vac', fullDay: true });
    expect(entries.every(e => weekday(e.date) <= 4)).toBe(true);
  });

  it('shows as a week block with its year for the linked operator only', () => {
    expect(blocksFromEntries(entries, operators)).toEqual([{ id: 'lv1', leaveId: 'lv1', operatorId: 'op1', personId: 'p1', year: 2027, status: 'requested', startWeek: 2, endWeek: 3, dates: entries.map(e => e.date) }]);
    expect(blocksFromEntries(entries, [{ id: 'x', personId: 'other' }])).toEqual([]);
  });

  it('approving sets every day; one day can differ', () => {
    let e2 = apply(entries, statusOps(leaveGroups(entries).get('lv1'), 'approved'));
    expect(e2.every(e => e.leaveStatus === 'approved' && !e.tentative)).toBe(true);
    e2 = apply(e2, dayStatusOps(leaveGroups(e2).get('lv1'), '2027-01-12', 'pending'));
    const [b] = blocksFromEntries(e2, operators);
    expect(b.status).toBe('approved');
    expect(b.dayStatuses).toEqual({ '2027-01-12': 'pending' });
    expect(dayStatusOps(leaveGroups(e2).get('lv1'), '2027-01-16', 'pending')).toBeNull(); // Saturday: no entry
  });

  it('resizing keeps existing days and adds or removes the rest', () => {
    const g = leaveGroups(entries).get('lv1');
    const e2 = apply(entries, resizeLeaveOps(g, { year: 2027, startWeek: 3, endWeek: 4, status: 'requested' }, isWorkDay));
    expect(e2.map(e => e.date)).toEqual(['2027-01-18', '2027-01-19', '2027-01-20', '2027-01-21', '2027-01-25', '2027-01-26', '2027-01-27', '2027-01-28']);
    expect(blocksFromEntries(e2, operators)[0]).toMatchObject({ startWeek: 3, endWeek: 4 });
  });

  it('note and delete', () => {
    const e2 = apply(entries, noteOps(leaveGroups(entries).get('lv1'), ' Trip '));
    expect(blocksFromEntries(e2, operators)[0].note).toBe('Trip');
    expect(apply(e2, deleteLeaveOps(leaveGroups(e2).get('lv1')))).toEqual([]);
  });

  it('migration: linked blocks become entries, year-less as 2026, unlinked skipped', () => {
    const blocks = [
      { id: 'b1', operatorId: 'op1', startWeek: 30, endWeek: 30, status: 'approved', dayStatuses: { '2026-07-21': 'pending' } },
      { id: 'b2', operatorId: 'op2', startWeek: 31, endWeek: 31, status: 'approved' },
      { id: 'b3', operatorId: 'op1', startWeek: 1, endWeek: 1, status: 'draft', year: 2027 },
    ];
    const { ops, skipped } = migrateBlocks(blocks, operators, { reasonId: 'vac' }, isWorkDay);
    expect(skipped).toEqual(['b2']);
    const e = apply([], ops);
    expect(e.filter(x => x.leaveId === 'lv_b1').map(x => x.date)).toEqual(['2026-07-20', '2026-07-21', '2026-07-22', '2026-07-23']);
    const back = blocksFromEntries(e, operators);
    expect(back.find(b => b.id === 'lv_b1')).toMatchObject({ year: 2026, startWeek: 30, endWeek: 30, status: 'approved', dayStatuses: { '2026-07-21': 'pending' } });
    expect(back.find(b => b.id === 'lv_b3')).toMatchObject({ year: 2027, startWeek: 1, status: 'draft' });
  });

  it('someone with no shifts still gets Mon–Fri, so the block never vanishes', () => {
    const ops = addLeaveOps({ leaveId: 'lv2', personId: 'p9', year: 2027, startWeek: 2, endWeek: 2, status: 'draft' }, isWorkDay);
    expect(ops).toHaveLength(5);
  });

  it('a request across New Year shows in both years, and edits stay in their year', () => {
    const e = apply([], addLeaveOps({ leaveId: 'lvx', personId: 'p1', year: 2026, startWeek: 53, endWeek: 53, status: 'approved' }, isWorkDay))
      .concat(apply([], addLeaveOps({ leaveId: 'lvx', personId: 'p1', year: 2027, startWeek: 1, endWeek: 1, status: 'approved' }, isWorkDay)));
    const blocks = blocksFromEntries(e, operators);
    expect(blocks.map(b => [b.id, b.year, b.startWeek, b.endWeek])).toEqual([['lvx', 2026, 53, 53], ['lvx#2027', 2027, 1, 1]]);
    const groups = leaveGroups(e);
    const jan = blockPart(groups, 'lvx#2027');
    expect(jan.entries.every(x => x.date >= '2027-01-04')).toBe(true);
    const left = apply(e, deleteLeaveOps(jan));
    expect(blocksFromEntries(left, operators).map(b => b.id)).toEqual(['lvx']);
  });

  it('keeps the exact leave dates, so a day without an entry is not shown as leave', () => {
    const [b] = blocksFromEntries(entries, operators);
    expect(b.dates).toEqual(entries.map(e => e.date).sort());
    const less = entries.filter(e => e.date !== '2027-01-12');
    expect(blocksFromEntries(less, operators)[0].dates).not.toContain('2027-01-12');
  });

  it('an edit in Attendance keeps the request and its status in step', () => {
    expect(leaveStatusFor('requested', true)).toBe('requested');
    expect(leaveStatusFor('draft', true)).toBe('draft');
    expect(leaveStatusFor('approved', true)).toBe('requested');
    expect(leaveStatusFor('requested', false)).toBe('approved');
  });

  it('keeps a week status that differs from the request, for weekly coverage', () => {
    const mixed = apply([], addLeaveOps({ leaveId: 'lvw', personId: 'p1', year: 2027, startWeek: 2, endWeek: 3, status: 'requested', reasonId: 'vac' }, isWorkDay))
      .map(e => (e.date < '2027-01-15' ? e : { ...e, leaveStatus: 'requested' }))
      .filter(e => e.date === '2027-01-11' || e.date >= '2027-01-18')
      .map(e => (e.date === '2027-01-11' ? { ...e, leaveStatus: 'approved', tentative: false } : e));
    const [b] = blocksFromEntries(mixed, operators);
    expect(b.status).toBe('requested');
    expect(b.weekStatuses).toEqual({ 2: 'approved' });
    expect(statusInWeek(b, 2)).toBe('approved');
    expect(statusInWeek(b, 3)).toBe('requested');
  });

  it('a drag that ends where it started changes nothing; a move keeps the exact days', () => {
    const tue = entries.filter(e => e.date === '2027-01-12');
    const g = leaveGroups(tue).get('lv1');
    expect(resizeLeaveOps(g, { year: 2027, startWeek: 2, endWeek: 2, status: 'requested' }, isWorkDay)).toEqual([]);
    const moved = apply(tue, resizeLeaveOps(g, { year: 2027, startWeek: 4, endWeek: 4, status: 'requested' }, isWorkDay));
    expect(moved.map(e => e.date)).toEqual(['2027-01-26']);
  });

  it('a resize keeps the days already chosen and fills only the added weeks', () => {
    const tue = entries.filter(e => e.date === '2027-01-12');
    const g = leaveGroups(tue).get('lv1');
    const grown = apply(tue, resizeLeaveOps(g, { year: 2027, startWeek: 2, endWeek: 3, status: 'requested' }, isWorkDay));
    expect(grown.filter(e => e.date < '2027-01-18').map(e => e.date)).toEqual(['2027-01-12']);
    expect(grown.filter(e => e.date >= '2027-01-18')).toHaveLength(4);
  });

  it('a week with no entry left inside a request is not counted as away', () => {
    const add4 = apply([], addLeaveOps({ leaveId: 'lvg', personId: 'p1', year: 2027, startWeek: 2, endWeek: 4, status: 'approved', reasonId: 'vac' }, isWorkDay));
    const gap = add4.filter(e => isoWeekOf(e.date) !== 3);
    const [b] = blocksFromEntries(gap, operators);
    expect(statusInWeek(b, 2)).toBe('approved');
    expect(statusInWeek(b, 3)).toBe('none');
  });

  it('remove one day: only that date goes, the rest of the request stays', () => {
    const e = apply([], addLeaveOps({ leaveId: 'lv5', personId: 'p1', year: 2027, startWeek: 2, endWeek: 2, status: 'approved' }, isWorkDay));
    const before = e.map(x => x.date).sort();
    const ops = removeDayOps(leaveGroups(e).get('lv5'), before[1]);
    expect(ops).toHaveLength(1);
    const after = apply(e, ops);
    expect(after.map(x => x.date).sort()).toEqual(before.filter(d => d !== before[1]));
    expect(after.every(x => x.leaveId === 'lv5' && x.leaveStatus === 'approved')).toBe(true);
    expect(removeDayOps(leaveGroups(after).get('lv5'), before[1])).toBeNull();
  });

  it('migration skips a day removed from a week block', () => {
    const blocks = [{ id: 'b9', operatorId: 'op1', startWeek: 30, endWeek: 30, status: 'approved', dayStatuses: { '2026-07-21': 'off' } }];
    const e = apply([], migrateBlocks(blocks, operators, { reasonId: 'vac' }, isWorkDay).ops);
    expect(e.map(x => x.date)).toEqual(['2026-07-20', '2026-07-22', '2026-07-23']);
  });
});
