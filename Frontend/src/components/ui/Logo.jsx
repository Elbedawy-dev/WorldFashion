import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';

export function Logo({
  to = '/',
  subtitle,
  compact = false,
  inverted = false,
  className,
}) {
  const { t, i18n } = useTranslation('common');
  const isAr = i18n.language === 'ar';

  const content = (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 44 44"
        className="h-9 w-9 shrink-0"
        fill="none"
        aria-hidden="true"
      >
        <rect
          width="44"
          height="44"
          rx="12"
          fill={inverted ? '#ffffff' : '#0f2a1e'}
        />
        <path
          d="M11 31L16.5 15L22 26.5L27.5 15L33 31"
          stroke={inverted ? '#0f2a1e' : '#ffffff'}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="34" cy="13" r="3.8" fill="#fc6c29" />
      </svg>

      {!compact && (
        <span className="flex flex-col text-start leading-none">
          <span
            className={cn(
              'text-headline-sm font-extrabold tracking-tight',
              inverted ? 'text-on-primary' : 'text-primary-container'
            )}
          >
            {isAr ? t('appName') : t('appNameEn')}
          </span>
          {subtitle ? (
            <span className="mt-1 text-label-sm font-semibold text-secondary-container">
              {subtitle}
            </span>
          ) : (
            <span
              className={cn(
                'mt-0.5 text-[10px] font-bold tracking-wider uppercase',
                inverted ? 'text-primary-fixed' : 'text-secondary'
              )}
            >
              {isAr ? 'WORLD FASHION' : 'ورلد فاشن'}
            </span>
          )}
        </span>
      )}
    </span>
  );

  if (!to) return content;
  return (
    <Link
      to={to}
      className="inline-flex items-center rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-container"
    >
      {content}
    </Link>
  );
}

export default Logo;
