/* Shared motion primitives and WAAPI micro-interactions.
 * Everything honors prefers-reduced-motion: reduce (MotionConfig reducedMotion="user"
 * handles declarative Motion transitions; imperative helpers check reducedMotion()).
 */

export const reducedMotion = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const SPRING_SNAPPY = { type: 'spring', stiffness: 520, damping: 38, mass: 0.8 };
export const SPRING_SHEET = { type: 'spring', stiffness: 460, damping: 38, mass: 0.85 };
export const TWEEN_FAST = { duration: 0.14, ease: [0.22, 1, 0.36, 1] };
export const TWEEN_BASE = { duration: 0.21, ease: [0.22, 1, 0.36, 1] };

const EASE_OUT = 'cubic-bezier(.22, 1, .36, 1)';

/** A short "landed here" pulse on an element (placement and undo feedback). */
export function pulse(el) {
  if (!el || reducedMotion() || !el.animate) return;
  el.animate(
    [
      { transform: 'scale(1.1)', boxShadow: '0 0 0 3px var(--focus)' },
      { transform: 'scale(1)', boxShadow: '0 0 0 0 transparent' },
    ],
    { duration: 360, easing: EASE_OUT },
  );
}

/** Move a floating element to a target's centre, then remove it. */
export function flyTo(el, target, { fade = false } = {}) {
  if (!el) return;
  const done = () => el.remove();
  if (!target || reducedMotion() || !el.animate) return done();
  const a = el.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const anim = el.animate(
    [
      { transform: getComputedStyle(el).transform, opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(.92)`, opacity: fade ? 0 : 0.65 },
    ],
    { duration: 180, easing: EASE_OUT, fill: 'forwards' },
  );
  anim.onfinish = done;
  anim.oncancel = done;
}
