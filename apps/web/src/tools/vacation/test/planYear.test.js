import { describe, expect, it } from 'vitest';
import { LEGACY_PLAN_YEAR, blockYear, blocksInYear, isoWeekYear } from '../planYear';

describe('plan year of Vacations blocks', () => {
  it('reads a block without a year as 2026, whatever today is', () => {
    expect(LEGACY_PLAN_YEAR).toBe(2026);
    expect(blockYear({ startWeek: 30, endWeek: 31 })).toBe(2026);
    expect(blockYear({ startWeek: 30, endWeek: 31, year: 2027 })).toBe(2027);
  });
  it('keeps only the blocks of the year shown', () => {
    const blocks = [{ id: 'a' }, { id: 'b', year: 2027 }, { id: 'c', year: 2026 }];
    expect(blocksInYear(blocks, 2026).map(b => b.id)).toEqual(['a', 'c']);
    expect(blocksInYear(blocks, 2027).map(b => b.id)).toEqual(['b']);
  });
  it('uses the ISO week-numbering year', () => {
    expect(isoWeekYear(new Date(2026, 11, 31))).toBe(2026); // week 53 of 2026
    expect(isoWeekYear(new Date(2027, 0, 3))).toBe(2026);
    expect(isoWeekYear(new Date(2027, 0, 4))).toBe(2027);
    expect(isoWeekYear(new Date(2025, 11, 29))).toBe(2026);
  });
});
