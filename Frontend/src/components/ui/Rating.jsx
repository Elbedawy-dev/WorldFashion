import { cn } from '../../utils/cn';
import { formatNumber } from '../../utils/format';
import { Icon } from './Icon';

export function Rating({
  value = 0,
  max = 5,
  count,
  showValue = true,
  onChange,
  size = 18,
  className,
}) {
  const numericValue = Math.max(0, Math.min(max, Number(value) || 0));
  const interactive = typeof onChange === 'function';

  return (
    <div className={cn('inline-flex items-center gap-1.5', className)}>
      <div
        role={interactive ? 'radiogroup' : undefined}
        aria-label={interactive ? 'Rating' : `${numericValue} out of ${max}`}
        className="inline-flex items-center gap-0.5"
      >
        {Array.from({ length: max }, (_, idx) => {
          const starNumber = idx + 1;
          const isFull = numericValue >= starNumber - 0.25;
          const isHalf = !isFull && numericValue >= starNumber - 0.75;
          const iconName = isHalf ? 'star_half' : 'star';

          if (interactive) {
            return (
              <button
                key={starNumber}
                type="button"
                role="radio"
                aria-checked={Math.round(numericValue) === starNumber}
                aria-label={`${starNumber} stars`}
                onClick={() => onChange(starNumber)}
                className="p-0.5 rounded text-secondary-container hover:scale-110 transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-container"
              >
                <Icon
                  name="star"
                  filled={starNumber <= numericValue}
                  size={size}
                  mirrorInRtl={false}
                  className={
                    starNumber <= numericValue
                      ? 'text-secondary-container'
                      : 'text-outline-variant'
                  }
                />
              </button>
            );
          }

          return (
            <Icon
              key={starNumber}
              name={iconName}
              filled={isFull || isHalf}
              size={size}
              mirrorInRtl={false}
              className={
                isFull || isHalf
                  ? 'text-secondary-container'
                  : 'text-outline-variant'
              }
            />
          );
        })}
      </div>

      {showValue && !interactive && (
        <span className="text-label-md font-bold text-on-surface tabular-nums">
          {numericValue.toFixed(1)}
        </span>
      )}

      {count !== undefined && (
        <span className="text-body-sm text-outline tabular-nums">
          ({formatNumber(count)})
        </span>
      )}
    </div>
  );
}

export default Rating;
