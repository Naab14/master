import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  THEMES,
  THEME_IDS,
  DEFAULT_THEME,
  isDarkTheme,
  loadTheme,
  applyTheme,
  ThemeProvider,
  useTheme,
} from './theme';
import ThemeSwitcher from './ThemeSwitcher';

const current = () => document.documentElement.getAttribute('data-theme');

function ensureThemeColorMeta() {
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    meta.setAttribute('content', '#F1F0EC');
    document.head.appendChild(meta);
  }
  return meta;
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  ensureThemeColorMeta().setAttribute('content', '#F1F0EC');
});

describe('theme storage & meta sync', () => {
  it('defaults to Calm when nothing is saved', () => {
    expect(DEFAULT_THEME).toBe('calm');
    expect(THEME_IDS).toEqual(['calm', 'night', 'arcade', 'pop']);
    expect(loadTheme()).toBe('calm');
  });

  it('applies all 4 themes to <html>, persists, and syncs <meta name="theme-color">', () => {
    const meta = ensureThemeColorMeta();
    const expectedMeta = {
      calm: '#F1F0EC',
      night: '#0C0D0F',
      arcade: '#0F171C',
      pop: '#F3ECDD',
    };
    for (const id of THEME_IDS) {
      expect(applyTheme(id)).toBe(id);
      expect(current()).toBe(id);
      expect(loadTheme()).toBe(id);
      expect(meta.getAttribute('content')).toBe(expectedMeta[id]);
    }
  });

  it('falls back to Calm for unknown or old Vacations themes', () => {
    localStorage.setItem('master-theme', 'ocean');
    expect(loadTheme()).toBe('calm');
    expect(applyTheme('dark')).toBe('calm');
    expect(current()).toBe('calm');
  });

  it('clears the old Vacations-only theme setting', () => {
    localStorage.setItem('vacation-planner-theme', 'motherduck');
    applyTheme('pop');
    expect(localStorage.getItem('vacation-planner-theme')).toBeNull();
  });

  it('reports dark vs light accurately via isDarkTheme', () => {
    expect(isDarkTheme('calm')).toBe(false);
    expect(isDarkTheme('night')).toBe(true);
    expect(isDarkTheme('arcade')).toBe(true);
    expect(isDarkTheme('pop')).toBe(false);
  });
});

function ThemeReadout() {
  const { theme, isDark, themes, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-id">{theme}</span>
      <span data-testid="theme-dark">{String(isDark)}</span>
      <span data-testid="theme-count">{themes.length}</span>
      <button type="button" onClick={() => setTheme('pop')}>Pick Pop</button>
    </div>
  );
}

describe('ThemeProvider & useTheme', () => {
  it('synchronizes sibling consumers reactively and flips isDark', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeSwitcher />
        <ThemeReadout />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('theme-id')).toHaveTextContent('calm');
    expect(screen.getByTestId('theme-dark')).toHaveTextContent('false');
    expect(screen.getByTestId('theme-count')).toHaveTextContent(String(THEMES.length));

    await user.click(screen.getByRole('radio', { name: 'Night' }));
    expect(screen.getByTestId('theme-id')).toHaveTextContent('night');
    expect(screen.getByTestId('theme-dark')).toHaveTextContent('true');
    expect(current()).toBe('night');
    expect(ensureThemeColorMeta().getAttribute('content')).toBe('#0C0D0F');

    await user.click(screen.getByRole('button', { name: 'Pick Pop' }));
    expect(screen.getByTestId('theme-id')).toHaveTextContent('pop');
    expect(screen.getByTestId('theme-dark')).toHaveTextContent('false');
    expect(screen.getByRole('radio', { name: 'Pop' })).toHaveAttribute('aria-checked', 'true');
  });
});

describe('ThemeSwitcher', () => {
  it('switches across all 4 themes by click and arrow/Home/End keys in segmented mode', async () => {
    const user = userEvent.setup();
    render(<ThemeSwitcher />);
    await user.click(screen.getByRole('radio', { name: 'Night' }));
    expect(current()).toBe('night');
    await user.keyboard('{ArrowRight}');
    expect(current()).toBe('arcade');
    await user.keyboard('{End}');
    expect(current()).toBe('pop');
    await user.keyboard('{Home}');
    expect(current()).toBe('calm');
    expect(loadTheme()).toBe('calm');
  });

  it('cycles Calm -> Night -> Arcade -> Pop -> Calm in compact mode', async () => {
    const user = userEvent.setup();
    render(<ThemeSwitcher compact />);
    await user.click(screen.getByRole('button', { name: 'Theme: Calm. Switch to Night' }));
    expect(current()).toBe('night');
    await user.click(screen.getByRole('button', { name: 'Theme: Night. Switch to Arcade' }));
    expect(current()).toBe('arcade');
    await user.click(screen.getByRole('button', { name: 'Theme: Arcade. Switch to Pop' }));
    expect(current()).toBe('pop');
    await user.click(screen.getByRole('button', { name: 'Theme: Pop. Switch to Calm' }));
    expect(current()).toBe('calm');
  });

  it('supports sheet radiogroup variant with keyboard navigation', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeSwitcher variant="sheet" />
      </ThemeProvider>,
    );
    const group = screen.getByRole('radiogroup', { name: 'Theme' });
    expect(group).toBeInTheDocument();
    const arcade = screen.getByRole('radio', { name: 'Arcade' });
    await user.click(arcade);
    expect(arcade).toHaveAttribute('aria-checked', 'true');
    expect(current()).toBe('arcade');
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Pop' })).toHaveAttribute('aria-checked', 'true');
    expect(current()).toBe('pop');
  });
});
