import { cn } from '../../utils/cn';

export function Skeleton({ variant = 'rect', className, ...props }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-surface-container-high',
        variant === 'circle'
          ? 'rounded-full'
          : variant === 'text'
            ? 'h-4 rounded'
            : 'rounded-md',
        className
      )}
      {...props}
    />
  );
}

export function SkeletonCard({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'rounded-lg bg-surface-container-lowest border border-outline-variant/40 p-4 shadow-level-1 flex flex-col gap-3',
        className
      )}
    >
      <Skeleton className="aspect-[3/4] w-full rounded-md" />
      <Skeleton variant="text" className="w-1/3" />
      <Skeleton variant="text" className="w-3/4 h-5" />
      <Skeleton variant="text" className="w-1/2 h-5" />
      <Skeleton className="h-10 w-full mt-1" />
    </div>
  );
}

export function SkeletonTable({ rows = 4, columns = 4 }) {
  return (
    <div
      aria-hidden="true"
      className="rounded-lg border border-outline-variant/40 bg-surface-container-lowest p-4 shadow-level-1 flex flex-col gap-3"
    >
      <div className="grid gap-3 pb-2 border-b border-outline-variant/30" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: columns }).map((_, idx) => (
          <Skeleton key={idx} variant="text" className="h-4 w-2/3" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className="grid gap-3 py-2"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }).map((__, colIdx) => (
            <Skeleton key={colIdx} variant="text" className="h-5 w-4/5" />
          ))}
        </div>
      ))}
    </div>
  );
}

export default Skeleton;
