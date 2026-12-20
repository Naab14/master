import { useState, useEffect, useCallback, useMemo, useReducer, useRef } from 'react';
import { seedOperators, seedVacationBlocks, buildDefaultDemand, defaultSettings } from './data';
import {
  saveState, loadState, clearState,
  saveUI, loadUI,
  exportJSON, importJSON, debouncedSave,
  buildShareLink, loadStateFromUrl, clearShareHash, copyToClipboard,
  fetchServerState, pushServerState,
  setServerSync, flushSave, discardPendingSave,
} from './storage';
import { parseCSV, mergeOperators, downloadCSVTemplate, downloadOperatorsCSV } from './csv';
import { buildHolidayMap, initHolidays } from './holidays';
import { blocksInYear, demandFor, isoWeekYear, withDemand } from './planYear';
import { historyReducer, initHistory } from './historyReducer';
import { useBreakpoint } from './hooks/useBreakpoint';
import { useWorkforce } from '../../workforce/store-context';
import { syncOperatorsWithPeople, linkOperator } from './sharedPeople';
import { useI18n } from '../../i18n';
import { useToast } from '../../ui';
import { Confirm } from '../../workforce/ui';
import { resolveShift, teamOf } from '../../workforce/logic/schedule';
import { todayIn } from '../../workforce/logic/time';
import { teamLabels } from './teamLabels';
import { reasonsOf } from '../../workforce/logic/model';
import { useLeaveEntries } from '../../workforce/derive';
import { addLeaveOps, blockPart, blocksFromEntries, dayStatusOps, deleteLeaveOps, leaveGroups, migrateBlocks, noteOps, removeDayOps, resizeLeaveOps, statusOps } from '../../workforce/logic/leave';
import '../tools.css';

import TopBar from './components/TopBar';
import OperatorPanel from './components/OperatorPanel';
import CalendarGrid from './components/calendar/CalendarGrid';

/* ── Utility ──────────────────────────────────────────────────────────────── */
let _uid = 0;
const uid = () => `id_${++_uid}_${Date.now().toString(36)}`;

function getDefaults() {
  const shared = loadStateFromUrl();
  if (shared) {
    clearShareHash();
    return { state: shared, wasShared: true };
  }
  return {
    state: loadState() || {
      operators: seedOperators,
      vacationBlocks: seedVacationBlocks,
      demand: buildDefaultDemand(),
      settings: defaultSettings,
    },
    wasShared: false,
  };
}

const storedUI = loadUI();

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  APP                                                                      */
/* ═══════════════════════════════════════════════════════════════════════════ */

