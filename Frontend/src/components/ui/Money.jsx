import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';
import { formatMoneyAmount } from '../../utils/format';

const SIZE_CLASSES = {
  sm: 'text-body-md font-semibold',
  md: 'text-price-sm font-bold',
  lg: 'text-price-lg font-bold',
  xl: 'text-currency-stat font-bold',
};

export function Money({
  amount = 0,
  originalAmount,
  currency,
  decimals,
  size = 'md',
  className,
}) {
  const { i18n } = useTranslation('common');
  const currencyLabel = currency || (i18n.language === 'en' ? 'EGP' : 'ج.م');
  const formatted = formatMoneyAmount(amount, { decimals });
  const hasDiscount =
    originalAmount !== undefined &&
    originalAmount !== null &&
    Number(originalAmount) > Number(amount);

  return (
    <span className={cn('inline-flex items-baseline gap-2 flex-wrap', className)}>
      <span
        className={cn(
          'inline-flex items-baseline gap-1 tabular-nums text-primary-container',
          SIZE_CLASSES[size] || SIZE_CLASSES.md
        )}
      >
        <span>{formatted}</span>
        <span className="text-[0.8em] font-semibold text-secondary">
          {currencyLabel}
        </span>
      </span>

      {hasDiscount && (
        <span className="text-body-sm text-outline line-through tabular-nums">
          {formatMoneyAmount(originalAmount, { decimals })} {currencyLabel}
        </span>
      )}
    </span>
  );
}

export default Money;
