import { lazy, Suspense, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { AUTH_PROBLEM_EVENT, waitForPendingRequests } from './access';
import { loadAuth, googleLoginEnabled, siteLocked, getSession, onSessionChange, signOut } from './auth';
import AppShell from './shell/AppShell';
import AccessGate from './shell/AccessGate';
import { SignIn, NoAccess, Locked } from './shell/SignIn';
import { filterVisibleSections, navigate, sectionFromHash } from './shell/nav';
import { ToastProvider, useToast } from './ui';
import { I18nProvider, useI18n } from './i18n';
import { WorkforceProvider } from './workforce/store';
import { useWorkforce } from './workforce/store-context';
import './workforce/workforce.css';

const Dashboard = lazy(() => import('./dashboard/Dashboard.jsx'));
const VacationTool = lazy(() => import('./tools/vacation/App.jsx'));
const ManageClipTool = lazy(() => import('./tools/manageclip/ManageClipTool.jsx'));
const BoardsTool = lazy(() => import('./tools/boards/BoardsTool.jsx'));
const UiPreview = lazy(() => import('./ui/UiPreview.jsx'));
const ScheduleView = lazy(() => import('./workforce/ScheduleView.jsx'));
const PeopleView = lazy(() => import('./workforce/PeopleView.jsx'));
const AttendanceView = lazy(() => import('./workforce/AttendanceView.jsx'));
const TrainingView = lazy(() => import('./workforce/TrainingView.jsx'));
const SetupView = lazy(() => import('./workforce/SetupView.jsx'));
const AdminView = lazy(() => import('./workforce/AdminView.jsx'));
const SketchView = lazy(() => import('./workforce/SketchView.jsx'));

/* Sign-in state: 'loading' until /api/config answers, then 'signedOut',
 * 'denied' (signed in, not on the allowed list), 'ready' or 'signingOut'. Without Google
 * login the app is 'ready' straight away, and a 401 means the access code. */
export default function App() {
  return <I18nProvider><AppInner /></I18nProvider>;
}

function AppInner() {
  const [auth, setAuth] = useState({ phase: 'loading' });
  const [needCode, setNeedCode] = useState(false);

  useEffect(() => {
    let unsubscribe = () => {};
    loadAuth().then(async () => {
      if (siteLocked()) return setAuth({ phase: 'locked' });
      if (!googleLoginEnabled()) return setAuth({ phase: 'ready' });
      const session = await getSession();
      setAuth(session ? { phase: 'ready', email: session.user?.email } : { phase: 'signedOut' });
      unsubscribe = onSessionChange(s =>
        setAuth(prev => (s
          ? (prev.phase === 'denied' ? prev : { phase: 'ready', email: s.user?.email })
          : { phase: 'signedOut' })));
    });
    return () => unsubscribe();
  }, []);

  // The API turned a request down: sign in again, explain, or ask for the code.
  useEffect(() => {
    const onProblem = e => {
      const { status, error } = e.detail || {};
      if (!googleLoginEnabled()) { if (status === 401) setNeedCode(true); return; }
      setAuth(status === 403 ? { phase: 'denied', message: error } : { phase: 'signedOut' });
    };
    window.addEventListener(AUTH_PROBLEM_EVENT, onProblem);
    return () => window.removeEventListener(AUTH_PROBLEM_EVENT, onProblem);
  }, []);

  // Sign out in an order that loses nothing and leaves nothing behind: close
  // the workspace first (its tools flush pending saves while the session is
  // still valid), let those requests finish, then clear the browser's cached
  // data and the session.
  const handleSignOut = async () => {
    flushSync(() => setAuth({ phase: 'signingOut' }));
    await new Promise(r => setTimeout(r, 0));
    await waitForPendingRequests();
    await signOut();
    setAuth({ phase: 'signedOut' });
  };

  if (auth.phase === 'loading' || auth.phase === 'signingOut') {
    return <div className="h-[100dvh]" style={{ background: 'var(--surface-ground)' }} aria-busy="true" />;
  }
  if (auth.phase === 'locked') return <Locked />;
  if (auth.phase === 'signedOut') return <SignIn />;
  if (auth.phase === 'denied') return <NoAccess message={auth.message} />;
  return (
    <ToastProvider>
      <PlanningData>
        <Workspace
          email={auth.email}
          onSignOut={handleSignOut}
          needCode={needCode}
        />
      </PlanningData>
    </ToastProvider>
  );
}

/* Loads the planning data and turns what happens to it into short messages. */
function PlanningData({ children }) {
  const toast = useToast();
  const { t } = useI18n();
  const notify = (kind, detail, api) => {
    if (kind === 'done') toast(detail, api?.undo ? { action: { label: t('Undo'), onClick: api.undo } } : undefined);
    else if (kind === 'undone') toast(t('Undone: {what}', { what: detail || t('last change') }));
    else if (kind === 'redone') toast(t('Redone: {what}', { what: detail || t('last change') }));
    else if (kind === 'conflict') toast(t('Someone else changed this just now. Their version is shown; nothing was overwritten.'));
    else if (kind === 'undoConflict') toast(t('Can’t undo: someone else has changed this since. Nothing was overwritten.'));
    else if (kind === 'forbidden') toast(t('You don’t have permission to do that.'));
    else if (kind === 'offline') toast(t('Offline. Editing is paused until the connection is back.'));
    else if (kind === 'error') toast(t('That could not be saved: {why}', { why: detail }));
  };
  return <WorkforceProvider notify={notify}>{children}</WorkforceProvider>;
}

function Workspace({ email, onSignOut, needCode }) {
  const [section, setSection] = useState(sectionFromHash);
  const { t } = useI18n();
  const wf = useWorkforce();
  const me = wf?.me;
  const visible = filterVisibleSections(me);
  const isGuest = me?.role === 'guest';
  const activeSection = isGuest ? 'sketch' : section;

  useEffect(() => {
    const onHash = () => setSection(sectionFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return (
    <>
      <AppShell
        section={activeSection}
        visible={visible}
        email={email}
        onNavigate={navigate}
        onSignOut={onSignOut}
      >
        <div key={activeSection} className="wf-view min-h-0 flex-1 overflow-hidden">
          <Suspense
            fallback={(
              <div className="flex h-full items-center justify-center text-sm text-ink-3">
                {t('Loading…')}
              </div>
            )}
          >
            {isGuest ? <SketchView /> : (
              <>
                {activeSection === 'dashboard' && <Dashboard onNavigate={navigate} />}
                {activeSection === 'schedule' && <ScheduleView />}
                {activeSection === 'people' && <PeopleView />}
                {activeSection === 'attendance' && <AttendanceView />}
                {activeSection === 'training' && <TrainingView />}
                {activeSection === 'shifts' && <ManageClipTool />}
                {activeSection === 'vacation' && <VacationTool />}
                {activeSection === 'boards' && <BoardsTool />}
                {activeSection === 'sketch' && <SketchView />}
                {activeSection === 'setup' && <SetupView />}
                {activeSection === 'admin' && <AdminView />}
                {activeSection === 'ui' && <UiPreview />}
              </>
            )}
          </Suspense>
        </div>
      </AppShell>
      {needCode && <AccessGate />}
    </>
  );
}
