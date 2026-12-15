import { describe, expect, it } from 'vitest';
import { textOn } from './util';

describe('textOn', () => {
  it('dark text on light colours, white on dark', () => {
    expect(textOn('#fdab3d')).toBe('#1c1b19');
    expect(textOn('#c4c4c4')).toBe('#1c1b19');
    expect(textOn('#00c875')).toBe('#1c1b19');
    expect(textOn('#0073ea')).toBe('#ffffff');
    expect(textOn('#2c2b28')).toBe('#ffffff');
  });
  it('falls back to white for anything that is not a hex colour', () => {
    expect(textOn('var(--ink-3)')).toBe('#ffffff');
  });
});
