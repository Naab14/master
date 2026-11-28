import { useId, useRef } from 'react';
import { m as Motion, useReducedMotion } from 'motion/react';
import { SPRING_SNAPPY } from './motion';

/* Segmented control: one choice out of a few (Table | Kanban). A radio group:
 * Tab enters it, arrow keys move between options, and the active pill glides
 * smoothly between segments (instant under reduced motion). */
export default function Segmented({ options, value, onChange, label, className = '' }) {
  const refs = useRef([]);
  const groupId = useId();
  const prefersReduced = useReducedMotion();
  const index = Math.max(0, options.findIndex(o => o.value === value));

  const onKeyDown = e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let next;
    if (step) next = (index + step + options.length) % options.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = options.length - 1;
    else return;
    e.preventDefault();
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={label} className={`ui-seg ${className}`.trim()} onKeyDown={onKeyDown}>
      {options.map((o, i) => {
        const selected = i === index;
        return (
          <button
            key={o.value}
            ref={el => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
          >
            {selected && (
              <Motion.span
                layoutId={`ui-seg-${groupId}`}
                className="ui-seg__thumb"
                transition={prefersReduced ? { duration: 0 } : SPRING_SNAPPY}
                aria-hidden="true"
              />
            )}
            <span className="ui-seg__label">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
