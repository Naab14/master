/* App-wide theme: Calm (default), Night, Arcade, or Pop. Saved per browser
 * and applied as <html data-theme>, which switches every token in
 * src/theme/tokens.css. */

export { default as ThemeProvider } from './ThemeProvider.jsx';
export {
  THEMES,
  THEME_IDS,
  DEFAULT_THEME,
  isDarkTheme,
  loadTheme,
  applyTheme,
  useTheme,
} from './theme-context.js';
