/* Built-in avatar set: simple shapes drawn in code, so nothing is uploaded or
 * stored but the chosen id (person.avatarSet). A photo (person.avatar) wins
 * over a built-in avatar; with neither, people show their initials. */

const TONES = ['--cat-quality', '--cat-delivery', '--cat-people', '--cat-safety', '--cat-cost', '--leave-approved-bg'];

const SHAPES = [
  ['circle', 'M12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12z'],
  ['triangle', 'M12 5l7 13H5z'],
  ['diamond', 'M12 4l7 8-7 8-7-8z'],
  ['star', 'M12 4l2.4 5 5.6.6-4.2 3.8 1.2 5.6L12 16.2 7 19l1.2-5.6L4 9.6l5.6-.6z'],
  ['heart', 'M12 19s-7-4.4-7-9.3A3.8 3.8 0 0 1 12 7.6a3.8 3.8 0 0 1 7 2.1C19 14.6 12 19 12 19z'],
  ['moon', 'M15 4a8 8 0 1 0 5 14A7 7 0 0 1 15 4z'],
  ['bolt', 'M13 3L6 13h5l-1 8 7-10h-5z'],
  ['leaf', 'M19 5C9 5 5 10 5 15c0 2 1 4 1 4s2-6 8-8c-5 3-6 6-6 8 7 0 11-5 11-14z'],
  ['drop', 'M12 4s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z'],
  ['hexagon', 'M12 4l7 4v8l-7 4-7-4V8z'],
  ['mountain', 'M3 18l6-9 3 4 3-3 6 8z'],
  ['cloud', 'M7 18a4 4 0 0 1-.5-8A5 5 0 0 1 16 8.5 4.5 4.5 0 0 1 17 18z'],
  ['square', 'M7 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z'],
  ['plus', 'M10 5h4v5h5v4h-5v5h-4v-5H5v-4h5z'],
  ['spark', 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z'],
  ['sun', 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM11 2h2v4h-2zM11 18h2v4h-2zM2 11h4v2H2zM18 11h4v2h-4z'],
];

export const AVATARS = SHAPES.map(([id, path], i) => ({ id, path, bg: `var(${TONES[i % TONES.length]})` }));

export const avatarById = id => AVATARS.find(a => a.id === id) || null;

/** A different built-in avatar from the current one; `rand` is injectable for tests. */
export function randomAvatar(currentId, rand = Math.random) {
  const pool = AVATARS.filter(a => a.id !== currentId);
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))].id;
}
