import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';
import { formatMoneyAmount, formatNumber } from '../../utils/format';
import { Badge } from './Badge';

export function getCreditThresholdState(percentage) {
  if (percentage >= 100) {
    return {
      level: 'blocked',
      barClass: 'bg-error',
      badgeVariant: 'danger',
      i18nKey: 'creditGauge.blocked',
    };
  }
  if (percentage >= 90) {
    return {
      level: 'danger',
      barClass: 'bg-error',
      badgeVariant: 'danger',
      i18nKey: 'creditGauge.danger',
    };
  }
  if (percentage >= 70) {
    return {
      level: 'warning',
      barClass: 'bg-secondary-container',
      badgeVariant: 'accent',
      i18nKey: 'creditGauge.warning',
    };
  }
  return {
    level: 'safe',
    barClass: 'bg-success',
    badgeVariant: 'success',
    i18nKey: 'creditGauge.safe',
  };
}

export function ProgressBar({
  value = 0,
  max = 100,
  variant = 'default', // 'default' | 'credit'
  label,
  showPercentage = true,
  showThresholds = false,
  className,
}) {
  const { t } = useTranslation('common');
  const safeMax = Number(max) > 0 ? Number(max) : 100;
  const safeVal = Math.max(0, Number(value) || 0);
  const rawPct = (safeVal / safeMax) * 100;
  const clampedPct = Math.min(100, Math.max(0, rawPct));

  const isCredit = variant === 'credit';
  const creditState = isCredit ? getCreditThresholdState(rawPct) : null;

  return (
    <div className={cn('flex flex-col gap-2 w-full text-start', className)}>
      {(label || showPercentage || isCredit) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {label && (
            <span className="text-label-md font-semibold text-on-surface">
              {label}
            </span>
          )}
          <div className="flex items-center gap-2 ms-auto">
            {isCredit && creditState && (
              <Badge variant={creditState.badgeVariant} size="sm" dot>
                {t(creditState.i18nKey)}
              </Badge>
            )}
            {showPercentage && (
              <span className="text-label-md font-bold text-on-surface tabular-nums">
                {formatNumber(Math.round(rawPct))}%
              </span>
            )}
          </div>
        </div>
      )}

      <div
        role="progressbar"
        aria-valuenow={Math.round(safeVal)}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-label={label || 'Progress'}
        className="relative h-3 w-full overflow-hidden rounded-full bg-surface-container-high"
      >
        <div
          style={{ width: `${clampedPct}%` }}
          className={cn(
            'h-full rounded-full transition-all duration-300',
            isCredit && creditState
              ? creditState.barClass
              : 'bg-primary-container'
          )}
        />

        {(isCredit || showThresholds) && (
          <>
            <span
              aria-hidden="true"
              style={{ insetInlineStart: '70%' }}
              className="absolute top-0 bottom-0 w-0.5 bg-surface-container-lowest/80"
            />
            <span
              aria-hidden="true"
              style={{ insetInlineStart: '90%' }}
              className="absolute top-0 bottom-0 w-0.5 bg-surface-container-lowest/80"
            />
          </>
        )}
      </div>

      {(isCredit || showThresholds) && (
        <div className="flex items-center justify-between text-label-sm text-outline tabular-nums">
          <span>0</span>
          <span>70%</span>
          <span className="text-secondary-container font-semibold">90%</span>
          <span className="text-error font-bold">
            100% ({formatMoneyAmount(safeMax)})
          </span>
        </div>
      )}
    </div>
  );
}

export default ProgressBar;
