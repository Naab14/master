import { describe, expect, it } from 'vitest';
import { AVATARS, avatarById, randomAvatar } from './avatars';

describe('built-in avatars', () => {
  it('has unique ids and a colour token for each', () => {
    expect(new Set(AVATARS.map(a => a.id)).size).toBe(AVATARS.length);
    for (const a of AVATARS) expect(a.bg).toMatch(/^var\(--/);
  });
  it('looks avatars up by id, null for unknown', () => {
    expect(avatarById('leaf').id).toBe('leaf');
    expect(avatarById('nope')).toBeNull();
  });
  it('random never repeats the current avatar', () => {
    for (const r of [0, 0.5, 0.9999]) expect(randomAvatar('circle', () => r)).not.toBe('circle');
    expect(AVATARS.map(a => a.id)).toContain(randomAvatar(null, () => 0.3));
  });
});
