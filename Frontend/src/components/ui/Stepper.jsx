import { cn } from '../../utils/cn';
import { formatNumber } from '../../utils/format';
import { Icon } from './Icon';

export function Stepper({
  steps = [],
  currentStep = 0,
  onStepClick,
  className,
}) {
  return (
    <ol
      className={cn(
        'flex items-start justify-between gap-2 w-full overflow-x-auto no-scrollbar py-1',
        className
      )}
    >
      {steps.map((step, idx) => {
        const isCompleted = idx < currentStep;
        const isCurrent = idx === currentStep;
        const isLast = idx === steps.length - 1;
        const clickable = typeof onStepClick === 'function';

        return (
          <li
            key={step.id || idx}
            className={cn(
              'flex items-center shrink-0',
              !isLast && 'sm:flex-1'
            )}
          >
            <button
              type="button"
              disabled={!clickable}
              aria-current={isCurrent ? 'step' : undefined}
              onClick={clickable ? () => onStepClick(idx) : undefined}
              className={cn(
                'flex items-center gap-2.5 text-start shrink-0 rounded-md p-1',
                clickable
                  ? 'cursor-pointer hover:bg-surface-container-low'
                  : 'cursor-default'
              )}
            >
              <span
                className={cn(
                  'h-8 w-8 rounded-full flex items-center justify-center text-label-md font-bold tabular-nums shrink-0 transition-colors',
                  isCompleted
                    ? 'bg-primary-container text-on-primary'
                    : isCurrent
                      ? 'bg-secondary-container text-on-secondary ring-4 ring-secondary-fixed'
                      : 'bg-surface-container-high text-on-surface-variant'
                )}
              >
                {isCompleted ? (
                  <Icon name="check" size={16} mirrorInRtl={false} />
                ) : (
                  formatNumber(idx + 1)
                )}
              </span>

              <span className="flex flex-col min-w-0">
                <span
                  className={cn(
                    'text-label-md sm:text-label-lg font-semibold truncate max-w-[8rem] sm:max-w-none',
                    isCurrent
                      ? 'text-primary-container font-bold'
                      : isCompleted
                        ? 'text-on-surface'
                        : 'text-outline'
                  )}
                >
                  {step.label}
                </span>
                {step.description && (
                  <span className="hidden md:block text-body-sm text-on-surface-variant">
                    {step.description}
                  </span>
                )}
              </span>
            </button>

            {!isLast && (
              <div
                aria-hidden="true"
                className={cn(
                  'h-0.5 flex-1 mx-2 sm:mx-4 rounded-full min-w-4',
                  isCompleted
                    ? 'bg-primary-container'
                    : 'bg-outline-variant/50'
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default Stepper;
