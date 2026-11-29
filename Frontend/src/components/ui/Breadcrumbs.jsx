import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

export function Breadcrumbs({
  items = [],
  ariaLabel = 'Breadcrumbs',
  className,
}) {
  if (!items.length) return null;

  return (
    <nav aria-label={ariaLabel} className={cn('wf-breadcrumb', className)}>
      <ol className="flex flex-wrap items-center gap-2 list-none m-0 p-0 text-body-sm">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          const href = item.to || item.href || '#';

          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center">
              <Link
                to={href}
                aria-current={isLast ? 'page' : undefined}
                className={cn(
                  'rounded px-1 py-0.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container',
                  isLast
                    ? 'font-bold text-primary-container pointer-events-none'
                    : 'text-on-surface-variant underline-offset-4 hover:underline hover:text-primary-container'
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default Breadcrumbs;
