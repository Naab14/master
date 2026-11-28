import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { ToastContext } from './toast-context';
import { useI18n } from '../i18n';

const DURATION = 5000;

/* Short messages at the bottom of the screen, read out by screen readers.
 * A toast with an action (Undo) stays for DURATION, then closes itself;
 * hovering or focusing it keeps it open. */
export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback(id => setToasts(list => list.filter(t => t.id !== id)), []);
  const toast = useCallback((message, { action } = {}) => {
    const id = nextId.current++;
    setToasts(list => [...list.slice(-2), { id, message, action }]);
    return id;
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="ui-toasts" role="status" aria-live="polite">
        {toasts.map(item => <ToastItem key={item.id} toast={item} onDismiss={dismiss} />)}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onDismiss }) {
  const { t } = useI18n();
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const leave = useCallback(() => {
    setLeaving(true);
    setTimeout(() => onDismiss(toast.id), 160);
  }, [onDismiss, toast.id]);

  useEffect(() => {
    if (paused || leaving) return undefined;
    const timer = setTimeout(leave, DURATION);
    return () => clearTimeout(timer);
  }, [paused, leaving, leave]);

  const pause = () => setPaused(true);
  const resume = () => setPaused(false);
  return (
    <div
      className="ui-toast"
      data-leaving={leaving || undefined}
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
    >
      <span>{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          className="ui-toast__btn"
          onClick={() => { toast.action.onClick(); leave(); }}
        >
          {toast.action.label}
        </button>
      )}
      <button
        type="button"
        className="ui-toast__btn ui-toast__close"
        aria-label={t('Dismiss')}
        onClick={leave}
      >
        <X size={15} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
