import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  Icon,
} from '../../components/ui';

export function PlaceholderView({
  icon = 'layers',
  title,
  areaLabel,
  breadcrumbs = [],
  quickLinks = [],
  children,
}) {
  const { t } = useTranslation('common');
  const location = useLocation();
  const dedupedBreadcrumbs = breadcrumbs.filter(
    (item, idx, arr) => idx === 0 || item.to !== arr[idx - 1]?.to
  );

  return (
    <div className="flex flex-col gap-5 text-start min-w-0">
      {dedupedBreadcrumbs.length > 0 && <Breadcrumbs items={dedupedBreadcrumbs} />}

      <Card padding="lg" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-md bg-primary-container text-on-primary flex items-center justify-center shrink-0 shadow-level-1">
              <Icon name={icon} size={24} mirrorInRtl={false} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <Badge variant="accent" size="sm" dot>
                  {t('placeholder.badge')}
                </Badge>
                {areaLabel && (
                  <Badge variant="primary" size="sm">
                    {areaLabel}
                  </Badge>
                )}
              </div>
              <h1 className="text-headline-lg font-bold text-primary-container">
                {title}
              </h1>
              <p className="mt-1 text-body-md text-on-surface-variant max-w-2xl">
                {t('placeholder.description')}
              </p>
            </div>
          </div>

          <div className="rounded-md bg-surface-container-low px-3.5 py-2 border border-outline-variant/40 text-body-sm">
            <span className="text-outline">{t('placeholder.routeLabel')}: </span>
            <code className="font-mono font-semibold text-primary-container">
              {location.pathname}
            </code>
          </div>
        </div>

        {children}

        {quickLinks.length > 0 && (
          <div className="pt-4 border-t border-outline-variant/30 flex flex-wrap items-center gap-2">
            {quickLinks.map((lnk) => (
              <Button
                key={lnk.to}
                as={Link}
                to={lnk.to}
                size="sm"
                variant="secondary"
                endIcon="chevron_right"
              >
                {lnk.label}
              </Button>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default PlaceholderView;
