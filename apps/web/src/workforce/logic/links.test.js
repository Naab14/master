import { describe, expect, it } from 'vitest';
import { dayLink, parseDayLink } from './links';

describe('day links', () => {
  it('round-trips day, shift and line', () => {
    const h = dayLink('2026-12-16', 'st_day', 'req 1');
    expect(h).toBe('#/schedule/day/2026-12-16/st_day/req%201');
    expect(parseDayLink(h)).toEqual({ date: '2026-12-16', shiftId: 'st_day', reqId: 'req 1' });
  });
  it('works with only a day', () => {
    expect(parseDayLink(dayLink('2026-12-16'))).toEqual({ date: '2026-12-16', shiftId: null, reqId: null });
  });
  it('ignores other hashes', () => {
    expect(parseDayLink('#/schedule')).toBeNull();
    expect(parseDayLink('#/schedule/day/16-12-2026')).toBeNull();
    expect(parseDayLink('')).toBeNull();
  });
});
