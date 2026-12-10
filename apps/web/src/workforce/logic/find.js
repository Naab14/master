/* Schedule filters: by shift first, then one search box over names, shifts,
 * competencies and certificates. Pure, so it can be tested without React. */
import { list } from './model';
import { matchPeople } from './coverage';

const norm = s => String(s || '').toLocaleLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

const startsWord = (text, n) => norm(text).split(/[\s/-]+/).some(w => w.startsWith(n));

/** Shift types the search text names: a word of the name starting with it ("nig"), or the exact code ("N"). */
export function shiftsMatching(wf, q) {
  const n = norm(q);
  if (!n) return [];
  return list(wf.shiftTypes).filter(st => startsWord(st.name, n) || norm(st.code) === n).map(st => st.id);
}

/** Competencies and certificates whose name contains the search text. */
export function qualificationsMatching(wf, q) {
  const n = norm(q);
  if (!n) return { skills: [], certs: [] };
  return {
    skills: list(wf.skills).filter(s => norm(s.name).includes(n)).map(s => s.id),
    certs: list(wf.certs).filter(c => norm(c.name).includes(n)).map(c => c.id),
  };
}

/**
 * Keep the people who work one of `shiftIds` (empty = any), and who match
 * the search text by name, nickname, a shift they work, or a
 * competency/certificate they hold on `date`.
 * @param shiftsOf personId -> Set of shift type ids worked on the day looked at
 */
export function findPeople(wf, people, { shiftIds = [], q = '', date, shiftsOf }) {
  const wanted = new Set(shiftIds);
  const n = norm(q);
  let byQual = null;
  let byShift = [];
  if (n) {
    const { skills, certs } = qualificationsMatching(wf, n);
    byQual = new Set();
    for (const skillId of skills) matchPeople(wf, { skills: [{ skillId }], date }).forEach(id => byQual.add(id));
    for (const certId of certs) matchPeople(wf, { certs: [certId], date }).forEach(id => byQual.add(id));
    byShift = shiftsMatching(wf, n);
  }
  return people.filter(p => {
    const worked = shiftsOf.get(p.id) || new Set();
    if (wanted.size && ![...wanted].some(id => worked.has(id))) return false;
    if (!n) return true;
    return norm(p.name).includes(n) || norm(p.nickname).includes(n)
      || byQual.has(p.id) || byShift.some(id => worked.has(id));
  });
}
