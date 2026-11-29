import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { hasAdminPermission, useAuthStore } from '../../stores/authStore';
import PlaceholderView from '../common/PlaceholderView';

export default function AdminPlaceholderPage({
  pageKey = 'overview',
  icon = 'grid_view',
}) {
  const { t } = useTranslation(['admin', 'common']);
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const isSupport = user?.role === 'support';

  const allLinks = [
    { to: '/admin', label: t('admin:menu.overview'), perm: 'admin:overview' },
    { to: '/admin/shops', label: t('admin:menu.shops'), perm: 'shops:list' },
    { to: '/admin/orders', label: t('admin:menu.orders'), perm: 'orders:list' },
    { to: '/admin/reports', label: t('admin:menu.reports'), perm: 'reports:list' },
    { to: '/admin/violations', label: t('admin:menu.violations'), perm: 'violations:create' },
    { to: '/admin/commissions', label: t('admin:menu.commissions'), perm: 'commission' },
    { to: '/admin/ledger', label: t('admin:menu.ledger'), perm: 'ledger' },
    { to: '/admin/users', label: t('admin:menu.users'), perm: 'users:create' },
    {
      to: '/admin/document-access-logs',
      label: t('admin:menu.documentLogs'),
      perm: 'verification_documents',
    },
  ];

  const quickLinks = allLinks.filter((item) =>
    hasAdminPermission(user, item.perm)
  );

  return (
    <PlaceholderView
      icon={icon}
      title={t(`admin:pages.${pageKey}`)}
      areaLabel={
        isSupport ? t('admin:supportSubtitle') : t('admin:portalSubtitle')
      }
      breadcrumbs={[
        {
          label: isSupport ? t('admin:menu.reports') : t('admin:menu.overview'),
          to: isSupport ? '/admin/reports' : '/admin',
        },
        { label: t(`admin:pages.${pageKey}`), to: location.pathname },
      ]}
      quickLinks={quickLinks}
    />
  );
}
