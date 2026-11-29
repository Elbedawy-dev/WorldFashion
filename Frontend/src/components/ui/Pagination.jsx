import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';
import { formatNumber } from '../../utils/format';
import { Icon } from './Icon';

function buildPageRange(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  if (current > 3) pages.push('ellipsis-start');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (current < total - 2) pages.push('ellipsis-end');
  pages.push(total);
  return pages;
}

export function Pagination({
  page = 1,
  totalPages = 1,
  total,
  limit = 20,
  onPageChange,
  className,
}) {
  const { t } = useTranslation('common');
  const safePage = Math.max(1, Number(page) || 1);
  const safeTotalPages = Math.max(1, Number(totalPages) || 1);

  const from = total ? (safePage - 1) * limit + 1 : 0;
  const to = total ? Math.min(safePage * limit, total) : 0;
  const pages = buildPageRange(safePage, safeTotalPages);

  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row items-center justify-between gap-3 pt-4',
        className
      )}
    >
      <div className="text-body-sm text-on-surface-variant tabular-nums">
        {total !== undefined
          ? t('pagination.showing', {
              from: formatNumber(from),
              to: formatNumber(to),
              total: formatNumber(total),
            })
          : t('pagination.pageOf', {
              page: formatNumber(safePage),
              totalPages: formatNumber(safeTotalPages),
            })}
      </div>

      <nav
        aria-label="Pagination"
        className="inline-flex items-center gap-1.5 flex-wrap justify-center"
      >
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange?.(safePage - 1)}
          className="h-9 px-3 rounded-md bg-surface-container-lowest border border-outline-variant/50 text-label-md font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1 transition-colors"
        >
          <Icon name="chevron_left" size={18} />
          <span className="hidden sm:inline">{t('pagination.previous')}</span>
        </button>

        {pages.map((item) => {
          if (typeof item === 'string') {
            return (
              <span
                key={item}
                className="px-1.5 text-body-sm text-outline select-none"
              >
                …
              </span>
            );
          }
          const isActive = item === safePage;
          return (
            <button
              key={item}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onPageChange?.(item)}
              className={cn(
                'h-9 min-w-9 px-2.5 rounded-md text-label-md font-bold tabular-nums transition-colors',
                isActive
                  ? 'bg-primary-container text-on-primary shadow-level-1'
                  : 'bg-surface-container-lowest border border-outline-variant/50 text-on-surface hover:bg-surface-container-low'
              )}
            >
              {formatNumber(item)}
            </button>
          );
        })}

        <button
          type="button"
          disabled={safePage >= safeTotalPages}
          onClick={() => onPageChange?.(safePage + 1)}
          className="h-9 px-3 rounded-md bg-surface-container-lowest border border-outline-variant/50 text-label-md font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1 transition-colors"
        >
          <span className="hidden sm:inline">{t('pagination.next')}</span>
          <Icon name="chevron_right" size={18} />
        </button>
      </nav>
    </div>
  );
}

export default Pagination;
