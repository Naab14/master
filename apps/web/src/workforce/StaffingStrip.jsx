/* Staffing for one day, pinned under the toolbar (requirement 4). One chip
 * per shift: possible people of those scheduled, and the first qualification
 * that is short. Collapsible (phones start collapsed); a chip opens the day.
 * Wording is "possible", never "assigned": positions are decided at the board. */
import { useI18n } from '../i18n';
import { reqLabel } from './labels';

export default function StaffingStrip({ wf, shiftTypes, coverage, idx, date, open, onToggle, onPick }) {
  const { t, fmt } = useI18n();
  const items = shiftTypes.map(st => ({ st, c: coverage[st.id]?.[idx] })).filter(x => x.c && (x.c.level !== 'none' || x.c.scheduled.length));
  const worst = items.some(x => x.c.level === 'short') ? 'short' : items.some(x => x.c.level === 'risk') ? 'risk' : items.length ? 'met' : 'none';
  return (
    <section className="sch-staff no-print" data-open={open} aria-label={t('Staffing on {date}', { date: fmt.date(date, 'long') })}>
      <button type="button" className="sch-staff__head" onClick={onToggle} aria-expanded={open}>
        <span className="wf-chevron" data-open={open} aria-hidden="true">▸</span>
        <span className="cal__dot" data-level={worst} aria-hidden="true" />
        <b>{t('Staffing')}</b> <span className="text-ink-3">{fmt.date(date)}</span>
      </button>
      <div className="sch-staff__list">
        {!items.length && <span className="text-xs text-ink-3">{t('No shifts running')}</span>}
        {items.map(({ st, c }) => {
          const short = c.results.filter(r => r.status === 'short');
          return (
            <button type="button" key={st.id} className="sch-staff__item" data-level={c.level} onClick={() => onPick(date)}
              title={t('{a} of {s} scheduled people available', { a: c.available.length, s: c.scheduled.length })}>
              <span className="cal__dot" style={{ background: st.color }} aria-hidden="true" />
              <b>{st.name}</b>
              <span>{t('{a}/{s} possible', { a: c.available.length, s: c.scheduled.length })}</span>
              {open && short.length > 0 && (
                <span className="sch-staff__short">{reqLabel(wf, short[0].req)} {short[0].filled}/{short[0].required}{short.length > 1 ? ` +${short.length - 1}` : ''}</span>
              )}
              {open && !short.length && c.level === 'risk' && <span className="sch-staff__risk">{t('Possible, with risks')}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
