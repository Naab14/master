import { useState } from 'react';
import { Languages, Lock, ShieldAlert, TriangleAlert } from 'lucide-react';
import { signInWithGoogle, signOut, googleProviderReady } from '../auth';
import { useI18n, LANGUAGES } from '../i18n';

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z" />
    </svg>
  );
}

function AuthShell({ badge, children }) {
  const { t, lang, setLang } = useI18n();
  const activeLang = LANGUAGES.find(l => l.id === lang) || LANGUAGES[0];
  const nextLangLabel = lang === 'sv' ? 'English' : 'Svenska';

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-ground p-4 font-ui text-ink">
      <div className="flex w-full max-w-sm flex-col items-center gap-5 rounded-panel border border-line bg-panel p-8 text-center shadow-panel">
        {badge || (
          <span
            className="inline-flex h-12 w-12 items-center justify-center rounded-control bg-primary font-display text-xl font-extrabold text-primary-on"
            aria-hidden="true"
          >
            M
          </span>
        )}

        {children}

        <button
          type="button"
          onClick={() => setLang(lang === 'sv' ? 'en' : 'sv')}
          className="ui-focus inline-flex min-h-[44px] items-center justify-center gap-2 rounded-control px-3 text-xs font-semibold text-ink-2 transition-colors hover:bg-hover hover:text-ink"
          aria-label={t('Language: {name}. Switch language', { name: activeLang.label })}
          title={t('Switch language')}
        >
          <Languages size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>{nextLangLabel}</span>
        </button>
      </div>
    </div>
  );
}

/* Signed out: one button, Sign in with Google. */
export function SignIn() {
  const { t } = useI18n();
  const notReady = googleProviderReady() === false;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const start = async () => {
    setBusy(true);
    setError('');
    const { error: e } = await signInWithGoogle();
    if (e) { setError(e.message); setBusy(false); }
    // On success the browser leaves for Google.
  };

  return (
    <AuthShell>
      <div className="flex flex-col gap-1">
        <h1
          className="font-display text-2xl text-ink"
          style={{ fontWeight: 'var(--display-weight)', letterSpacing: 'var(--display-tracking)' }}
        >
          Master
        </h1>
        <p className="text-sm text-ink-2">{t('Shift planning for the team')}</p>
      </div>

      <button
        type="button"
        onClick={start}
        disabled={busy || notReady}
        className="ui-focus flex min-h-[44px] w-full items-center justify-center gap-3 rounded-control border border-line-strong px-4 py-2.5 text-sm font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
        style={{ background: '#FFFFFF', color: '#1F1F1F' }}
      >
        <GoogleLogo />
        <span>{busy ? t('Opening Google…') : t('Sign in with Google')}</span>
      </button>

      {notReady && (
        <p className="w-full rounded-control bg-warn-bg px-3 py-2 text-xs font-medium text-warn-fg" role="status">
          {t('Google sign-in is not switched on yet. The site owner needs to finish the setup.')}
        </p>
      )}

      {error && (
        <div
          className="flex w-full items-start gap-2 rounded-control bg-bad-bg px-3 py-2 text-left text-xs font-medium text-bad-fg"
          role="alert"
        >
          <TriangleAlert size={15} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <p className="text-xs leading-relaxed text-ink-3">
        {t('Only invited people can sign in. Ask your shift manager for access.')}
      </p>
    </AuthShell>
  );
}

/* Signed in with an account that isn't on the server's ALLOWED_EMAILS list. */
export function NoAccess({ message }) {
  const { t } = useI18n();
  return (
    <AuthShell
      badge={(
        <span
          className="inline-flex h-12 w-12 items-center justify-center rounded-control bg-warn-bg text-warn-fg"
          aria-hidden="true"
        >
          <ShieldAlert size={24} strokeWidth={1.8} />
        </span>
      )}
    >
      <div className="flex flex-col gap-1.5">
        <h1
          className="font-display text-xl text-ink"
          style={{ fontWeight: 'var(--display-weight)', letterSpacing: 'var(--display-tracking)' }}
        >
          {t('No access yet')}
        </h1>
        <p className="text-sm leading-relaxed text-ink-2">
          {t('This Google account has not been invited. Your request has been sent to the admin; try again once they have approved it.')}
          {message && <span className="mt-2 block text-xs text-ink-3">{message}</span>}
        </p>
      </div>

      <button
        type="button"
        onClick={async () => { await signOut(); window.location.reload(); }}
        className="ui-btn ui-btn--primary ui-btn--lg w-full"
      >
        {t('Use a different account')}
      </button>
    </AuthShell>
  );
}

/* Production with no admin configured: nobody gets in, by design. */
export function Locked() {
  const { t } = useI18n();
  return (
    <AuthShell
      badge={(
        <span
          className="inline-flex h-12 w-12 items-center justify-center rounded-control bg-idle-bg text-idle-fg"
          aria-hidden="true"
        >
          <Lock size={22} strokeWidth={1.8} />
        </span>
      )}
    >
      <div className="flex flex-col gap-1.5">
        <h1
          className="font-display text-xl text-ink"
          style={{ fontWeight: 'var(--display-weight)', letterSpacing: 'var(--display-tracking)' }}
        >
          {t('Sign-in is not set up yet')}
        </h1>
        <p className="text-sm leading-relaxed text-ink-2">
          {t('This site stays closed until the owner has set up Google sign-in and an admin account. Nothing can be opened without signing in.')}
        </p>
      </div>
    </AuthShell>
  );
}
