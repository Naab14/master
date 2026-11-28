import { useCallback, useEffect, useMemo, useState } from 'react';
import { ThemeContext, THEMES, applyTheme, isDarkTheme, loadTheme } from './theme-context';

/* Reactive app-wide theme provider. Keeps <html data-theme>, localStorage,
 * <meta name="theme-color">, and reactive consumers (e.g. Excalidraw) in sync. */
export default function ThemeProvider({ children, initial }) {
  const [theme, setThemeState] = useState(() => (initial ? applyTheme(initial) : loadTheme()));

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const setTheme = useCallback(id => {
    setThemeState(applyTheme(id));
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, themes: THEMES, isDark: isDarkTheme(theme) }),
    [theme, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
