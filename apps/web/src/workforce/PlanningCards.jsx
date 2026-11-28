/* 06:00 daily brief for planning: top KPI strip, today's possible coverage,
 * who is away, what needs attention, and upcoming activities. */
import { useMemo } from 'react';
import { ArrowRight, Calendar, Clock } from 'lucide-react';
import { Avatar, Button, LeaveBadge, Panel, StatTile, StatusBadge } from '../ui';
import { useI18n } from '../i18n';
import { useWorkforce } from './store-context';
import { useAbsences } from './derive';
import { STATUS_TONE } from './prefs';
import { addDays, dateRange, todayIn } from './logic/time';
import { displayName, list, settingsOf } from './logic/model';
import { computeCoverage } from './logic/coverage';
import { upcomingEvents } from './logic/events';
import { expiringCerts } from './logic/training';
import { reqLabel } from './labels';

function parseMin(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
}

function isShiftActiveNow(st, nowMin) {
  const s = parseMin(st.start);
  const e = parseMin(st.end);
  if (s === null || e === null) return false;
  return e > s ? nowMin >= s && nowMin < e : nowMin >= s || nowMin < e;
}

export default function PlanningCards({ onNavigate }) {
  const { t, fmt } = useI18n();
  const ctx = useWorkforce();
  const absences = useAbsences();
  const { wf, idx, phase, me, entries } = ctx;
  const today = todayIn();

  const data = useMemo(() => {
    if (phase !== 'ready' || !list(wf.people).length) return null;
    const shiftTypes = list(wf.shiftTypes).sort((a, b) => (a.order || 0) - (b.order || 0));
    const now = shiftTypes
      .map(st => ({ st, c: computeCoverage(wf, idx, today, st.id, absences.all) }))
      .filter(x => x.c.results.length || x.c.scheduled.length);
    const warnings = [];
    for (const d of dateRange(addDays(today, 1), addDays(today, 14))) {
      for (const st of shiftTypes) {
        const c = computeCoverage(wf, idx, d, st.id, absences.all);
        if (c.level === 'short') {
          warnings.push({ d, st, reqs: c.results.filter(r => r.status === 'short') });
        }
      }
    }
    const away = [...new Set(
      absences.all
        .filter(a => a.date === today && a.fullDay && !a.tentative)
        .map(a => a.personId),
    )];
    const pendingMoves = list(wf.memberships).filter(m => m.status === 'pending');
    const requested = entries.filter(e => e.tentative && e.date >= today);
    const events = upcomingEvents(wf, today);
    const certs = expiringCerts(wf, today, 30);

    const worstToday = now.some(x => x.c.level === 'short')
      ? 'bad'
      : now.some(x => x.c.level === 'risk')
        ? 'warn'
        : now.length > 0 ? 'ok' : undefined;

    return { now, warnings, away, pendingMoves, requested, events, certs, worstToday };
  }, [wf, idx, phase, today, absences.all, entries]);

  if (!me?.permissions.includes('workforce.view') || !data) return null;

  const nick = settingsOf(wf).nicknameIn.coverage;
  const name = id => displayName(wf.people[id], nick);
  const levelText = {
    met: t('Covered'),
    risk: t('Possible, with risks'),
    short: t('Short'),
    none: t('Not running'),
  };
  const requestedPeople = new Set(data.requested.map(e => e.personId)).size;
  const attentionCount = data.warnings.length + data.pendingMoves.length + requestedPeople + data.certs.length;

  // Stockholm current minute-of-day (computed outside render-unsafe Date.now? No, new Date() is fine in UI or memo)
  const stockholmParts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date()).split(':').map(Number);
  const nowMin = (stockholmParts[0] || 0) * 60 + (stockholmParts[1] || 0);

  return (
    <div className="mb-6 space-y-5">
      {/* ── Top 06:00 KPI strip ──────────────────────────────────────────── */}
      <div className="wf-stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label={t('Today’s shifts')}
          value={data.now.length}
          tone={data.worstToday}
          detail={
            data.worstToday === 'bad'
              ? t('Short')
              : data.worstToday === 'warn'
                ? t('Possible, with risks')
                : data.now.length > 0 ? t('Covered') : t('Not running')
          }
          onClick={() => onNavigate('schedule')}
        />
        <StatTile
          label={t('Away today')}
          value={data.away.length}
          tone={data.away.length > 0 ? 'warn' : 'ok'}
          detail={
            data.away.length
              ? data.away.slice(0, 2).map(name).join(', ') + (data.away.length > 2 ? ` +${data.away.length - 2}` : '')
              : t('Nobody is recorded as away today.')
          }
          onClick={() => onNavigate('attendance')}
        />
        <StatTile
          label={t('Needs attention')}
          value={attentionCount}
          tone={data.warnings.length > 0 ? 'bad' : attentionCount > 0 ? 'warn' : 'ok'}
          detail={
            data.warnings.length > 0
              ? t('{n} short', { n: data.warnings.length })
              : attentionCount === 0 ? t('Nothing right now.') : t('Next 14 days')
          }
          onClick={() => onNavigate(data.warnings.length ? 'schedule' : data.certs.length ? 'training' : 'people')}
        />
        <StatTile
          label={t('Coming up')}
          value={data.events.length}
          detail={data.events[0] ? `${data.events[0].on === today ? t('Today') : fmt.date(data.events[0].on)} · ${data.events[0].title}` : t('Next 14 days')}
          onClick={() => onNavigate('schedule')}
        />
      </div>

      {/* ── Main 06:00 brief panels ──────────────────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-7"
          title={t('Coverage today')}
          subtitle={t('Possible coverage. Line positions are decided at the whiteboard.')}
          actions={
            <Button variant="ghost" onClick={() => onNavigate('schedule')}>
              {t('Schedule')}
              <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
            </Button>
          }
        >
          {data.now.length === 0 ? (
            <p className="text-sm text-ink-3">{t('Nothing is scheduled or required on this date.')}</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.now.map(({ st, c }) => {
                const activeNow = isShiftActiveNow(st, nowMin);
                const shorts = c.results.filter(r => r.status === 'short');
                return (
                  <li key={st.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="cal__dot" style={{ background: st.color }} />
                      <strong className="font-semibold text-ink">{st.name}</strong>
                      <span className="font-mono text-xs tabular-nums text-ink-3">
                        {st.start}–{st.end}
                      </span>
                      {activeNow && (
                        <span className="inline-flex items-center gap-1 rounded-pill bg-soft px-2 py-0.5 text-[11px] font-semibold text-ink-2">
                          <Clock size={11} strokeWidth={2} aria-hidden="true" />
                          {t('Active now')}
                        </span>
                      )}
                      <span className="flex-1" />
                      <span className="text-xs text-ink-2 tabular-nums">
                        {t('{a} of {s} scheduled people available', { a: c.available.length, s: c.scheduled.length })}
                      </span>
                      <StatusBadge tone={STATUS_TONE[c.level]}>{levelText[c.level]}</StatusBadge>
                    </div>
                    {shorts.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-2 pl-4">
                        {shorts.map(r => (
                          <span
                            key={r.req.id}
                            className="inline-flex items-center gap-1 rounded-control bg-bad-bg px-2 py-0.5 text-xs font-semibold text-bad-fg tabular-nums"
                          >
                            {reqLabel(wf, r.req)}: <span className="font-mono">{r.filled}/{r.required}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="mt-3 border-t border-line pt-3">
            {data.away.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-semibold text-ink-3">{t('Away')}:</span>
                {data.away.map(id => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onNavigate('attendance')}
                    className="ui-focus inline-flex items-center gap-1.5 rounded-pill border border-line bg-soft/60 py-0.5 pl-1 pr-2.5 text-xs font-medium text-ink transition-colors hover:bg-hover"
                  >
                    <Avatar person={wf.people[id]} size={18} />
                    <span>{name(id)}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-3">{t('Nobody is recorded as away today.')}</p>
            )}
          </div>
        </Panel>

        <div className="flex flex-col gap-4 lg:col-span-5">
          <Panel title={t('Needs attention')}>
            {attentionCount === 0 ? (
              <p className="text-sm text-ink-3">{t('Nothing right now.')}</p>
            ) : (
              <ul className="flex flex-col gap-2 text-sm">
                {data.warnings.slice(0, 4).map(w => (
                  <li key={w.d + w.st.id} className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone="bad">
                      <span className="font-mono">{fmt.date(w.d)} {w.st.code}</span>
                    </StatusBadge>
                    <span className="min-w-0 flex-1 truncate text-xs text-ink-2 tabular-nums">
                      {w.reqs.map(r => `${reqLabel(wf, r.req)} ${r.filled}/${r.required}`).join(', ')}
                    </span>
                  </li>
                ))}
                {data.warnings.length > 4 && (
                  <li className="text-xs text-ink-3">
                    {t('…and {n} more short shifts in the next two weeks', { n: data.warnings.length - 4 })}
                  </li>
                )}
                {data.pendingMoves.length > 0 && (
                  <li className="flex items-center gap-2">
                    <StatusBadge tone="warn">{data.pendingMoves.length}</StatusBadge>
                    <span className="text-xs text-ink-2">{t('team moves waiting for a manager')}</span>
                  </li>
                )}
                {requestedPeople > 0 && (
                  <li className="flex items-center gap-2">
                    <LeaveBadge status="pending">{requestedPeople}</LeaveBadge>
                    <span className="text-xs text-ink-2">{t('people with requested leave to decide')}</span>
                  </li>
                )}
                {data.certs.slice(0, 3).map(c => (
                  <li key={c.personId + c.certId} className="flex items-center gap-2">
                    <StatusBadge tone={c.expired ? 'bad' : 'warn'}>
                      <span className="font-mono">{fmt.date(c.expires)}</span>
                    </StatusBadge>
                    <span className="min-w-0 flex-1 truncate text-xs text-ink-2">
                      {name(c.personId)} · {wf.certs[c.certId].name}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title={t('Coming up')}
            subtitle={t('reminders, no effect on staffing')}
          >
            {data.events.length === 0 ? (
              <p className="text-sm text-ink-3">{t('No activities in the next two weeks. Add them in Setup.')}</p>
            ) : (
              <ul className="flex flex-col gap-1.5 text-sm">
                {data.events.slice(0, 5).map(e => (
                  <li key={e.id + e.on} className="flex items-baseline gap-2.5">
                    <span className="inline-flex w-28 shrink-0 items-center gap-1 font-mono text-xs tabular-nums text-ink-3">
                      <Calendar size={12} strokeWidth={1.75} aria-hidden="true" />
                      {e.on === today ? t('Today') : fmt.date(e.on)} {e.time}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium text-ink">{e.title}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
