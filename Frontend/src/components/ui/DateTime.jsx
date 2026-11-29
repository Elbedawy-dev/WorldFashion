import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';
import { formatCairoDateTime } from '../../utils/format';

export function DateTime({
  value,
  mode = 'datetime', // 'datetime' | 'date' | 'time'
  locale,
  className,
}) {
  const { i18n } = useTranslation('common');
  const effectiveLocale = locale || i18n.language || 'ar';
  const dateObj = value instanceof Date ? value : value ? new Date(value) : null;
  const valid = dateObj && !Number.isNaN(dateObj.getTime());

  const formatted = formatCairoDateTime(value, {
    locale: effectiveLocale,
    mode,
  });

  return (
    <time
      dateTime={valid ? dateObj.toISOString() : undefined}
      className={cn('tabular-nums', className)}
    >
      {formatted}
    </time>
  );
}

export default DateTime;
