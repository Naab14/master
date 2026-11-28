import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MotionConfig, LazyMotion, domMax } from 'motion/react';
import { ThemeProvider } from '../theme/theme';
import { I18nProvider } from '../i18n';
import AppShell from './AppShell';
import AccessGate from './AccessGate';
import { SignIn, NoAccess, Locked } from './SignIn';
import {
  SECTIONS,
  SIDEBAR_PREF_KEY,
  filterVisibleSections,
  splitMobileNav,
} from './nav';

const originalWidth = window.innerWidth;

function setWindowWidth(w) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: w });
}

function Providers({ children }) {
  return (
    <MotionConfig reducedMotion="always">
      <LazyMotion features={domMax} strict>
        <ThemeProvider>
          <I18nProvider>
            {children}
          </I18nProvider>
        </ThemeProvider>
      </LazyMotion>
    </MotionConfig>
  );
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('master-lang', 'en');
  document.documentElement.removeAttribute('data-theme');
  setWindowWidth(1440);
});

afterEach(() => {
  setWindowWidth(originalWidth);
  vi.restoreAllMocks();
});

describe('nav helpers (filterVisibleSections & splitMobileNav)', () => {
  it('filters sections cleanly by role and permissions', () => {
    const adminVisible = filterVisibleSections({
      role: 'admin',
      permissions: ['workforce.view', 'attendance.view', 'shifthq.view', 'vacations.view', 'boards.view', 'sketches.use'],
    });
    expect(adminVisible).toHaveLength(SECTIONS.length);

    const guestVisible = filterVisibleSections({ role: 'guest', permissions: ['sketches.use'] });
    expect(guestVisible.map(s => s.id)).toEqual(['sketch']);

    const operatorVisible = filterVisibleSections({ role: 'operator', permissions: ['self.view'] });
    expect(operatorVisible.map(s => s.id)).toEqual(['dashboard', 'schedule']);

    const viewerVisible = filterVisibleSections({
      role: 'viewer',
      permissions: ['workforce.view', 'shifthq.view', 'vacations.view', 'boards.view'],
    });
    expect(viewerVisible.map(s => s.id)).toEqual([
      'dashboard', 'schedule', 'people', 'training', 'shifts', 'vacation', 'boards', 'setup',
    ]);
  });

  it('splits mobile nav into up to 4 primary tabs + overflow', () => {
    const admin = splitMobileNav(SECTIONS);
    expect(admin.primary.map(s => s.id)).toEqual(['dashboard', 'schedule', 'attendance', 'shifts']);
    expect(admin.overflow.map(s => s.id)).toEqual(['people', 'training', 'vacation', 'boards', 'sketch', 'setup', 'admin']);

    const viewer = splitMobileNav(filterVisibleSections({
      role: 'viewer',
      permissions: ['workforce.view', 'shifthq.view', 'vacations.view', 'boards.view'],
    }));
    expect(viewer.primary.map(s => s.id)).toEqual(['dashboard', 'schedule', 'shifts', 'people']);
    expect(viewer.overflow.map(s => s.id)).toEqual(['training', 'vacation', 'boards', 'setup']);

    const operator = splitMobileNav(filterVisibleSections({ role: 'operator', permissions: ['self.view'] }));
    expect(operator.primary.map(s => s.id)).toEqual(['dashboard', 'schedule']);
    expect(operator.overflow).toEqual([]);

    const guest = splitMobileNav(filterVisibleSections({ role: 'guest', permissions: ['sketches.use'] }));
    expect(guest.primary.map(s => s.id)).toEqual(['sketch']);
    expect(guest.overflow).toEqual([]);
  });
});

describe('AppShell desktop sidebar & skip link', () => {
  it('renders skip-to-content link targeting #main-content', () => {
    render(
      <Providers>
        <AppShell section="dashboard" visible={SECTIONS} email="lead@example.com" onNavigate={() => {}} onSignOut={() => {}}>
          <div>Content</div>
        </AppShell>
      </Providers>,
    );
    const skip = screen.getByRole('link', { name: 'Skip to content' });
    expect(skip).toHaveAttribute('href', '#main-content');
    expect(document.getElementById('main-content')).toBeInTheDocument();
  });

  it('collapses and expands sidebar, persists to localStorage, and preserves accessible names', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <Providers>
        <AppShell section="dashboard" visible={SECTIONS} email="lead@example.com" onNavigate={() => {}} onSignOut={() => {}}>
          <div>Content</div>
        </AppShell>
      </Providers>,
    );

    const collapseBtn = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(collapseBtn).toHaveAttribute('aria-expanded', 'true');
    await user.click(collapseBtn);

    const aside = document.querySelector('.shell-sidebar');
    expect(aside).toHaveAttribute('data-collapsed', 'true');
    expect(JSON.parse(localStorage.getItem(SIDEBAR_PREF_KEY))).toEqual({ collapsed: true });
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Schedule' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();

    // Persists across remount
    unmount();
    render(
      <Providers>
        <AppShell section="dashboard" visible={SECTIONS} email="lead@example.com" onNavigate={() => {}} onSignOut={() => {}}>
          <div>Content</div>
        </AppShell>
      </Providers>,
    );
    expect(document.querySelector('.shell-sidebar')).toHaveAttribute('data-collapsed', 'true');
  });
});

