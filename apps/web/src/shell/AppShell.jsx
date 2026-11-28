import { useState } from 'react';
import { m as Motion, AnimatePresence, useDragControls, useReducedMotion } from 'motion/react';
import * as Dialog from 'radix-ui/dialog';
import * as Tooltip from 'radix-ui/tooltip';
import {
  PanelLeftClose,
  PanelLeftOpen,
  Ellipsis,
  X,
  Languages,
  LogOut,
  WifiOff,
  RefreshCw,
  Check,
} from 'lucide-react';
import { useBreakpoint } from '../tools/vacation/hooks/useBreakpoint';
import { useI18n, LANGUAGES } from '../i18n';
import { useWorkforce } from '../workforce/store-context';
import ThemeSwitcher from '../theme/ThemeSwitcher';
import {
  splitMobileNav,
  loadSidebarCollapsed,
  saveSidebarCollapsed,
} from './nav';
import './shell.css';

const NAV_SPRING = { type: 'spring', stiffness: 520, damping: 38, mass: 0.8 };

function groupHeading(group, t) {
  if (group === 'plan') return t('Planning');
  if (group === 'tools') return t('Tools');
  if (group === 'admin') return t('Admin');
  return '';
}

function SyncStatus({ compact = false }) {
  const { t, fmt } = useI18n();
  const wf = useWorkforce();
  if (!wf) return null;

  if (wf.offline) {
    const label = t('Offline');
    return (
      <span
        className={`shell-sync shell-sync--offline ${compact ? 'shell-sync--compact' : ''}`}
        title={label}
        aria-label={compact ? label : undefined}
        role="status"
      >
        <WifiOff size={13} strokeWidth={2} aria-hidden="true" />
        {!compact && <span>{label}</span>}
      </span>
    );
  }

  if (wf.saving > 0) {
    const label = t('Saving…');
    return (
      <span
        className={`shell-sync shell-sync--saving ${compact ? 'shell-sync--compact' : ''}`}
        title={label}
        aria-label={compact ? label : undefined}
        role="status"
      >
        <RefreshCw size={13} strokeWidth={2} className="shell-spin" aria-hidden="true" />
        {!compact && <span>{label}</span>}
      </span>
    );
  }

  if (wf.phase === 'ready' && wf.syncedAt) {
    const stamp = t('Synced {when}', { when: fmt.stamp(wf.syncedAt) });
    return (
      <span
        className={`shell-sync shell-sync--saved ${compact ? 'shell-sync--compact' : ''}`}
        title={stamp}
        aria-label={compact ? stamp : undefined}
        role="status"
      >
        <Check size={13} strokeWidth={2.25} aria-hidden="true" />
        {!compact && <span>{t('Saved')}</span>}
      </span>
    );
  }

  return null;
}

function OfflineBanner() {
  const { t, fmt } = useI18n();
  const wf = useWorkforce();
  if (!wf?.offline || wf.phase !== 'ready') return null;
  return (
    <div className="wf-banner no-print" role="status">
      <WifiOff size={16} strokeWidth={2} className="shrink-0" aria-hidden="true" />
      <span>{t('Offline — showing saved information')}</span>
      {wf.syncedAt && (
        <span className="font-normal">· {t('last updated {when}', { when: fmt.stamp(wf.syncedAt) })}</span>
      )}
      <span className="font-normal">· {t('editing is paused')}</span>
      <button
        type="button"
        className="ui-focus ml-auto inline-flex min-h-[32px] items-center gap-1.5 rounded-control px-2 underline"
        onClick={() => wf.reload({ quiet: true })}
      >
        <RefreshCw size={14} strokeWidth={2} aria-hidden="true" />
        {t('Try again')}
      </button>
    </div>
  );
}

