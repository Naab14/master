import { describe, it, expect } from 'vitest';
import { buildSample, SAMPLE_ANCHOR } from './sample';
import { list } from './model';
import { buildIndex, resolveShift } from './schedule';
import { matchPeople } from './coverage';
import { findPeople, shiftsMatching, qualificationsMatching } from './find';

const wf = buildSample();
const idx = buildIndex(wf);
const people = list(wf.people);
// One day, as the Schedule does: the shift each person works on it.
const shiftsOf = new Map(people.map(p => [p.id, new Set([resolveShift(wf, idx, p.id, SAMPLE_ANCHOR).shiftTypeId].filter(Boolean))]));
const find = opts => findPeople(wf, people, { date: SAMPLE_ANCHOR, shiftsOf, ...opts }).map(p => p.id).sort();

describe('find', () => {
  it('names shifts by name or exact code', () => {
    expect(shiftsMatching(wf, 'night')).toEqual(['night']);
    expect(shiftsMatching(wf, 'n')).toEqual(['night']);
    expect(shiftsMatching(wf, 'EVE')).toEqual(['eve']);
    expect(shiftsMatching(wf, '')).toEqual([]);
  });

  it('names competencies and certificates, ignoring case and accents', () => {
    expect(qualificationsMatching(wf, 'serial').skills).toEqual(['seri']);
    expect(qualificationsMatching(wf, 'FORKLÍFT').certs).toEqual(['truck']);
  });

  it('with no filters, keeps everyone', () => {
    expect(find({})).toEqual(people.map(p => p.id).sort());
  });

  it('shift filter keeps only people on that shift that day', () => {
    const night = find({ shiftIds: ['night'] });
    expect(night.length).toBeGreaterThan(0);
    expect(night.length).toBeLessThan(people.length);
    for (const id of night) expect(shiftsOf.get(id).has('night')).toBe(true);
  });

  it('searching a competency lists the people qualified for it', () => {
    const qualified = matchPeople(wf, { skills: [{ skillId: 'seri' }], date: SAMPLE_ANCHOR });
    expect(find({ q: 'serial' })).toEqual([...qualified].sort());
  });

  it('searching a shift name lists the people who work it', () => {
    expect(find({ q: 'night' })).toEqual(find({ shiftIds: ['night'] }));
  });

  it('searches names', () => {
    const p = people[0];
    expect(find({ q: p.name.slice(0, 4) })).toContain(p.id);
  });

  it('shift filter and search combine', () => {
    const both = find({ shiftIds: ['day'], q: 'serial' });
    for (const id of both) {
      expect(shiftsOf.get(id).has('day')).toBe(true);
      expect(find({ q: 'serial' })).toContain(id);
    }
  });
});
