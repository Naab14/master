import { useRef } from 'react';
import { Sun, Moon, Compass, Sparkles } from 'lucide-react';
import { Segmented } from '../ui';
import { useTheme } from './theme';
import { useI18n } from '../i18n';

const THEME_ICONS = {
  calm: Sun,
  night: Moon,
  arcade: Compass,
  pop: Sparkles,
};

/* Theme picker supporting 4 modes:
 * - compact (or variant="compact"): 44×44 cycling icon button for collapsed rail
 * - variant="sheet": 2×2 accessible radiogroup with >=44px targets & swatches (mobile More sheet)
 * - variant="grid": compact 2×2 accessible radiogroup for 220px desktop sidebar (zero truncation in EN/SV)
 * - default ("segmented"): 4-up Segmented control
 */
export default function ThemeSwitcher({ compact = false, variant, showLabel = true }) {
  const { t } = useI18n();
  const { theme, setTheme, themes } = useTheme();
  const radioRefs = useRef([]);
  const mode = variant || (compact ? 'compact' : 'segmented');

  const currentIdx = Math.max(0, themes.findIndex(th => th.id === theme));
  const current = themes[currentIdx];

  if (mode === 'compact') {
    const next = themes[(currentIdx + 1) % themes.length];
    const Icon = THEME_ICONS[current.id] || Sun;
    const currentName = t(current.label);
    const nextName = t(next.label);
    return (
      <button
        type="button"
        onClick={() => setTheme(next.id)}
        className="ui-focus flex h-11 w-11 items-center justify-center rounded-control border border-transparent text-ink-2 transition-colors hover:bg-hover hover:text-ink"
        aria-label={t('Theme: {name}. Switch to {next}', { name: currentName, next: nextName })}
        title={t('Theme: {name}', { name: currentName })}
      >
        <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
    );
  }

  if (mode === 'sheet' || mode === 'grid') {
    const isSheet = mode === 'sheet';
    const onKeyDown = e => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      let nextIdx;
      if (step) nextIdx = (currentIdx + step + themes.length) % themes.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = themes.length - 1;
      else return;
      e.preventDefault();
      setTheme(themes[nextIdx].id);
      radioRefs.current[nextIdx]?.focus();
    };

    return (
      <div className="flex flex-col gap-1.5">
        {showLabel && <span className="t-label">{t('Theme')}</span>}
        <div
          role="radiogroup"
          aria-label={t('Theme')}
          className={`grid grid-cols-2 ${isSheet ? 'gap-2' : 'gap-1'}`}
          onKeyDown={onKeyDown}
        >
          {themes.map((th, i) => {
            const selected = th.id === theme;
            const Icon = THEME_ICONS[th.id] || Sun;
            const name = t(th.label);
            return (
              <button
                key={th.id}
                ref={el => { radioRefs.current[i] = el; }}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setTheme(th.id)}
                className={`ui-focus flex items-center gap-1.5 rounded-control border text-left transition-colors ${
                  isSheet
                    ? 'min-h-[44px] justify-between px-3 py-2 text-sm'
                    : 'min-h-[34px] justify-start px-2.5 py-1 text-xs'
                } ${
                  selected
                    ? 'border-line-strong bg-panel font-semibold text-ink shadow-sm'
                    : 'border-line bg-soft/60 font-medium text-ink-2 hover:bg-hover hover:text-ink'
                }`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <Icon size={isSheet ? 16 : 14} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">{name}</span>
                </span>
                {isSheet && (
                  <span className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full border border-line-strong"
                      style={{ background: th.swatchGround }}
                    />
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full border border-line-strong"
                      style={{ background: th.swatchPrimary }}
                    />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {showLabel && <span className="t-label">{t('Theme')}</span>}
      <Segmented
        label={t('Theme')}
        value={theme}
        onChange={setTheme}
        options={themes.map(th => ({ value: th.id, label: t(th.label) }))}
        className="ui-seg--small ui-seg--fill"
      />
    </div>
  );
}
