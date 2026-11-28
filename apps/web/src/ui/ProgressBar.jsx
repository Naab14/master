/* Accessible progress bar with semantic tone fill and tabular readout. */
export default function ProgressBar({ value = 0, max = 100, tone = 'primary', label, showValue = false, className = '' }) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));
  return (
    <div className={`ui-progress-wrap ${className}`.trim()}>
      <div
        className="ui-progress"
        role="progressbar"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={`ui-progress__fill ui-progress__fill--${tone}`} style={{ width: `${pct}%` }} />
      </div>
      {showValue && <span className="ui-progress__val">{pct}%</span>}
    </div>
  );
}
