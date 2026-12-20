import { describe, it, expect } from 'vitest';
import { teamLabels } from '../teamLabels';

const t = (s, v) => s.replace('{n}', v?.n).replace('{group}', v?.group).replace('{teams}', v?.teams);
const ops = [
  { id: 'a', personId: 'p1', shift: 'S1', active: true },
  { id: 'b', personId: 'p2', shift: 'S1', active: true },
  { id: 'c', personId: 'p3', shift: 'S1', active: true },
  { id: 'd', shift: 'S2', active: true },              // not linked
  { id: 'e', personId: 'p9', shift: 'S2', active: true }, // linked, no team today
];
const team = { p1: 'Red', p2: 'Blue', p3: 'Red' };

describe('teamLabels', () => {
  it('names each group after its planning teams, never S1/S2', () => {
    const { group } = teamLabels(ops, id => team[id], t);
    expect(group).toEqual({ S1: 'Group 1 · Blue + Red', S2: 'Group 2' });
  });
  it('gives each linked operator their team, null otherwise', () => {
    const { teamOf } = teamLabels(ops, id => team[id], t);
    expect(teamOf.get('a')).toBe('Red');
    expect(teamOf.get('d')).toBeNull();
    expect(teamOf.get('e')).toBeNull();
  });
  it('keeps the heading short when a group spans more than two teams', () => {
    const many = ['A', 'B', 'C'].map((n, i) => ({ id: n, personId: n, shift: 'S1', active: true }));
    const { group, short } = teamLabels(many, id => `Team ${id}`, t);
    expect(group.S1).toBe('Group 1 · 3 teams');
    expect(short).toEqual({ S1: 'Group 1', S2: 'Group 2' });
  });
  it('keeps the two groups distinct when one team has people in both', () => {
    const both = [{ id: 'a', personId: 'p1', shift: 'S1', active: true }, { id: 'b', personId: 'p3', shift: 'S2', active: true }];
    const { group } = teamLabels(both, id => team[id], t);
    expect(group).toEqual({ S1: 'Group 1 · Red', S2: 'Group 2 · Red' });
  });
  it('ignores inactive operators when naming a group', () => {
    const { group } = teamLabels([{ id: 'x', personId: 'p1', shift: 'S1', active: false }], id => team[id], t);
    expect(group.S1).toBe('Group 1');
  });
});
