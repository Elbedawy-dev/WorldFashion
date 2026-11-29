import { cn } from '../../utils/cn';
import { Icon } from './Icon';

export function EmptyState({
  icon = 'inbox',
  title,
  description,
  action,
  compact = false,
  className,
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-lg border border-dashed border-outline-variant/60 bg-surface-container-lowest',
        compact ? 'px-4 py-8' : 'px-6 py-12',
        className
      )}
    >
      <div className="h-14 w-14 rounded-full bg-surface-container flex items-center justify-center text-primary-container mb-4">
        <Icon name={icon} size={28} mirrorInRtl={false} />
      </div>
      {title && (
        <h3 className="text-headline-sm font-bold text-primary-container">
          {title}
        </h3>
      )}
      {description && (
        <p className="mt-1.5 max-w-md text-body-md text-on-surface-variant">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export default EmptyState;
