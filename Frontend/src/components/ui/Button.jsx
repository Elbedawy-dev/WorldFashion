import { forwardRef } from 'react';
import { cn } from '../../utils/cn';
import { Icon } from './Icon';

const VARIANT_CLASSES = {
  primary:
    'bg-primary-container text-on-primary hover:bg-primary shadow-level-1 active:scale-[0.99]',
  accent:
    'bg-secondary-container text-on-secondary hover:bg-secondary shadow-level-1 active:scale-[0.99]',
  secondary:
    'bg-surface-container-lowest text-primary-container border border-outline-variant/60 hover:bg-surface-container-low active:scale-[0.99]',
  outline:
    'bg-transparent text-primary-container border-[1.5px] border-primary-container hover:bg-primary-container/5 active:scale-[0.99]',
  tonal:
    'bg-surface-container text-primary-container hover:bg-surface-container-high active:scale-[0.99]',
  ghost:
    'bg-transparent text-on-surface-variant hover:bg-surface-container hover:text-on-surface',
  danger:
    'bg-error text-on-error hover:opacity-95 shadow-level-1 active:scale-[0.99]',
  'danger-tonal':
    'bg-error-container text-on-error-container hover:bg-error-container/80 active:scale-[0.99]',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3.5 text-label-md gap-1.5 rounded-md',
  md: 'h-11 px-5 text-label-lg gap-2 rounded-md',
  lg: 'h-12 px-7 text-body-lg font-semibold gap-2.5 rounded-md',
  icon: 'h-10 w-10 p-0 rounded-md',
};

export const Button = forwardRef(function Button(
  {
    as: Component = 'button',
    type = 'button',
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    fullWidth = false,
    startIcon,
    endIcon,
    className,
    children,
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;

  return (
    <Component
      ref={ref}
      type={Component === 'button' ? type : undefined}
      disabled={Component === 'button' ? isDisabled : undefined}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center font-semibold whitespace-nowrap transition-all duration-150 select-none',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container',
        'disabled:opacity-50 disabled:pointer-events-none',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {loading ? (
        <Icon
          name="progress_activity"
          size={18}
          mirrorInRtl={false}
          className="animate-spin"
        />
      ) : (
        startIcon && (
          <span className="inline-flex items-center shrink-0">
            {typeof startIcon === 'string' ? (
              <Icon name={startIcon} size={size === 'sm' ? 16 : 19} />
            ) : (
              startIcon
            )}
          </span>
        )
      )}
      {children && <span>{children}</span>}
      {!loading && endIcon && (
        <span className="inline-flex items-center shrink-0">
          {typeof endIcon === 'string' ? (
            <Icon name={endIcon} size={size === 'sm' ? 16 : 19} />
          ) : (
            endIcon
          )}
        </span>
      )}
    </Component>
  );
});

export default Button;
