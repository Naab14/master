import { ChevronRight } from 'lucide-react';
import { usePref } from '../workforce/prefs';

/** Collapsible section that remembers whether it is open. */
export default function Collapsible({ id, title, children, defaultOpen = true, right, className = '' }) {
  const [pref, setPref] = usePref(`collapse-${id}`, { open: defaultOpen });
  return (
    <section className={`rounded-panel border border-line bg-panel ${className}`.trim()}>
      <div className="flex items-center gap-2 px-3 py-2">
        <button
          type="button"
          className="ui-focus flex min-h-[36px] flex-1 items-center gap-2 rounded-control px-1 text-left text-sm font-semibold text-ink"
          aria-expanded={pref.open}
          onClick={() => setPref({ open: !pref.open })}
        >
          <ChevronRight
            size={15}
            strokeWidth={2}
            aria-hidden="true"
            className="wf-chevron shrink-0 text-ink-3"
            data-open={pref.open}
          />
          <span className="truncate">{title}</span>
        </button>
        {right}
      </div>
      {/* Height animates open and shut; closed content is out of reach of
          keyboard and screen readers. */}
      <div className="wf-collapse" data-open={pref.open} inert={!pref.open}>
        <div>
          <div className="border-t border-line p-3">{children}</div>
        </div>
      </div>
    </section>
  );
}
