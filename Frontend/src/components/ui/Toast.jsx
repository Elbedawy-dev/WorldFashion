import { create } from 'zustand';
import { translateError } from '../../i18n';
import { cn } from '../../utils/cn';
import { Icon } from './Icon';

let nextToastId = 1;

export const useToastStore = create((set) => ({
  toasts: [],
  push: ({ type = 'info', title, message, duration = 4000 }) => {
    const id = nextToastId++;
    set((state) => ({
      toasts: [...state.toasts, { id, type, title, message }],
    }));
    if (duration > 0 && typeof window !== 'undefined') {
      window.setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((item) => item.id !== id),
        }));
      }, duration);
    }
    return id;
  },
  dismiss: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((item) => item.id !== id),
    })),
}));

export const toast = {
  success: (message, title) =>
    useToastStore.getState().push({ type: 'success', title, message }),
  error: (message, title) =>
    useToastStore.getState().push({ type: 'error', title, message }),
  warning: (message, title) =>
    useToastStore.getState().push({ type: 'warning', title, message }),
  info: (message, title) =>
    useToastStore.getState().push({ type: 'info', title, message }),
  apiError: (err, title) =>
    useToastStore.getState().push({
      type: 'error',
      title,
      message: translateError(err?.code),
    }),
};

const TOAST_STYLES = {
  success: {
    icon: 'check_circle',
    bar: 'border-s-4 border-s-success',
    iconColor: 'text-success',
  },
  error: {
    icon: 'error',
    bar: 'border-s-4 border-s-error',
    iconColor: 'text-error',
  },
  warning: {
    icon: 'warning',
    bar: 'border-s-4 border-s-secondary-container',
    iconColor: 'text-secondary-container',
  },
  info: {
    icon: 'info',
    bar: 'border-s-4 border-s-primary-container',
    iconColor: 'text-primary-container',
  },
};

export function ToastViewport() {
  const { toasts, dismiss } = useToastStore();

  if (!toasts.length) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 end-4 z-[9999] flex flex-col gap-2.5 w-[min(24rem,calc(100dvw-2rem))] pointer-events-none"
    >
      {toasts.map((item) => {
        const meta = TOAST_STYLES[item.type] || TOAST_STYLES.info;
        return (
          <div
            key={item.id}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-md bg-surface-container-lowest p-4 shadow-level-3 border border-outline-variant/40 text-start',
              meta.bar
            )}
          >
            <Icon
              name={meta.icon}
              filled
              size={20}
              mirrorInRtl={false}
              className={cn('mt-0.5', meta.iconColor)}
            />
            <div className="flex-1 min-w-0">
              {item.title && (
                <div className="text-label-lg font-bold text-on-surface">
                  {item.title}
                </div>
              )}
              {item.message && (
                <div className="text-body-sm text-on-surface-variant">
                  {item.message}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="text-outline hover:text-on-surface rounded p-0.5"
            >
              <Icon name="close" size={18} mirrorInRtl={false} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default ToastViewport;