describe('AppShell mobile bottom bar & More sheet (<768px)', () => {
  it.each([390, 700])('renders 4-tab bar + More sheet at %dpx, closes on Escape, and restores focus', async width => {
    setWindowWidth(width);
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const onSignOut = vi.fn();

    render(
      <Providers>
        <AppShell section="dashboard" visible={SECTIONS} email="lead@example.com" onNavigate={onNavigate} onSignOut={onSignOut}>
          <div>Mobile content</div>
        </AppShell>
      </Providers>,
    );

    expect(document.querySelector('.shell-sidebar')).toBeNull();
    expect(screen.getByRole('button', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Schedule' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Attendance' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Shift HQ' })).toBeInTheDocument();

    const moreBtn = screen.getByRole('button', { name: 'More' });
    await user.click(moreBtn);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'People' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Vacations' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Night' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Pop' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Svenska' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();

    // Pressing Escape closes sheet and restores focus to More button
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(moreBtn).toHaveFocus());
  });
});

describe('AccessGate & Auth screens', () => {
  it('renders AccessGate as an accessible modal dialog with EN/SV switching', async () => {
    const user = userEvent.setup();
    render(
      <Providers>
        <AccessGate />
      </Providers>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('Enter access code')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Switch language/i }));
    expect(screen.getByText('Ange åtkomstkod')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lås upp' })).toBeInTheDocument();
  });

  it('provides accessible EN/SV language switcher on SignIn, NoAccess, and Locked', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Providers><SignIn /></Providers>);
    expect(screen.getByText('Shift planning for the team')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Switch language/i }));
    expect(screen.getByText('Skiftplanering för laget')).toBeInTheDocument();

    rerender(<Providers><NoAccess /></Providers>);
    expect(screen.getByText('Ingen åtkomst ännu')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Byt språk/i }));
    expect(screen.getByText('No access yet')).toBeInTheDocument();

    rerender(<Providers><Locked /></Providers>);
    expect(screen.getByText('Sign-in is not set up yet')).toBeInTheDocument();
  });
});

describe('Guest route guard in App.jsx', () => {
  it('renders ONLY SketchView when role is guest even if URL hash targets #/schedule or #/admin', async () => {
    vi.resetModules();
    window.location.hash = '#/schedule';

    vi.doMock('../auth', () => ({
      loadAuth: vi.fn().mockResolvedValue(undefined),
      googleLoginEnabled: () => false,
      siteLocked: () => false,
      getSession: vi.fn().mockResolvedValue(null),
      onSessionChange: () => () => {},
      signOut: vi.fn().mockResolvedValue(undefined),
      googleProviderReady: () => false,
      signInWithGoogle: vi.fn().mockResolvedValue({}),
    }));
    vi.doMock('../workforce/store', () => ({
      WorkforceProvider: ({ children }) => children,
    }));
    vi.doMock('../workforce/store-context', () => ({
      useWorkforce: () => ({
        phase: 'ready',
        me: { role: 'guest', permissions: ['sketches.use'] },
        offline: false,
        saving: 0,
        syncedAt: Date.now(),
        reload: () => {},
      }),
    }));
    vi.doMock('../workforce/SketchView.jsx', () => ({
      default: () => <div data-testid="guest-sketch-view">Guest Sketches</div>,
    }));
    vi.doMock('../workforce/ScheduleView.jsx', () => ({
      default: () => <div data-testid="forbidden-schedule-view">Schedule</div>,
    }));
    vi.doMock('../workforce/AdminView.jsx', () => ({
      default: () => <div data-testid="forbidden-admin-view">Admin</div>,
    }));

    const { default: App } = await import('../App.jsx');
    render(
      <MotionConfig reducedMotion="always">
        <LazyMotion features={domMax} strict>
          <ThemeProvider>
            <App />
          </ThemeProvider>
        </LazyMotion>
      </MotionConfig>,
    );

    expect(await screen.findByTestId('guest-sketch-view')).toBeInTheDocument();
    expect(screen.queryByTestId('forbidden-schedule-view')).toBeNull();
    expect(screen.queryByTestId('forbidden-admin-view')).toBeNull();

    window.location.hash = '#/admin';
    window.dispatchEvent(new HashChangeEvent('hashchange'));

    expect(await screen.findByTestId('guest-sketch-view')).toBeInTheDocument();
    expect(screen.queryByTestId('forbidden-admin-view')).toBeNull();
  });
});
