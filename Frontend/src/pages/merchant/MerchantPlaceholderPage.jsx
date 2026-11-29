import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Money, ProgressBar } from '../../components/ui';
import PlaceholderView from '../common/PlaceholderView';

export default function MerchantPlaceholderPage({
  pageKey = 'dashboard',
  icon = 'dashboard',
}) {
  const { t } = useTranslation(['merchant', 'common']);
  const location = useLocation();

  const quickLinks = [
    { to: '/merchant', label: t('merchant:menu.dashboard') },
    { to: '/merchant/orders', label: t('merchant:menu.orders') },
    { to: '/merchant/products', label: t('merchant:menu.products') },
    { to: '/merchant/offers', label: t('merchant:menu.offers') },
    { to: '/merchant/returns', label: t('merchant:menu.returns') },
    { to: '/merchant/chat', label: t('merchant:menu.chat') },
    { to: '/merchant/wallet', label: t('merchant:menu.wallet') },
    { to: '/merchant/reviews', label: t('merchant:menu.reviews') },
    { to: '/merchant/settings', label: t('merchant:menu.settings') },
  ];

  return (
    <PlaceholderView
      icon={icon}
      title={t(`merchant:pages.${pageKey}`)}
      areaLabel={t('merchant:portalSubtitle')}
      breadcrumbs={[
        { label: t('merchant:menu.dashboard'), to: '/merchant' },
        { label: t(`merchant:pages.${pageKey}`), to: location.pathname },
      ]}
      quickLinks={quickLinks}
    >
      {pageKey === 'wallet' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="rounded-md bg-surface-container-low p-4 border border-outline-variant/30 flex flex-col gap-1.5">
            <span className="text-label-md text-on-surface-variant">
              {t('merchant:wallet.payableFromPlatform')}
            </span>
            <Money amount={0} size="xl" />
          </div>
          <div className="rounded-md bg-surface-container-low p-4 border border-outline-variant/30">
            <ProgressBar
              variant="credit"
              value={0}
              max={1000}
              label={t('merchant:wallet.platformDebt')}
            />
          </div>
        </div>
      )}
    </PlaceholderView>
  );
}
