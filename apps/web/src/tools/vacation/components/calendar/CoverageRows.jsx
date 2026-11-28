import { useState, useMemo } from 'react';
import { PROCESSES } from '../../data';
import { getAllCoverageForWeek } from '../../coverage';
import { CELL_W, CELL_H, LABEL_W } from './constants';
import { useI18n } from '../../../../i18n';

function CoverageTooltip({ coverageData, week, process, holidayMap, style }) {
  const { t } = useI18n();
  if (!coverageData) return null;
  const { covered, required, operatorsIn, operatorsOut, isHoliday } = coverageData;
  const holidayNames = holidayMap?.[week]?.holidays?.map(h => h.name) || [];
  return (
    <div className="coverage-tooltip" style={style} role="tooltip">
      <div className="mb-1 font-semibold">{process} — {t('w.{n}', { n: week })}</div>
      {isHoliday && <div className="mb-1 text-xs" style={{ color: 'var(--holiday-ink)' }}>★ {holidayNames.join(', ')}</div>}
      <div className="mb-1 font-mono text-xs tabular-nums">{t('{covered} of {required} available', { covered, required })}</div>
      {operatorsIn.length > 0 && (
        <div className="mb-1">
          <span className="font-medium text-ok-fg">{t('In')}:</span>
          {operatorsIn.map(o => <div key={o.id} className="ml-2">{o.name}</div>)}
        </div>
      )}
      {operatorsOut.length > 0 && (
        <div>
          <span className="font-medium text-bad-fg">{t('Away')}:</span>
          {operatorsOut.map(o => <div key={o.id} className="ml-2">{o.name}</div>)}
        </div>
      )}
    </div>
  );
}

const colorMap = {
  green: 'var(--ok-fg)',
  yellow: 'var(--warn-fg)',
  red: 'var(--bad-fg)',
};
const bgMap = {
  green: 'var(--ok-bg)',
  yellow: 'var(--warn-bg)',
  red: 'var(--bad-bg)',
};
const markMap = {
  green: '✓',
  yellow: '!',
  red: '×',
};

export default function CoverageRows({ operators, vacationBlocks, demand, weeks, shiftMode, shiftFilter, holidayMap, label, cellWidth }) {
  const { t } = useI18n();
  const [tooltip, setTooltip] = useState(null);
  const w = cellWidth ?? CELL_W;

  const coverageByWeek = useMemo(() => {
    const map = {};
    for (const wk of weeks) {
      map[wk] = getAllCoverageForWeek(operators, vacationBlocks, demand, wk, shiftMode, shiftFilter, holidayMap);
    }
    return map;
  }, [operators, vacationBlocks, demand, weeks, shiftMode, shiftFilter, holidayMap]);

  const placeTooltip = (el, proc, wk, cov) => {
    const rect = el.getBoundingClientRect();
    const x = Math.max(8, rect.right + 6 + 220 > window.innerWidth ? rect.left - 226 : rect.right + 6);
    const y = Math.max(8, Math.min(rect.top, window.innerHeight - 210));
    setTooltip({ proc, week: wk, cov, x, y });
  };

  return (
    <>
      <div
        className="flex items-center px-2 text-xs font-semibold uppercase tracking-wider"
        style={{ height: 24, background: 'var(--surface-soft)', color: 'var(--ink-3)', borderBottom: '1px solid var(--line)' }}
      >
        <div style={{ width: LABEL_W, minWidth: LABEL_W }}>{label}</div>
      </div>
      {PROCESSES.map(proc => (
        <div key={proc} className="flex" style={{ height: CELL_H, borderBottom: '1px solid var(--line)' }}>
          <div
            className="sticky left-0 z-10 flex items-center truncate px-2 text-xs font-medium"
            style={{ width: LABEL_W, minWidth: LABEL_W, background: 'var(--surface-ground)', borderRight: '1px solid var(--line)', color: 'var(--ink-2)' }}
          >
            {proc}
          </div>
          {weeks.map(wk => {
            const cov = coverageByWeek[wk]?.[proc];
            if (!cov) return null;
            const active = tooltip?.proc === proc && tooltip?.week === wk;
            return (
              <div
                key={wk}
                className="ui-focus relative flex items-center justify-center gap-0.5 font-mono text-xs font-semibold tabular-nums"
                style={{
                  width: w,
                  minWidth: w,
                  height: CELL_H,
                  borderRight: '1px solid var(--line)',
                  color: colorMap[cov.level],
                  background: cov.level !== 'green' ? bgMap[cov.level] : 'transparent',
                  cursor: 'pointer',
                }}
                tabIndex={0}
                role="button"
                aria-label={`${proc} ${t('w.{n}', { n: wk })}: ${cov.covered}/${cov.required}`}
                onClick={e => {
                  if (active) setTooltip(null);
                  else placeTooltip(e.currentTarget, proc, wk, cov);
                }}
                onPointerEnter={e => {
                  if (e.pointerType !== 'touch') placeTooltip(e.currentTarget, proc, wk, cov);
                }}
                onPointerLeave={e => {
                  if (e.pointerType !== 'touch') setTooltip(null);
                }}
                onFocus={e => placeTooltip(e.currentTarget, proc, wk, cov)}
                onBlur={() => setTooltip(null)}
              >
                <span aria-hidden="true" className="text-[10px]">{markMap[cov.level]}</span>
                <span>{cov.covered}/{cov.required}</span>
                {cov.isHoliday && <span className="absolute right-0.5 top-0 text-[8px]" style={{ color: 'var(--holiday-ink)' }}>★</span>}
              </div>
            );
          })}
        </div>
      ))}
      {tooltip && (
        <CoverageTooltip
          coverageData={tooltip.cov}
          week={tooltip.week}
          process={tooltip.proc}
          holidayMap={holidayMap}
          style={{ position: 'fixed', left: tooltip.x, top: tooltip.y }}
        />
      )}
    </>
  );
}
