import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';
import { Icon } from './Icon';

const SIZE_MAP = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  open = false,
  onClose,
  title,
  description,
  size = 'md',
  closeOnBackdrop = true,
  footer,
  className,
  children,
}) {
  const { t } = useTranslation('common');
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose?.();
    };

    dialog.addEventListener('close', handleClose);

    // Fallback for browsers without native <dialog closedby="any"> support
    let handleBackdropClick = null;
    if (
      closeOnBackdrop &&
      typeof HTMLDialogElement !== 'undefined' &&
      !('closedBy' in HTMLDialogElement.prototype)
    ) {
      handleBackdropClick = (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const isInside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!isInside) {
          dialog.close();
        }
      };
      dialog.addEventListener('click', handleBackdropClick);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (handleBackdropClick) {
        dialog.removeEventListener('click', handleBackdropClick);
      }
    };
  }, [closeOnBackdrop, onClose]);

  return (
    <dialog
      ref={dialogRef}
      closedby={closeOnBackdrop ? 'any' : 'closerequest'}
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descId : undefined}
      className={cn(
        'w-[calc(100%-2rem)] rounded-lg bg-surface-container-lowest p-0 text-on-surface shadow-level-3 border border-outline-variant/40',
        'm-auto open:flex open:flex-col max-h-[calc(100dvh-2rem)]',
        SIZE_MAP[size] || SIZE_MAP.md,
        className
      )}
    >
      {(title || onClose) && (
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-outline-variant/30 shrink-0">
          <div className="text-start">
            {title && (
              <h1
                id={titleId}
                className="text-headline-sm font-bold text-primary-container"
              >
                {title}
              </h1>
            )}
            {description && (
              <p id={descId} className="mt-1 text-body-sm text-on-surface-variant">
                {description}
              </p>
            )}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label={t('actions.close')}
              className="h-9 w-9 rounded-md inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors shrink-0"
            >
              <Icon name="close" size={20} mirrorInRtl={false} />
            </button>
          )}
        </div>
      )}

      <div className="px-6 py-5 overflow-y-auto text-start flex-1">{children}</div>

      {footer && (
        <div className="px-6 py-4 border-t border-outline-variant/30 bg-surface-container-low/50 rounded-b-lg flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          {footer}
        </div>
      )}
    </dialog>
  );
}

export default Modal;
