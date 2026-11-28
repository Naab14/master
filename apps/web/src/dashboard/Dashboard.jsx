import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calendar } from 'lucide-react';
import { getFullState } from '../api';
import { getAllCoverageForWeek } from '../tools/vacation/coverage';
import { PROCESSES } from '../tools/vacation/data';
import PlanningCards from '../workforce/PlanningCards';
import { Banner, Button, Panel, StatusBadge } from '../ui';
import { useI18n } from '../i18n';

/* ── Date helpers ─────────────────────────────────────────────────────────── */
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isoWeek(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

/* Effective ManageClip task status — same rule as the Shift HQ tool. */
function effStatus(task, today) {
  if (task.status === 'finished') return 'finished';
  return task.due_date < today ? 'overdue' : 'current';
}

const LEVEL_TO_TONE = {
  green: 'ok',
  yellow: 'warn',
  red: 'bad',
};

function MiniStat({ value, label, tone }) {
  const toneClass = tone === 'ok' ? 'text-ok-fg' : tone === 'bad' ? 'text-bad-fg' : 'text-ink';
  return (
    <div className="flex flex-col rounded-control bg-soft/75 px-3 py-2">
      <span className={`font-mono text-xl font-bold leading-tight tabular-nums ${toneClass}`}>{value}</span>
      <span className="mt-0.5 text-[11px] font-medium text-ink-3">{label}</span>
    </div>
  );
}

/* ── Dashboard ────────────────────────────────────────────────────────────── */
export default function Dashboard({ onNavigate }) {
  const { t, fmt } = useI18n();
  const [state, setState] = useState(null);
  const [error, setError] = useState(null);
  const today = todayStr();
  const week = isoWeek();

  useEffect(() => {
    let cancelled = false;
    getFullState()
      .then(s => { if (!cancelled) setState(s); })
      .catch(e => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, []);

  const mc = state?.manageclip;
  const shiftStats = useMemo(() => {
    if (!mc) return null;
    const tasks = mc.tasks || [];
    const dueToday = tasks.filter(task => task.due_date === today && task.status !== 'finished');
    const overdue = tasks.filter(task => effStatus(task, today) === 'overdue');
    const doneToday = tasks.filter(task => task.due_date === today && task.status === 'finished');
    return { dueToday, overdue, doneToday };
  }, [mc, today]);

  const vac = state?.vacation;
  const vacStats = useMemo(() => {
    if (!vac || !Array.isArray(vac.operators)) return null;
    const { operators, vacationBlocks = [], demand = {}, settings = {} } = vac;
    const shiftMode = settings.shiftMode || 'combined';
    const shifts = shiftMode === 'separate' ? ['S1', 'S2'] : [null];
    const rank = { green: 0, yellow: 1, red: 2 };
    let worst = 'green';
    const perProcess = {};
    for (const shift of shifts) {
      const cov = getAllCoverageForWeek(operators, vacationBlocks, demand, week, shiftMode, shift, null);
      for (const proc of PROCESSES) {
        const level = cov[proc]?.level || 'green';
        if (rank[level] > rank[worst]) worst = level;
        if (!perProcess[proc] || rank[level] > rank[perProcess[proc]]) perProcess[proc] = level;
      }
    }
    const out = operators.filter(op =>
      vacationBlocks.some(b => b.operatorId === op.id && b.status === 'approved' && week >= b.startWeek && week <= b.endWeek));
    return { worst, perProcess, out };
  }, [vac, week]);

  const boardStats = useMemo(() => {
    if (!state?.boards) return null;
    const counts = {};
    let total = 0;
    for (const board of state.boards) {
      const statusCol = (board.columns || []).find(c => c.type === 'status' && /status/i.test(c.title)) ||
        (board.columns || []).find(c => c.type === 'status');
      for (const g of board.groups || []) {
        for (const item of g.items || []) {
          total++;
          const label = (statusCol && item.values?.[statusCol.id]) || 'No status';
          counts[label] = (counts[label] || 0) + 1;
        }
      }
    }
    return { counts, total, boards: state.boards.length };
  }, [state]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? t('Good morning.') : hour < 18 ? t('Good afternoon.') : t('Good evening.');

  return (
    <div className="wf-page h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="t-title text-ink">{greeting}</h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-ink-3">
              <Calendar size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>{fmt.date(today, 'long')}</span>
              <span>·</span>
              <span className="font-mono tabular-nums">{t('week')} {week}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => onNavigate('schedule')}>{t('Schedule')}</Button>
            <Button variant="ghost" onClick={() => onNavigate('attendance')}>{t('Attendance')}</Button>
          </div>
        </header>

        <PlanningCards onNavigate={onNavigate} />

        {error && (
          <Banner tone="warn" className="mb-5">
            {t('Can’t reach the server ({error}). Showing what is saved in this browser; changes sync when the connection is back.', { error })}
          </Banner>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {/* ── Shift HQ ────────────────────────────────────────────────── */}
          <Panel
            title={t('Shift HQ')}
            subtitle={t('Today on shift')}
            actions={
              <Button variant="ghost" onClick={() => onNavigate('shifts')}>
                {t('Open')}
                <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
              </Button>
            }
          >
            {shiftStats ? (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <MiniStat value={shiftStats.dueToday.length} label={t('Due today')} />
                  <MiniStat value={shiftStats.doneToday.length} label={t('Done today')} tone="ok" />
                  <MiniStat value={shiftStats.overdue.length} label={t('Overdue')} tone={shiftStats.overdue.length ? 'bad' : undefined} />
                </div>
                <ul className="flex flex-col gap-1.5 text-sm">
                  {shiftStats.dueToday.slice(0, 4).map(task => (
                    <li key={task.id} className="flex items-center gap-2 truncate text-ink-2">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-focus" aria-hidden="true" />
                      <span className="truncate">{task.title}</span>
                    </li>
                  ))}
                  {shiftStats.dueToday.length === 0 && (
                    <li className="text-ink-3">{t('Nothing due today')}</li>
                  )}
                </ul>
              </div>
            ) : (
              <p className="text-sm text-ink-3">{t('No shift data yet.')}</p>
            )}
          </Panel>

          {/* ── Vacations / coverage ────────────────────────────────────── */}
          <Panel
            title={t('Vacations')}
            subtitle={`${t('Coverage')} · ${t('week')} ${week}`}
            actions={
              <Button variant="ghost" onClick={() => onNavigate('vacation')}>
                {t('Open')}
                <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
              </Button>
            }
          >
            {vacStats ? (
              <div className="space-y-3">
                <div>
                  <StatusBadge tone={LEVEL_TO_TONE[vacStats.worst]}>
                    {vacStats.worst === 'green'
                      ? t('All processes covered')
                      : vacStats.worst === 'yellow'
                        ? t('Coverage tight')
                        : t('Coverage gap')}
                  </StatusBadge>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(vacStats.perProcess).map(([proc, level]) => (
                    <StatusBadge key={proc} tone={LEVEL_TO_TONE[level]}>
                      {proc}
                    </StatusBadge>
                  ))}
                </div>
                <p className="text-xs text-ink-2">
                  {vacStats.out.length
                    ? t('Out this week: {names}', { names: vacStats.out.map(o => o.name.split(' ')[0]).join(', ') })
                    : t('Nobody on vacation this week.')}
                </p>
              </div>
            ) : (
              <p className="text-sm text-ink-3">
                {t('Open the vacation planner once to set up the workspace.')}
              </p>
            )}
          </Panel>

          {/* ── Boards ──────────────────────────────────────────────────── */}
          <Panel
            title={t('Boards')}
            subtitle={t('Work items')}
            actions={
              <Button variant="ghost" onClick={() => onNavigate('boards')}>
                {t('Open')}
                <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
              </Button>
            }
          >
            {boardStats ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <MiniStat value={boardStats.total} label={t('Items')} />
                  <MiniStat value={boardStats.boards} label={t('Boards')} />
                </div>
                <ul className="flex flex-col gap-1.5 text-sm">
                  {Object.entries(boardStats.counts)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5)
                    .map(([label, n]) => (
                      <li key={label} className="flex items-center justify-between gap-2 text-ink-2">
                        <span className="truncate">{label}</span>
                        <span className="font-mono text-xs font-semibold tabular-nums text-ink">{n}</span>
                      </li>
                    ))}
                </ul>
              </div>
            ) : (
              <p className="text-sm text-ink-3">{t('No boards yet.')}</p>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
