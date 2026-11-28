import { useRef } from 'react';
import * as AlertDialog from 'radix-ui/alert-dialog';
import { m as Motion, useReducedMotion } from 'motion/react';
import { useI18n } from '../i18n';
import Button from './Button';
import { SPRING_SNAPPY, TWEEN_FAST } from './motion';

/**
 * Confirmation modal built on Radix AlertDialog.
 * When `danger` is true, focus lands on Cancel so accidental Enter never
 * confirms a destructive action.
 */
export default function ConfirmDialog({
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
  danger = false,
}) {
  const { t } = useI18n();
  const prefersReduced = useReducedMotion();
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);

  const handleOpenChange = open => {
    if (!open) onCancel?.();
  };

  return (
    <AlertDialog.Root open onOpenChange={handleOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay asChild>
          <Motion.div
            className="ui-dialog-overlay"
            initial={{ opacity: prefersReduced ? 1 : 0 }}
            animate={{ opacity: 1 }}
            transition={prefersReduced ? { duration: 0 } : TWEEN_FAST}
            onClick={onCancel}
          />
        </AlertDialog.Overlay>
        <AlertDialog.Content
          asChild
          onOpenAutoFocus={e => {
            e.preventDefault();
            (danger ? cancelRef : confirmRef).current?.focus();
          }}
        >
          <Motion.div
            className="ui-dialog"
            initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={prefersReduced ? { duration: 0 } : SPRING_SNAPPY}
          >
            <AlertDialog.Title className="t-section">{title}</AlertDialog.Title>
            <AlertDialog.Description asChild>
              <div className="mt-2 text-sm text-ink-2">{body}</div>
            </AlertDialog.Description>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <Button ref={cancelRef} onClick={onCancel}>
                  {t('Cancel')}
                </Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <Button
                  ref={confirmRef}
                  variant={danger ? 'danger' : 'primary'}
                  onClick={onConfirm}
                >
                  {confirmLabel}
                </Button>
              </AlertDialog.Action>
            </div>
          </Motion.div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
