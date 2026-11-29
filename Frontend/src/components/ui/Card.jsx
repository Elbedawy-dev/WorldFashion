import { cn } from '../../utils/cn';

export function Card({
  as: Component = 'div',
  hoverable = false,
  padding = 'md',
  className,
  children,
  ...props
}) {
  const paddingClass =
    padding === 'none'
      ? ''
      : padding === 'sm'
        ? 'p-4'
        : padding === 'lg'
          ? 'p-6 md:p-8'
          : 'p-5 md:p-6';

  return (
    <Component
      className={cn(
        'bg-surface-container-lowest rounded-lg border border-outline-variant/40 shadow-level-1',
        hoverable &&
          'transition-all duration-200 hover:shadow-level-2 hover:border-outline-variant/70',
        paddingClass,
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
}

export function CardHeader({ className, children, actions }) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-start justify-between gap-3 mb-4',
        className
      )}
    >
      <div className="min-w-0 flex-1">{children}</div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function CardTitle({ as: Component = 'h3', className, children }) {
  return (
    <Component
      className={cn(
        'text-headline-sm font-bold text-primary-container leading-snug',
        className
      )}
    >
      {children}
    </Component>
  );
}

export function CardDescription({ className, children }) {
  return (
    <p className={cn('mt-1 text-body-sm text-on-surface-variant', className)}>
      {children}
    </p>
  );
}

export function CardFooter({ className, children }) {
  return (
    <div
      className={cn(
        'mt-5 pt-4 border-t border-outline-variant/30 flex flex-wrap items-center justify-end gap-2.5',
        className
      )}
    >
      {children}
    </div>
  );
}

export default Card;
