/* App-wide theme registry, storage, DOM/meta sync, and reactive context.
 * Pure JS module (no JSX/components) so Vite React Fast Refresh stays clean. */
import { createContext, useCallback, useContext, useState } from 'react';

export const THEMES = [
  { id: 'calm',   label: 'Calm',   dark: false, metaColor: '#F1F0EC', swatchGround: '#F8F8F6', swatchPrimary: '#1C1B18' },
  { id: 'night',  label: 'Night',  dark: true,  metaColor: '#0C0D0F', swatchGround: '#111214', swatchPrimary: '#EDEBE6' },
  { id: 'arcade', label: 'Arcade', dark: true,  metaColor: '#0F171C', swatchGround: '#141E24', swatchPrimary: '#E8C26A' },
  { id: 'pop',    label: 'Pop',    dark: false, metaColor: '#F3ECDD', swatchGround: '#FBF7EE', swatchPrimary: '#1E56C8' },
];

export const THEME_IDS = THEMES.map(th => th.id);
export const DEFAULT_THEME = 'calm';

const KEY = 'master-theme';
const OLD_VACATION_KEY = 'vacation-planner-theme';

export function isDarkTheme(id) {
  return Boolean(THEMES.find(th => th.id === id)?.dark);
}

export function loadTheme() {
  try {
    const saved = localStorage.getItem(KEY);
    return THEMES.some(th => th.id === saved) ? saved : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function applyTheme(id) {
  const entry = THEMES.find(th => th.id === id) || THEMES[0];
  const theme = entry.id;
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const computed = typeof getComputedStyle === 'function'
      ? getComputedStyle(document.documentElement).getPropertyValue('--surface-sidebar').trim()
      : '';
    meta.setAttribute('content', computed || entry.metaColor);
  }
  try {
    localStorage.setItem(KEY, theme);
    localStorage.removeItem(OLD_VACATION_KEY); // retired Vacations-only theme key
  } catch { /* private mode: still applies for this visit */ }
  return theme;
}

export const ThemeContext = createContext(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  const [local, setLocal] = useState(loadTheme);
  const setLocalTheme = useCallback(id => setLocal(applyTheme(id)), []);
  if (ctx) return ctx;
  return { theme: local, setTheme: setLocalTheme, themes: THEMES, isDark: isDarkTheme(local) };
}
