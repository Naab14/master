import { useState } from 'react';
import * as Dialog from 'radix-ui/dialog';
import { KeyRound, Languages, TriangleAlert } from 'lucide-react';
import { getAccessCode, setAccessCode } from '../access';
import { useI18n, LANGUAGES } from '../i18n';

/* Shown when the API answers 401: asks for the access code, stores it on this
 * device and reloads so every tool fetches again with it. */
export default function AccessGate() {
  const { t, lang, setLang } = useI18n();
  const [hadCode] = useState(() => !!getAccessCode());
  const [code, setCode] = useState('');
  const activeLang = LANGUAGES.find(l => l.id === lang) || LANGUAGES[0];
  const nextLangLabel = lang === 'sv' ? 'English' : 'Svenska';

  const submit = e => {
    e.preventDefault();
    if (!code.trim()) return;
    setAccessCode(code.trim());
    window.location.reload();
  };

  return (
    <Dialog.Root open>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-dialog bg-backdrop" />
        <Dialog.Content
          onEscapeKeyDown={e => e.preventDefault()}
          onPointerDownOutside={e => e.preventDefault()}
          onInteractOutside={e => e.preventDefault()}
          className="fixed left-1/2 top-1/2 z-dialog w-[calc(100vw-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-panel border border-line bg-panel p-6 font-ui text-ink shadow-elevated outline-none"
        >
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-soft text-ink"
                  aria-hidden="true"
                >
                  <KeyRound size={18} strokeWidth={1.8} />
                </span>
                <Dialog.Title
                  className="font-display text-lg text-ink"
                  style={{ fontWeight: 'var(--display-weight)', letterSpacing: 'var(--display-tracking)' }}
                >
                  {t('Enter access code')}
                </Dialog.Title>
              </div>
              <button
                type="button"
                onClick={() => setLang(lang === 'sv' ? 'en' : 'sv')}
                className="ui-focus inline-flex min-h-[44px] items-center gap-1.5 rounded-control px-2.5 text-xs font-semibold text-ink-2 transition-colors hover:bg-hover hover:text-ink"
                aria-label={t('Language: {name}. Switch language', { name: activeLang.label })}
                title={t('Switch language')}
              >
                <Languages size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>{nextLangLabel}</span>
              </button>
            </div>

            {hadCode ? (
              <Dialog.Description
                role="alert"
                className="flex items-start gap-2 rounded-control bg-bad-bg px-3 py-2 text-sm text-bad-fg"
              >
                <TriangleAlert size={16} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{t('That code didn’t work — check it and try again.')}</span>
              </Dialog.Description>
            ) : (
              <Dialog.Description className="text-sm leading-relaxed text-ink-2">
                {t('This workspace is protected. Enter the access code to open it on this device.')}
              </Dialog.Description>
            )}

            <input
              autoFocus
              type="password"
              autoComplete="current-password"
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder={t('Access code')}
              aria-label={t('Access code')}
              className="ui-input min-h-[44px] w-full px-3 text-sm"
            />

            <button type="submit" className="ui-btn ui-btn--primary ui-btn--lg w-full">
              {t('Unlock')}
            </button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
