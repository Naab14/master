import { describe, it, expect } from 'vitest';
import { pickablePeople } from './find';

const wf = { people: {
  a: { id: 'a', name: 'Åsa Berg', nickname: 'Ace' },
  b: { id: 'b', name: 'Bo Lind' },
  c: { id: 'c', name: 'Cia Holm', endDate: '2026-01-31' },
  m: { id: 'm', name: 'Maj Manager' },
} };
const teams = { a: 'red', b: 'blue', c: 'red', m: null };
const pick = (me, q) => pickablePeople(wf, { me, teamOf: id => teams[id], date: '2026-12-20', q }).map(p => p.id);

describe('pickablePeople', () => {
  it('lists current people, sorted, and leaves out people past their last day', () => {
    expect(pick({ role: 'manager', teams: null })).toEqual(['a', 'b', 'm']);
  });
  it('limits a team lead to their own teams, plus their own profile', () => {
    expect(pick({ role: 'teamlead', teams: ['red'], personId: 'm' })).toEqual(['a', 'm']);
  });
  it('searches name and nickname, ignoring case and accents', () => {
    expect(pick({ role: 'manager' }, 'asa')).toEqual(['a']);
    expect(pick({ role: 'manager' }, 'ACE')).toEqual(['a']);
    expect(pick({ role: 'manager' }, 'manager')).toEqual(['m']);
  });
});