export default function App() {
  const [initResult] = useState(getDefaults);
  const [history, dispatch] = useReducer(historyReducer, initResult.state, initHistory);
  const { present: state, past, future } = history;
  // Undo and Redo follow the order of what the user did: plan edits live in
  // this page's history, leave edits (one leave record) in the planning store.
  const [order, setOrder] = useState({ undo: [], redo: [] });
  const pushDone = useCallback(kind => setOrder(o => ({ undo: [...o.undo, kind].slice(-100), redo: [] })), []);
  const setFn = useCallback(updater => { dispatch({ type: 'SET', updater }); pushDone('plan'); }, [pushDone]);
  const { t } = useI18n();
  const flash = useToast();
  const [confirmReset, setConfirmReset] = useState(false);
  const [adopted, setAdopted] = useState(false); // the saved plan has been loaded from the server
  const [showDemand, setShowDemand] = useState(false);
  const [showOperatorMgmt, setShowOperatorMgmt] = useState(false);
  const [zoom, setZoom] = useState(storedUI.zoom === 'day' ? 'day' : 'week');
  // The year whose weeks are shown; leave blocks belong to one year (planYear.js).
  const [planYear, setPlanYear] = useState(() => { const y = loadUI().planYear; return Number.isInteger(y) ? y : isoWeekYear(); });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(!!storedUI.sidebarCollapsed);
  const { isMobile, isTablet, isDesktop } = useBreakpoint();

  // Auto-collapse sidebar on tablet/mobile; restore latest persisted preference on desktop
  useEffect(() => {
    if (isMobile || isTablet) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- ported as-is from the standalone vacation-planner
      setSidebarCollapsed(true);
    } else if (isDesktop) {
      setSidebarCollapsed(!!loadUI().sidebarCollapsed);
    }
  }, [isMobile, isTablet, isDesktop]);

  const { operators, vacationBlocks, settings } = state;
  const { startWeek, visibleWeeks, shiftMode } = settings;
  const weeks = useMemo(
    () => Array.from({ length: visibleWeeks }, (_, i) => startWeek + i),
    [startWeek, visibleWeeks],
  );

  // One leave record (UPGRADE §5a): once leave has moved, it is read from the
  // dated attendance entries and every edit below writes entries.
  const planning = useWorkforce();
  // A copy opened from a shared link stays local: it never reads or writes
  // the team's live leave.
  const shared = settings.leaveStore === 'shared' && !initResult.wasShared;
  const entries = useLeaveEntries(shared);
  const sharedBlocks = useMemo(() => (shared ? blocksFromEntries(entries, operators) : null), [shared, entries, operators]);
  const groups = useMemo(() => (shared ? leaveGroups(entries) : null), [shared, entries]);
  const yearBlocks = useMemo(() => blocksInYear(shared ? sharedBlocks : vacationBlocks, planYear), [shared, sharedBlocks, vacationBlocks, planYear]);
  const yearDemand = useMemo(() => demandFor(state, planYear), [state, planYear]);
  const [holidays, setHolidays] = useState(() => ({ year: planYear, map: buildHolidayMap(planYear) }));
  const holidayMap = holidays.year === planYear ? holidays.map : buildHolidayMap(planYear);

  // Load holidays async (date-holidays is code-split)
  useEffect(() => {
    let live = true;
    initHolidays(planYear).then(map => { if (live) setHolidays({ year: planYear, map }); });
    return () => { live = false; };
  }, [planYear]);

  // Adopt the server copy of the workspace on mount (Master backend), and only
  // then let saves reach the server. If the server has never stored a
  // workspace, seed it with what we have locally; if it can't be reached, stay
  // local-only. A shared snapshot opened from a link stays local too, so
  // viewing it never overwrites the team's plan.
  const latestState = useRef(state);
  useEffect(() => { latestState.current = state; }, [state]);

  useEffect(() => {
    let cancelled = false;
    if (!initResult.wasShared) {
      fetchServerState().then(({ ok, state: server }) => {
        if (cancelled || !ok) return;
        if (server && Array.isArray(server.operators)) {
          discardPendingSave();
          dispatch({ type: 'REPLACE', state: server });
        } else {
          pushServerState(latestState.current);
        }
        setServerSync(true);
        setAdopted(true);
      });
    }
    return () => {
      cancelled = true;
      flushSave();
      setServerSync(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // One shared operator identity: once the saved plan is loaded, every People
  // profile has an operator here, linked by id, and names follow the profile.
  const planningReady = planning?.phase === 'ready' && !planning?.offline;
  const profiles = planning?.wf?.people;
  const canEditPlan = !!planning?.can('vacations.edit');
  const people = useMemo(
    () => (planningReady && profiles ? Object.values(profiles).map(p => ({ id: p.id, name: p.name, endDate: p.endDate })) : null),
    [planningReady, profiles],
  );
  useEffect(() => {
    if (!adopted || !people || initResult.wasShared || !canEditPlan) return;
    const today = new Date().toISOString().slice(0, 10);
    const next = syncOperatorsWithPeople(state.operators, people, today);
    if (next !== state.operators) dispatch({ type: 'SYNC', updater: s => ({ ...s, operators: syncOperatorsWithPeople(s.operators, people, today) }) });
  }, [adopted, people, state.operators, initResult.wasShared, canEditPlan]);
  const linkOp = useCallback((operatorId, personId) => { if (people) setFn(s => linkOperator(s, operatorId, personId, people)); }, [people, setFn]);

  // Say so when the page opened from a shared link
  useEffect(() => {
    if (initResult.wasShared) flash(t('Opened a shared copy of the plan'));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  // Auto-save core state
  useEffect(() => { debouncedSave(state); }, [state]);

  // Persist UI preferences (zoom + sidebar)
  useEffect(() => {
    saveUI({ zoom, sidebarCollapsed, planYear });
  }, [zoom, sidebarCollapsed, planYear]);

  // Keyboard shortcuts: Ctrl/Cmd+Z = undo, Ctrl/Cmd+Shift+Z = redo

  /* ── Shared leave (dated entries) ───────────────────────────────────────── */
  const planWf = planning?.wf;
  const planIdx = planning?.idx;
  // Requirement 10: planning team names instead of S1/S2 (labels only).
  const labels = useMemo(() => {
    const today = todayIn();
    return teamLabels(operators, pid => (planWf?.people?.[pid] && planIdx ? planWf.teams?.[teamOf(planIdx, pid, today)]?.name : null), t);
  }, [operators, planWf, planIdx, t]);
  const isWorkDay = useCallback((pid, d) => !!(planWf?.people?.[pid] && resolveShift(planWf, planIdx, pid, d).shiftTypeId), [planWf, planIdx]);
  const vacReason = useMemo(() => (planWf ? reasonsOf(planWf).find(r => r.category === 'vacation')?.id : undefined), [planWf]);
  const leaveCommit = useCallback(async ops => {
    if (ops?.length && await planning.commit(ops, t('Leave saved'))) pushDone('leave');
  }, [planning, t, pushDone]);
  const nextUndo = order.undo[order.undo.length - 1];
  const nextRedo = order.redo[order.redo.length - 1];
  const canUndo = nextUndo === 'leave' ? !!planning?.canUndo : past.length > 0;
  const canRedo = nextRedo === 'leave' ? !!planning?.canRedo : future.length > 0;
  const undo = useCallback(() => {
    const kind = order.undo[order.undo.length - 1] || 'plan';
    if (kind === 'leave') planning.undo(); else dispatch({ type: 'UNDO' });
    setOrder(o => ({ undo: o.undo.slice(0, -1), redo: [...o.redo, kind] }));
  }, [order, planning]);
  const redo = useCallback(() => {
    const kind = order.redo[order.redo.length - 1] || 'plan';
    if (kind === 'leave') planning.redo(); else dispatch({ type: 'REDO' });
    setOrder(o => ({ undo: [...o.undo, kind], redo: o.redo.slice(0, -1) }));
  }, [order, planning]);
  useEffect(() => {
    const handler = e => {
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return;
      e.preventDefault();
      // This page decides what Undo means here; the planning store's own
      // Ctrl+Z listener must not undo a second thing.
      e.stopPropagation();
      if (e.shiftKey) redo(); else undo();
    };
    document.addEventListener('keydown', handler, true);
    return () => document.removeEventListener('keydown', handler, true);
  }, [undo, redo]);
  // Old request id -> new one, kept for the page's life (a plain Map, not state).
  const [movedTo] = useState(() => new Map());
  const sharedEdit = useMemo(() => {
    if (!shared) return null;
    // A drag onto another operator makes a new request; later moves in the
    // same gesture still use the old id, so it points at the new one.
    const live = id => { let x = id; while (movedTo.has(x)) x = movedTo.get(x); return x; };
    const blockOf = id => sharedBlocks.find(b => b.id === live(id));
    const personOf = opId => operators.find(o => o.id === opId)?.personId;
    return {
      add: (opId, sw, ew, status = 'draft') => {
        const personId = personOf(opId);
        if (!personId) { flash(t('Link this operator to a People profile first')); return; }
        leaveCommit(addLeaveOps({ leaveId: `lv_${uid()}`, personId, year: planYear, startWeek: sw, endWeek: ew, status, reasonId: vacReason }, isWorkDay));
      },
      update: (rawId, patch) => {
        const id = live(rawId);
        const b = blockOf(id); const g = blockPart(groups, id);
        if (!b || !g) return;
        const next = { year: b.year, startWeek: patch.startWeek ?? b.startWeek, endWeek: patch.endWeek ?? b.endWeek, status: b.status };
        const personId = patch.operatorId ? personOf(patch.operatorId) : b.personId;
        if (!personId) { flash(t('Link this operator to a People profile first')); return; }
        if (personId !== b.personId) {
          const leaveId = `lv_${uid()}`;
          movedTo.set(id, leaveId);
          leaveCommit([...deleteLeaveOps(g), ...addLeaveOps({ leaveId, personId, ...next, reasonId: g.entries[0]?.reasonId || vacReason, note: b.note }, isWorkDay)]);
        } else leaveCommit(resizeLeaveOps(g, next, isWorkDay));
      },
      remove: id => { const g = blockPart(groups, id); if (g) leaveCommit(deleteLeaveOps(g)); },
      status: (id, status) => { const g = blockPart(groups, id); if (g) leaveCommit(statusOps(g, status)); },
      dayStatus: (id, date, status) => {
        const g = blockPart(groups, id); if (!g) return;
        const ops = dayStatusOps(g, date, status);
        if (ops === null) flash(t('No leave saved on this day: it isn’t a working day'));
        else leaveCommit(ops);
      },
      clearDay: (id, date) => { const g = blockPart(groups, id); const b = blockOf(id); if (g && b) leaveCommit(dayStatusOps(g, date, b.status) || []); },
      note: (id, note) => { const g = blockPart(groups, id); if (g) leaveCommit(noteOps(g, note)); },
      removeDay: (id, date) => {
        const g = blockPart(groups, live(id)); if (!g) return;
        const ops = removeDayOps(g, date);
        if (ops === null) flash(t('No leave saved on this day: it isn’t a working day'));
        else leaveCommit(ops);
      },
    };
  }, [shared, sharedBlocks, groups, operators, planYear, vacReason, isWorkDay, leaveCommit, flash, t, movedTo]);

  // Moving the old week blocks into dated entries. Only offered outside
  // production until the owner approves the production run (UPGRADE §5a).
  const canMoveLeave = !shared && planning?.me?.role === 'admin' && planning?.me?.env && planning.me.env !== 'production' && planning.phase === 'ready' && !planning.offline;
  const [confirmMove, setConfirmMove] = useState(false);
  const moveLeave = useCallback(async () => {
    setConfirmMove(false);
    const { ops, skipped } = migrateBlocks(state.vacationBlocks, state.operators, { reasonId: vacReason }, isWorkDay);
    const ok = ops.length ? await planning.commit(ops, t('Leave moved to the shared record')) : true;
    if (!ok) return;
    // Not an undo step: the entries are saved, so going back would count leave twice.
    dispatch({ type: 'SYNC', updater: s => ({ ...s, settings: { ...s.settings, leaveStore: 'shared' }, legacyVacationBlocks: s.vacationBlocks, vacationBlocks: [] }) });
    flash(skipped.length ? t('Leave moved. {n} blocks of unlinked operators were kept aside, not moved.', { n: skipped.length }) : t('Leave moved'));
  }, [state.vacationBlocks, state.operators, vacReason, isWorkDay, planning, flash, t]);

  /* ── State updaters ─────────────────────────────────────────────────────── */
  const update = useCallback(patch => setFn(s => ({ ...s, ...patch })), [setFn]);
  const updateOp = useCallback((id, patch) =>
    setFn(s => ({ ...s, operators: s.operators.map(o => o.id === id ? { ...o, ...patch } : o) })), [setFn]);
  const addBlock = useCallback((opId, sw, ew, status = 'draft') =>
    setFn(s => ({ ...s, vacationBlocks: [...s.vacationBlocks, { id: uid(), operatorId: opId, startWeek: sw, endWeek: ew, status, year: planYear }] })), [setFn, planYear]);
  const updateBlock = useCallback((id, patch) =>
    setFn(s => ({ ...s, vacationBlocks: s.vacationBlocks.map(b => b.id === id ? { ...b, ...patch } : b) })), [setFn]);
  const deleteBlock = useCallback(id =>
    setFn(s => ({ ...s, vacationBlocks: s.vacationBlocks.filter(b => b.id !== id) })), [setFn]);
  const setBlockStatus = useCallback((id, status) =>
    setFn(s => ({ ...s, vacationBlocks: s.vacationBlocks.map(b => b.id === id ? { ...b, status } : b) })), [setFn]);
  const setBlockDayStatus = useCallback((id, dateStr, status) =>
    setFn(s => ({
      ...s,
      vacationBlocks: s.vacationBlocks.map(b =>
        b.id === id
          ? { ...b, dayStatuses: { ...b.dayStatuses, [dateStr]: status } }
          : b
      ),
    })), [setFn]);
  // One day out of a week block (requirement 5): the other days stay as they are.
  const removeBlockDay = useCallback((id, dateStr) => setBlockDayStatus(id, dateStr, 'off'), [setBlockDayStatus]);
  const clearBlockDayStatus = useCallback((id, dateStr) =>
    setFn(s => ({
      ...s,
      vacationBlocks: s.vacationBlocks.map(b => {
        if (b.id !== id) return b;
        const { [dateStr]: _, ...rest } = b.dayStatuses || {};
        return { ...b, dayStatuses: Object.keys(rest).length ? rest : undefined };
      }),
    })), [setFn]);
  const setBlockNote = useCallback((id, note) =>
    setFn(s => ({
      ...s,
      vacationBlocks: s.vacationBlocks.map(b => {
        if (b.id !== id) return b;
        const trimmed = (note || '').trim();
        if (trimmed === (b.note || '')) return b;
        if (!trimmed) { const { note: _omit, ...rest } = b; return rest; }
        return { ...b, note: trimmed };
      }),
    })), [setFn]);
  const updateDemand = useCallback((proc, week, val) =>
    setFn(s => withDemand(s, planYear, proc, week, val)), [setFn, planYear]);
  const setShiftMode = useCallback(m =>
    setFn(s => ({ ...s, settings: { ...s.settings, shiftMode: m } })), [setFn]);
  const setStartWeek = useCallback(w =>
    setFn(s => ({
      ...s,
      settings: {
        ...s.settings,
        startWeek: Math.max(1, Math.min(52 - s.settings.visibleWeeks + 1, w)),
      },
    })), [setFn]);

  /* ── Operator management ────────────────────────────────────────────────── */
  const addOperator = useCallback((name, shift) => {
    const op = { id: uid(), name, shift, active: true, certifications: [] };
    setFn(s => ({ ...s, operators: [...s.operators, op] }));
    flash(t('{name} added', { name }));
  }, [setFn, flash, t]);
  const removeOperators = useCallback(ids => {
    const gone = new Set(ids);
    setFn(s => ({ ...s, operators: s.operators.filter(o => !gone.has(o.id)), vacationBlocks: s.vacationBlocks.filter(b => !gone.has(b.operatorId)) }));
    flash(t('{n} placeholders removed', { n: gone.size }));
  }, [setFn, flash, t]);
  const removeOperator = useCallback(id => {
    setFn(s => ({
      ...s,
      operators: s.operators.filter(o => o.id !== id),
      vacationBlocks: s.vacationBlocks.filter(b => b.operatorId !== id),
    }));
  }, [setFn]);

  /* ── CSV import ─────────────────────────────────────────────────────────── */
  const handleCSVImport = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.csv';
    input.onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        const { operators: parsed, error, warnings } = parseCSV(ev.target.result, t);
        if (error) { flash(error); return; }
        const { operators: merged, added, updated } = mergeOperators(operators, parsed);
        update({ operators: merged });
        const firstWarning = warnings && warnings.length ? ` • ${warnings[0]}` : '';
        const more = warnings && warnings.length > 1 ? ` ${t('(+{n} more)', { n: warnings.length - 1 })}` : '';
        flash(`${t('{added} imported, {updated} updated', { added, updated })}${firstWarning}${more}`);
      };
      reader.readAsText(file);
    };
    input.click();
  }, [operators, update, flash, t]);
  const handleCSVExport = useCallback(() => {
    downloadOperatorsCSV(operators);
    flash(t('People list downloaded'));
  }, [operators, flash, t]);

  const handleSave = useCallback(() => { saveState(state); flash(t('Saved')); }, [state, flash, t]);
  // With shared leave, a copy that leaves this page (backup file, share link)
  // carries the current leave as plain week blocks, never a link to live data.
  const portable = useMemo(() => (shared
    ? { ...state, vacationBlocks: sharedBlocks.map(b => ({ ...b, leaveId: undefined, personId: undefined })), settings: { ...state.settings, leaveStore: undefined } }
    : state), [shared, state, sharedBlocks]);
  const handleExport = useCallback(() => { exportJSON(portable); flash(t('Backup file downloaded')); }, [portable, flash, t]);
  const handleImport = useCallback(async () => {
    const data = await importJSON();
    if (!data) return;
    // No Undo button on these messages: it would undo whatever was changed
    // last, which may no longer be this. Undo in the top bar says what it does.
    if (shared) {
      // The shared leave record is the team's live data, with its own change
      // log; a file never overwrites it. People, demand and settings come back.
      setFn(s => ({ ...data, vacationBlocks: [], legacyVacationBlocks: s.legacyVacationBlocks, settings: { ...data.settings, leaveStore: 'shared' } }));
      flash(t('Backup file imported. Leave is kept as it is in the shared record.'));
      return;
    }
    setFn(() => data); flash(t('Backup file imported'));
  }, [shared, setFn, flash, t]);
  const handleReset = useCallback(() => {
    setConfirmReset(false);
    clearState();
    setFn(s => (s.settings?.leaveStore === 'shared'
      // Leave lives in the shared record now; a reset never brings back old blocks.
      ? { operators: seedOperators, vacationBlocks: [], demand: buildDefaultDemand(), settings: { ...defaultSettings, leaveStore: 'shared' } }
      : { operators: seedOperators, vacationBlocks: seedVacationBlocks, demand: buildDefaultDemand(), settings: defaultSettings }));
    flash(t('Reset to the example plan'));
  }, [setFn, flash, t]);
  const handleShare = useCallback(async () => {
    const link = buildShareLink(portable);
    const ok = await copyToClipboard(link);
    flash(ok ? t('Link copied') : t('The link could not be copied'));
  }, [portable, flash, t]);

  /* ── Render ─────────────────────────────────────────────────────────────── */
  return (
    <div className="wf-page overflow-hidden">

      {/* ── Top Bar ──────────────────────────────────────────────────────── */}
      <TopBar
        shiftMode={shiftMode} onShiftModeChange={setShiftMode}
        onImportCSV={handleCSVImport} onExportCSV={handleCSVExport} onSave={handleSave}
        onExportJSON={handleExport} onImportJSON={handleImport}
        onReset={() => setConfirmReset(true)}
        onShare={handleShare}
        onUndo={undo} onRedo={redo}
        canUndo={canUndo} canRedo={canRedo}
      />

      {canMoveLeave && (
        <div className="wf-banner no-print" role="note">
          <span>{t('Test: move this plan’s leave into the record the Schedule uses, so both show the same leave.')}</span>
          <button type="button" className="wf-chip" onClick={() => setConfirmMove(true)}>{t('Move leave')}</button>
        </div>
      )}

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Operator Panel */}
        <OperatorPanel
          operators={operators} onUpdateOperator={updateOp} labels={labels}
          showMgmt={showOperatorMgmt}
          onToggleMgmt={() => setShowOperatorMgmt(p => !p)}
          onAddOperator={addOperator} onRemoveOperator={removeOperator} onRemoveOperators={removeOperators}
          people={people} onLinkOperator={linkOp}
          onDownloadTemplate={downloadCSVTemplate}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(p => !p)}
        />

        {/* Center: Calendar (handles both zoom levels internally) */}
        <CalendarGrid
          operators={operators} vacationBlocks={yearBlocks} groupLabels={labels.group}
          demand={yearDemand} settings={settings} weeks={weeks}
          planYear={planYear} onPlanYear={setPlanYear}
          holidayMap={holidayMap}
          onAddBlock={sharedEdit?.add || addBlock} onUpdateBlock={sharedEdit?.update || updateBlock}
          onDeleteBlock={sharedEdit?.remove || deleteBlock} onSetBlockStatus={sharedEdit?.status || setBlockStatus}
          onSetBlockDayStatus={sharedEdit?.dayStatus || setBlockDayStatus} onClearBlockDayStatus={sharedEdit?.clearDay || clearBlockDayStatus}
          onRemoveBlockDay={sharedEdit?.removeDay || removeBlockDay}
          onSetBlockNote={sharedEdit?.note || setBlockNote}
          setStartWeek={setStartWeek}
          showDemand={showDemand}
          onToggleDemand={() => setShowDemand(p => !p)}
          updateDemand={updateDemand}
          zoom={zoom}
          onZoomChange={setZoom}
        />
      </div>

      {confirmMove && (
        <Confirm title={t('Move leave to the shared record?')} confirmLabel={t('Move leave')}
          body={t('Each leave block of a linked operator becomes dated leave on that person’s working days, keeping its status. Vacations and the Schedule then show and edit the same leave. Blocks of unlinked operators are kept aside.')}
          onConfirm={moveLeave} onCancel={() => setConfirmMove(false)} />
      )}
      {confirmReset && (
        <Confirm danger title={t('Reset the vacation plan?')} confirmLabel={t('Reset')}
          body={t('Operators, vacation blocks and demand go back to the example plan. You can undo this until you leave the page.')}
          onConfirm={handleReset} onCancel={() => setConfirmReset(false)} />
      )}
    </div>
  );
}
