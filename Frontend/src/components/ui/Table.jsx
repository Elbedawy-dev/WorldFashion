import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';
import { SkeletonTable } from './Skeleton';
import { EmptyState } from './EmptyState';

export function Table({
  columns = [],
  data = [],
  rowKey = 'id',
  caption,
  loading = false,
  emptyTitle,
  emptyDescription,
  emptyAction,
  stackedOnMobile = true,
  onRowClick,
  className,
}) {
  const { t } = useTranslation('common');

  const getKey = (row, idx) => {
    if (typeof rowKey === 'function') return rowKey(row, idx);
    return row?.[rowKey] ?? row?._id ?? idx;
  };

  if (loading) {
    return <SkeletonTable rows={4} columns={Math.min(columns.length || 4, 5)} />;
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon="inbox"
        title={emptyTitle || t('empty.noData')}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className={cn('wf-table-region w-full', className)}>
      {/* Stacked Cards Mode for Small Screens (< 768px) */}
      {stackedOnMobile && (
        <div className="flex flex-col gap-3 md:hidden">
          {data.map((row, rowIdx) => {
            const key = getKey(row, rowIdx);
            const [primaryCol, ...restCols] = columns;

            return (
              <div
                key={key}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'rounded-lg bg-surface-container-lowest border border-outline-variant/40 p-4 shadow-level-1 flex flex-col gap-2.5 text-start',
                  onRowClick &&
                    'cursor-pointer hover:border-primary-container/40 transition-colors'
                )}
              >
                {primaryCol && (
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant/25">
                    <span className="text-label-md text-on-surface-variant">
                      {primaryCol.header}
                    </span>
                    <div className="text-label-lg font-bold text-primary-container">
                      {primaryCol.render
                        ? primaryCol.render(row, rowIdx)
                        : row[primaryCol.key]}
                    </div>
                  </div>
                )}

                {restCols.map((col) => (
                  <div
                    key={col.key}
                    className="flex items-start justify-between gap-3 text-body-sm"
                  >
                    <span className="text-on-surface-variant font-medium shrink-0">
                      {col.header}
                    </span>
                    <div className="text-on-surface font-medium text-end min-w-0">
                      {col.render ? col.render(row, rowIdx) : row[col.key]}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Semantic Sticky-Header Table */}
      <div
        tabIndex={0}
        role="region"
        aria-label={caption || 'Data table'}
        className={cn(
          'w-full overflow-x-auto rounded-lg border border-outline-variant/40 bg-surface-container-lowest shadow-level-1',
          stackedOnMobile && 'hidden md:block'
        )}
      >
        <table className="w-full border-collapse text-start">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="sticky top-0 z-10 bg-surface-container-low border-b border-outline-variant/40">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    'py-3.5 px-4 text-label-md font-semibold text-on-surface-variant whitespace-nowrap',
                    col.align === 'end'
                      ? 'text-end'
                      : col.align === 'center'
                        ? 'text-center'
                        : 'text-start',
                    col.headerClassName
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/25 text-body-md">
            {data.map((row, rowIdx) => {
              const key = getKey(row, rowIdx);
              return (
                <tr
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'hover:bg-surface-container-low/50 transition-colors',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {columns.map((col, colIdx) => {
                    const CellTag = colIdx === 0 && col.isRowHeader ? 'th' : 'td';
                    return (
                      <CellTag
                        key={col.key}
                        scope={CellTag === 'th' ? 'row' : undefined}
                        className={cn(
                          'py-3.5 px-4 text-on-surface align-middle',
                          col.align === 'end'
                            ? 'text-end'
                            : col.align === 'center'
                              ? 'text-center'
                              : 'text-start',
                          col.numeric && 'tabular-nums',
                          col.className
                        )}
                      >
                        {col.render ? col.render(row, rowIdx) : row[col.key]}
                      </CellTag>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Table;
