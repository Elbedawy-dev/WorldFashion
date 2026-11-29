import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';
import { Icon } from './Icon';

export function Drawer({
  open = false,
  onClose,
  title,
  side = 'start',
  widthClass = 'w-[min(20rem,86dvw)]',
  footer,
  className,
  children,
}) {
  const { t } = useTranslation('common');
  const dialogRef = useRef(null);
  const sheetRef = useRef(null);
  const titleId = useId();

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

    const handleClick = (e) => {
      if (sheetRef.current && !sheetRef.current.contains(e.target)) {
        dialog.close();
      }
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('click', handleClick);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('click', handleClick);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? t('actions.openMenu') : undefined}
      className={cn(
        'fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none bg-transparent p-0 border-0',
        'open:flex',
        side === 'end' ? 'justify-end' : 'justify-start'
      )}
    >
      <div
        ref={sheetRef}
        className={cn(
          'h-[100svh] bg-surface-container-lowest text-on-surface shadow-level-3 flex flex-col overflow-hidden',
          side === 'end'
            ? 'border-s border-outline-variant/40'
            : 'border-e border-outline-variant/40',
          widthClass,
          className
        )}
      >
        <div className="flex items-center justify-between gap-3 px-5 h-16 border-b border-outline-variant/30 shrink-0">
          {title ? (
            <div
              id={titleId}
              className="text-headline-sm font-bold text-primary-container truncate"
            >
              {title}
            </div>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={t('actions.closeMenu')}
            className="h-9 w-9 rounded-md inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
          >
            <Icon name="close" size={20} mirrorInRtl={false} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 text-start">{children}</div>

        {footer && (
          <div className="p-4 border-t border-outline-variant/30 bg-surface-container-low/60 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}

export default Drawer;
