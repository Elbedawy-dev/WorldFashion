import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { notificationsApi } from '../api/common';
import { hasAdminPermission, useAuthStore } from '../stores/authStore';
import { formatNumber } from '../utils/format';
import { cn } from '../utils/cn';
import {
  Avatar,
  Badge,
  DateTime,
  Drawer,
  Icon,
  LanguageSwitcher,
  Logo,
} from '../components/ui';

/**
 * Permission-aware Admin/Support menu:
 * - admin sees all items
 * - support sees ONLY reports, shops (read), orders (read)
 */
const ADMIN_MENU_ITEMS = [
  {
    key: 'overview',
    to: '/admin',
    end: true,
    icon: 'grid_view',
    permission: 'admin:overview',
  },
  {
    key: 'shops',
    to: '/admin/shops',
    icon: 'storefront',
    permission: 'shops:list',
    supportReadOnly: true,
  },
  {
    key: 'orders',
    to: '/admin/orders',
    icon: 'receipt_long',
    permission: 'orders:list',
    supportReadOnly: true,
  },
  {
    key: 'reports',
    to: '/admin/reports',
    icon: 'gavel',
    permission: 'reports:list',
  },
  {
    key: 'violations',
    to: '/admin/violations',
    icon: 'report_problem',
    permission: 'violations:create',
  },
  {
    key: 'commissions',
    to: '/admin/commissions',
    icon: 'percent',
    permission: 'commission',
  },
  {
    key: 'ledger',
    to: '/admin/ledger',
    icon: 'account_balance_wallet',
    permission: 'ledger',
  },
  {
    key: 'users',
    to: '/admin/users',
    icon: 'group',
    permission: 'users:create',
  },
  {
    key: 'documentLogs',
    to: '/admin/document-access-logs',
    icon: 'policy',
    permission: 'verification_documents',
  },
];

function AdminSidebarContent({ t, user, onNavigate }) {
  const isSupport = user?.role === 'support';
  const visibleItems = ADMIN_MENU_ITEMS.filter((item) =>
    hasAdminPermission(user, item.permission)
  );

  return (
    <div className="flex flex-col justify-between h-full">
      <nav aria-label="Admin Navigation" className="flex flex-col gap-1">
        {visibleItems.map((item) => (
          <NavLink
            key={item.key}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-md text-label-lg transition-colors',
                isActive
                  ? 'bg-primary-container text-on-primary font-bold shadow-level-1'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              )
            }
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon name={item.icon} size={20} mirrorInRtl={false} />
              <span className="truncate">{t(`admin:menu.${item.key}`)}</span>
            </span>

            {isSupport && item.supportReadOnly && (
              <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant text-[10px] font-semibold shrink-0">
                {t('admin:readOnlyBadge')}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-6 pt-4 border-t border-outline-variant/30 flex flex-col gap-2">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-surface-container hover:bg-surface-container-high text-label-md font-semibold text-primary-container transition-colors"
        >
          <Icon name="storefront" size={18} />
          <span>{t('common:actions.browseStore')}</span>
        </Link>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const { t } = useTranslation(['admin', 'common']);
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const { data: notifData } = useQuery({
    queryKey: ['notifications', { limit: 1 }],
    queryFn: () => notificationsApi.list({ page: 1, limit: 1 }),
    enabled: Boolean(user),
  });

  const unreadCount = Number(notifData?.unreadCount || 0);
  const isSupport = user?.role === 'support';
  const portalSubtitle = isSupport
    ? t('admin:supportSubtitle')
    : t('admin:portalSubtitle');
  const homePath = isSupport ? '/admin/reports' : '/admin';

  return (
    <div className="min-h-screen bg-background text-on-surface">
      {/* Persistent Sidebar (>= 1024px) */}
      <aside className="hidden lg:flex fixed top-0 start-0 h-full w-[280px] bg-surface-container-lowest border-e border-outline-variant/40 z-40 flex-col">
        <div className="p-5 border-b border-outline-variant/30 flex flex-col gap-2 shrink-0">
          <Logo to={homePath} subtitle={portalSubtitle} />
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <AdminSidebarContent t={t} user={user} />
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="lg:ps-[280px] min-h-screen flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-surface-container-lowest/90 backdrop-blur-md border-b border-outline-variant/40 px-3.5 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t('common:actions.openMenu')}
              className="lg:hidden h-10 w-10 rounded-md bg-surface-container-low border border-outline-variant/40 inline-flex items-center justify-center text-primary-container shrink-0"
            >
              <Icon name="menu" size={22} mirrorInRtl={false} />
            </button>

            <span className="hidden md:inline-flex items-center gap-1.5 text-label-md text-on-surface-variant">
              <Icon name="calendar_today" size={16} mirrorInRtl={false} />
              <DateTime value={new Date()} mode="date" />
            </span>

            <Badge variant={isSupport ? 'accent' : 'primary'} size="sm" dot className="truncate">
              {isSupport ? t('common:roles.support') : t('common:roles.admin')}
            </Badge>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <LanguageSwitcher />

            <Link
              to="/notifications"
              aria-label={t('common:nav.notifications')}
              className="relative h-10 w-10 rounded-md inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
            >
              <Icon name="notifications" size={21} mirrorInRtl={false} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 end-1.5 min-w-4 h-4 px-1 rounded-full bg-secondary-container text-on-secondary text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {formatNumber(unreadCount)}
                </span>
              )}
            </Link>

            <div className="hidden sm:flex items-center gap-2.5 ps-2 border-s border-outline-variant/40">
              <div className="flex flex-col text-start leading-tight">
                <span className="text-label-md font-bold text-on-surface max-w-[9rem] truncate">
                  {user?.name || portalSubtitle}
                </span>
                <span className="text-label-sm text-on-surface-variant">
                  {isSupport
                    ? t('common:roles.support')
                    : t('common:roles.admin')}
                </span>
              </div>
              <Avatar name={user?.name || 'A'} size="sm" />
            </div>

            <button
              type="button"
              onClick={logout}
              title={t('common:actions.logout')}
              aria-label={t('common:actions.logout')}
              className="h-10 w-10 rounded-md inline-flex items-center justify-center text-on-surface-variant hover:bg-error-container/40 hover:text-error transition-colors"
            >
              <Icon name="logout" size={19} />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <Outlet />
        </main>
      </div>

      {/* Responsive Drawer below 1024px */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={<Logo to={homePath} subtitle={portalSubtitle} />}
        widthClass="w-[min(18.5rem,86dvw)]"
      >
        <AdminSidebarContent
          t={t}
          user={user}
          onNavigate={() => setDrawerOpen(false)}
        />
      </Drawer>
    </div>
  );
}

export default AdminLayout;
