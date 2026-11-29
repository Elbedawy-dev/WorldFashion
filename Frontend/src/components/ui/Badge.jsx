import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';

const BADGE_VARIANTS = {
  neutral: 'bg-surface-container-high text-on-surface-variant',
  primary: 'bg-primary-fixed text-on-primary-fixed',
  accent: 'bg-secondary-fixed text-on-secondary-fixed',
  solidAccent: 'bg-secondary-container text-on-secondary',
  success: 'bg-success-container text-success',
  warning: 'bg-warning-container text-warning',
  danger: 'bg-error-container text-on-error-container',
  outline: 'bg-transparent border border-outline-variant text-on-surface-variant',
};

const DOT_COLORS = {
  neutral: 'bg-outline',
  primary: 'bg-primary-container',
  accent: 'bg-secondary-container',
  solidAccent: 'bg-on-secondary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-error',
  outline: 'bg-outline',
};

export function Badge({
  variant = 'neutral',
  size = 'md',
  dot = false,
  className,
  children,
  ...props
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap',
        size === 'sm' ? 'px-2 py-0.5 text-label-sm' : 'px-2.5 py-1 text-label-md',
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral,
        className
      )}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn(
            'h-1.5 w-1.5 rounded-full shrink-0',
            DOT_COLORS[variant] || DOT_COLORS.neutral
          )}
        />
      )}
      {children}
    </span>
  );
}

const STATUS_TO_VARIANT = {
  awaiting_payment: 'warning',
  placed: 'accent',
  ready: 'primary',
  out_for_delivery: 'accent',
  completed: 'success',
  cancelled: 'danger',
  draft: 'neutral',
  published: 'success',
  archived: 'neutral',
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  suspended: 'danger',
  closed: 'neutral',
  open: 'warning',
  resolved: 'success',
  received: 'success',
  active: 'success',
  inactive: 'neutral',
};

export function StatusPill({ status, label, size = 'md', className }) {
  const { t } = useTranslation('common');
  const normalized = String(status || '').toLowerCase();
  const variant = STATUS_TO_VARIANT[normalized] || 'neutral';
  const translatedLabel =
    label || t(`statuses.${normalized}`, { defaultValue: status || '—' });

  return (
    <Badge variant={variant} size={size} dot className={className}>
      {translatedLabel}
    </Badge>
  );
}

export default Badge;
