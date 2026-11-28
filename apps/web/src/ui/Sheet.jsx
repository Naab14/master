import { useCallback, useEffect, useRef, useState } from 'react';
import * as Dialog from 'radix-ui/dialog';
import { m as Motion, useDragControls, useReducedMotion } from 'motion/react';
import { Maximize2, Minimize2, X } from 'lucide-react';
import { useBreakpoint } from '../tools/vacation/hooks/useBreakpoint';
import { useI18n } from '../i18n';
import Button from './Button';
import { SPRING_SHEET, TWEEN_FAST } from './motion';

/**
 * Details sheet: a right-hand drawer on desktop (>=768px) with a fullscreen
 * toggle, and a swipe-down-to-dismiss bottom sheet on phones (<768px).
 * Built on Radix Dialog for focus trapping, Escape handling, and focus return.
 */
export default function Sheet({ title, subtitle, onClose, children, footer, wide = false }) {
  const { t } = useI18n();
  const { isMobile } = useBreakpoint();
  const prefersReduced = useReducedMotion();
  const [full, setFull] = useState(false);
  const dragControls = useDragControls();
  const openedAt = useRef(0);

  useEffect(() => {
    openedAt.current = performance.now();
  }, []);

  const handleOpenChange = useCallback(
    open => {
      if (!open) onClose?.();
    },
    [onClose],
  );

  const handleInteractOutside = useCallback(e => {
    // Ignore the tail of the tap that opened the sheet on touch screens.
    if (performance.now() - openedAt.current < 350) {
      e.preventDefault();
    }
  }, []);

  const panelTransition = prefersReduced ? { duration: 0 } : SPRING_SHEET;
  const overlayTransition = prefersReduced ? { duration: 0 } : TWEEN_FAST;

  const initialAnim = isMobile
    ? { y: prefersReduced ? 0 : '100%' }
    : { x: prefersReduced ? 0 : '100%' };

  return (
    <Dialog.Root open onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <Motion.div
            className="ui-sheet-overlay"
            initial={{ opacity: prefersReduced ? 1 : 0 }}
            animate={{ opacity: 1 }}
            transition={overlayTransition}
          />
        </Dialog.Overlay>
        <Dialog.Content
          asChild
          aria-describedby={undefined}
          onPointerDownOutside={handleInteractOutside}
        >
          <Motion.section
            className={`ui-sheet ${isMobile ? 'ui-sheet--bottom' : ''} ${full ? 'ui-sheet--full' : ''} ${wide ? 'ui-sheet--wide' : ''}`.trim()}
            initial={initialAnim}
            animate={{ x: 0, y: 0 }}
            transition={panelTransition}
            drag={isMobile && !full ? 'y' : false}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.4 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 420) onClose?.();
            }}
          >
            {isMobile && !full && (
              <div
                className="ui-sheet__grab"
                onPointerDown={e => dragControls.start(e)}
                aria-hidden="true"
              >
                <span className="ui-sheet__pill" />
              </div>
            )}

            <header
              className="ui-sheet__header"
              onPointerDown={isMobile && !full ? e => dragControls.start(e) : undefined}
            >
              <div className="min-w-0 flex-1">
                <Dialog.Title className="t-section truncate">{title}</Dialog.Title>
                {subtitle && <p className="truncate text-xs text-ink-3">{subtitle}</p>}
              </div>
              {!isMobile && (
                <Button
                  variant="ghost"
                  icon
                  className="wf-sheet__fullbtn"
                  aria-label={full ? t('Exit full screen') : t('Full screen')}
                  title={full ? t('Exit full screen') : t('Full screen')}
                  onClick={() => setFull(f => !f)}
                >
                  {full
                    ? <Minimize2 size={16} strokeWidth={1.75} aria-hidden="true" />
                    : <Maximize2 size={16} strokeWidth={1.75} aria-hidden="true" />}
                </Button>
              )}
              <Dialog.Close asChild>
                <Button variant="ghost" icon aria-label={t('Close')} title={t('Close')}>
                  <X size={17} strokeWidth={1.75} aria-hidden="true" />
                </Button>
              </Dialog.Close>
            </header>

            <div className="ui-sheet__body">{children}</div>

            {footer && <footer className="ui-sheet__footer">{footer}</footer>}
          </Motion.section>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