function RailTooltip({ enabled, label, children }) {
  if (!enabled) return children;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content side="right" sideOffset={8} className="shell-tooltip">
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export default function AppShell({ section, visible, email, onNavigate, onSignOut, children }) {
  const { isMobile } = useBreakpoint();
  const { t, lang, setLang } = useI18n();
  const prefersReduced = useReducedMotion();
  const [collapsed, setCollapsed] = useState(loadSidebarCollapsed);
  const [moreOpen, setMoreOpen] = useState(false);
  const dragControls = useDragControls();

  // Derive open state instead of calling setState in an effect when resizing.
  const sheetOpen = isMobile && moreOpen;
  const activeLang = LANGUAGES.find(l => l.id === lang) || LANGUAGES[0];
  const { primary, overflow } = splitMobileNav(visible);
  const overflowActive = overflow.some(s => s.id === section);

  const toggleCollapsed = () => {
    setCollapsed(prev => {
      const next = !prev;
      saveSidebarCollapsed(next);
      return next;
    });
  };

  const toggleLang = () => setLang(lang === 'sv' ? 'en' : 'sv');

  const sheetTransition = prefersReduced ? { duration: 0 } : NAV_SPRING;
  const backdropTransition = prefersReduced ? { duration: 0 } : { duration: 0.16 };

  return (
    <div className="shell-root" data-mobile={isMobile ? 'true' : undefined}>
      <a href="#main-content" className="shell-skip ui-focus">
        {t('Skip to content')}
      </a>

      {/* ── Desktop collapsible left sidebar (>=768px) ───────────────────── */}
      {!isMobile && (
        <aside className="shell-sidebar no-print" data-collapsed={collapsed ? 'true' : undefined}>
          <div className="shell-brand">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="shell-brand__mark" aria-hidden="true">M</span>
              {!collapsed && <span className="shell-brand__title">Master</span>}
            </div>
            <button
              type="button"
              onClick={toggleCollapsed}
              className="shell-collapse-btn ui-focus"
              aria-expanded={!collapsed}
              aria-label={collapsed ? t('Expand sidebar') : t('Collapse sidebar')}
              title={collapsed ? t('Expand sidebar') : t('Collapse sidebar')}
            >
              {collapsed
                ? <PanelLeftOpen size={18} strokeWidth={1.75} aria-hidden="true" />
                : <PanelLeftClose size={18} strokeWidth={1.75} aria-hidden="true" />}
            </button>
          </div>

          <Tooltip.Provider delayDuration={250}>
            <nav className="shell-nav-scroll" aria-label={t('Main navigation')}>
              {visible.map((s, i) => {
                const Icon = s.icon;
                const active = section === s.id;
                const label = t(s.label);
                const prevGroup = i > 0 ? visible[i - 1].group : null;
                const showGroupBreak = i > 0 && prevGroup !== s.group;
                const heading = showGroupBreak ? groupHeading(s.group, t) : '';

                return (
                  <div key={s.id}>
                    {showGroupBreak && (
                      collapsed
                        ? <div className="shell-nav-divider" aria-hidden="true" />
                        : heading && <div className="shell-nav-group">{heading}</div>
                    )}
                    <RailTooltip enabled={collapsed} label={label}>
                      <button
                        type="button"
                        onClick={() => onNavigate(s.id)}
                        className="shell-nav-btn ui-focus"
                        aria-current={active ? 'page' : undefined}
                        aria-label={collapsed ? label : undefined}
                        title={collapsed ? label : undefined}
                      >
                        {active && (
                          <Motion.span
                            layoutId="shell-nav-active"
                            className="shell-nav__indicator"
                            transition={NAV_SPRING}
                            aria-hidden="true"
                          />
                        )}
                        <span className="shell-nav-btn__icon" aria-hidden="true">
                          <Icon size={17} strokeWidth={active ? 2 : 1.75} />
                        </span>
                        {!collapsed && <span className="shell-nav-btn__label">{label}</span>}
                      </button>
                    </RailTooltip>
                  </div>
                );
              })}
            </nav>

            <div className="shell-footer">
              <SyncStatus compact={collapsed} />

              {collapsed ? (
                <ThemeSwitcher compact />
              ) : (
                <ThemeSwitcher variant="grid" />
              )}

              <RailTooltip
                enabled={collapsed}
                label={t('Language: {name}. Switch language', { name: activeLang.label })}
              >
                <button
                  type="button"
                  onClick={toggleLang}
                  className={`shell-footer-btn ui-focus ${collapsed ? 'shell-footer-btn--icon' : ''}`}
                  aria-label={t('Language: {name}. Switch language', { name: activeLang.label })}
                  title={t('Switch language')}
                >
                  <Languages size={16} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
                  {!collapsed && (
                    <>
                      <span className="min-w-0 flex-1 truncate">{activeLang.label}</span>
                      <span className="t-mono rounded bg-soft px-1.5 py-0.5 text-[10px] font-semibold text-ink-3">
                        {lang.toUpperCase()}
                      </span>
                    </>
                  )}
                </button>
              </RailTooltip>

              {email && (
                <div className="flex flex-col gap-1.5">
                  {!collapsed && (
                    <span className="truncate px-1 text-[11px] text-ink-3" title={email}>
                      {email}
                    </span>
                  )}
                  <RailTooltip enabled={collapsed} label={t('Sign out')}>
                    <button
                      type="button"
                      onClick={onSignOut}
                      className={`shell-footer-btn ui-focus ${collapsed ? 'shell-footer-btn--icon' : ''}`}
                      aria-label={collapsed ? t('Sign out') : undefined}
                      title={t('Sign out')}
                    >
                      <LogOut size={16} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
                      {!collapsed && <span className="truncate">{t('Sign out')}</span>}
                    </button>
                  </RailTooltip>
                </div>
              )}
            </div>
          </Tooltip.Provider>
        </aside>
      )}

      {/* ── Main content landmark ────────────────────────────────────────── */}
      <main id="main-content" tabIndex={-1} className="shell-main">
        <OfflineBanner />
        {children}
      </main>

      {/* ── Mobile bottom bar + swipeable "More" sheet (<768px) ──────────── */}
      {isMobile && (
        <Dialog.Root open={sheetOpen} onOpenChange={setMoreOpen}>
          <nav className="shell-bottombar no-print" aria-label={t('Main navigation')}>
            {primary.map(s => {
              const Icon = s.icon;
              const active = section === s.id;
              const label = t(s.label);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onNavigate(s.id)}
                  className="shell-btab ui-focus"
                  aria-current={active ? 'page' : undefined}
                >
                  {active && (
                    <Motion.span
                      layoutId="shell-mobile-active"
                      className="shell-btab__indicator"
                      transition={NAV_SPRING}
                      aria-hidden="true"
                    />
                  )}
                  <Icon size={20} strokeWidth={active ? 2 : 1.75} aria-hidden="true" />
                  <span className="shell-btab__label">{label}</span>
                </button>
              );
            })}

            <Dialog.Trigger asChild>
              <button
                type="button"
                className="shell-btab ui-focus"
                data-active-child={overflowActive ? 'true' : undefined}
                aria-label={t('More')}
              >
                {overflowActive && <span className="shell-btab__dot" aria-hidden="true" />}
                <Ellipsis size={20} strokeWidth={1.75} aria-hidden="true" />
                <span className="shell-btab__label">{t('More')}</span>
              </button>
            </Dialog.Trigger>
          </nav>

          <AnimatePresence>
            {sheetOpen && (
              <Dialog.Portal forceMount>
                <Dialog.Overlay asChild>
                  <Motion.div
                    className="shell-sheet-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={backdropTransition}
                  />
                </Dialog.Overlay>
                <Dialog.Content asChild>
                  <Motion.div
                    className="shell-more-sheet"
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={sheetTransition}
                    drag="y"
                    dragControls={dragControls}
                    dragListener={false}
                    dragConstraints={{ top: 0 }}
                    dragElastic={{ top: 0.05, bottom: 0.5 }}
                    onDragEnd={(_e, info) => {
                      if (info.offset.y > 90 || info.velocity.y > 400) setMoreOpen(false);
                    }}
                  >
                    <div
                      className="shell-sheet-header"
                      onPointerDown={e => dragControls.start(e)}
                    >
                      <span className="shell-sheet-grabber" aria-hidden="true" />
                      <div className="shell-sheet-header__row">
                        <div className="flex items-center gap-2">
                          <Dialog.Title className="t-section">{t('More')}</Dialog.Title>
                          <SyncStatus />
                        </div>
                        <Dialog.Close asChild>
                          <button
                            type="button"
                            className="shell-sheet-close ui-focus"
                            aria-label={t('Close')}
                          >
                            <X size={20} strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        </Dialog.Close>
                      </div>
                      <Dialog.Description className="sr-only">
                        {t('Navigation, theme, language and account')}
                      </Dialog.Description>
                    </div>

                    <div className="shell-sheet-body">
                      {overflow.length > 0 && (
                        <div className="grid grid-cols-2 gap-2">
                          {overflow.map(s => {
                            const Icon = s.icon;
                            const active = section === s.id;
                            return (
                              <button
                                key={s.id}
                                type="button"
                                className="shell-more-route ui-focus"
                                aria-current={active ? 'page' : undefined}
                                onClick={() => {
                                  onNavigate(s.id);
                                  setMoreOpen(false);
                                }}
                              >
                                <Icon size={18} strokeWidth={active ? 2 : 1.75} className="shrink-0" aria-hidden="true" />
                                <span className="truncate">{t(s.label)}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <ThemeSwitcher variant="sheet" />

                      <div className="flex flex-col gap-1.5">
                        <span className="t-label">{t('Language')}</span>
                        <div className="grid grid-cols-2 gap-2">
                          {LANGUAGES.map(l => {
                            const active = l.id === lang;
                            return (
                              <button
                                key={l.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setLang(l.id)}
                                className={`ui-focus flex min-h-[44px] items-center justify-center gap-2 rounded-control border px-3 text-sm transition-colors ${
                                  active
                                    ? 'border-line-strong bg-panel font-semibold text-ink shadow-sm'
                                    : 'border-line bg-soft/60 font-medium text-ink-2 hover:bg-hover hover:text-ink'
                                }`}
                              >
                                <Languages size={15} strokeWidth={1.75} aria-hidden="true" />
                                <span>{l.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {email && (
                        <div className="flex flex-col gap-2 border-t border-line pt-3">
                          <span className="t-label">{t('Account')}</span>
                          <span className="truncate text-sm text-ink-2" title={email}>{email}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setMoreOpen(false);
                              onSignOut();
                            }}
                            className="ui-focus flex min-h-[44px] w-full items-center justify-center gap-2 rounded-control border border-line bg-soft px-4 text-sm font-semibold text-ink hover:bg-hover"
                          >
                            <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
                            <span>{t('Sign out')}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </Motion.div>
                </Dialog.Content>
              </Dialog.Portal>
            )}
          </AnimatePresence>
        </Dialog.Root>
      )}
    </div>
  );
}
