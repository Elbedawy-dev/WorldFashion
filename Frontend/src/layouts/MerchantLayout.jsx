import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { notificationsApi } from '../api/common';
import { merchantShopApi } from '../api/merchant';
import { useAuthStore } from '../stores/authStore';
import { formatNumber } from '../utils/format';
import { cn } from '../utils/cn';
import {
  Avatar,
  DateTime,
  Drawer,
  Icon,
  LanguageSwitcher,
  Logo,
  StatusPill,
} from '../components/ui';

const MERCHANT_MENU = [
  { key: 'dashboard', to: '/merchant', end: true, icon: 'dashboard' },
  { key: 'orders', to: '/merchant/orders', icon: 'shopping_bag' },
  { key: 'products', to: '/merchant/products', icon: 'inventory_2' },
  { key: 'offers', to: '/merchant/offers', icon: 'local_offer' },
  { key: 'returns', to: '/merchant/returns', icon: 'assignment_return' },
  { key: 'chat', to: '/merchant/chat', icon: 'chat_bubble' },
  { key: 'wallet', to: '/merchant/wallet', icon: 'account_balance_wallet' },
  { key: 'reviews', to: '/merchant/reviews', icon: 'reviews' },
  { key: 'settings', to: '/merchant/settings', icon: 'settings' },
];

function MerchantSidebarContent({ t, shop, onNavigate }) {
  const shopName = shop?.name || t('merchant:portalSubtitle');
  const shopStatus = shop?.status || 'approved';

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-col gap-1">
        <nav aria-label="Merchant Navigation" className="flex flex-col gap-1">
          {MERCHANT_MENU.map((item) => (
            <NavLink
              key={item.key}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-md text-label-lg transition-all',
                  isActive
                    ? 'bg-primary-container text-on-primary font-bold shadow-level-1'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                )
              }
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon name={item.icon} size={20} mirrorInRtl={false} />
                <span className="truncate">{t(`merchant:menu.${item.key}`)}</span>
              </span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mt-6 flex flex-col gap-2.5 pt-4 border-t border-outline-variant/30">
        <div className="rounded-md bg-surface-container-low p-3.5 border border-outline-variant/30 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-label-md font-bold text-primary-container truncate">
              {shopName}
            </span>
            <StatusPill status={shopStatus} size="sm" />
          </div>
          <span className="text-body-sm text-on-surface-variant">
            {shopStatus === 'approved'
              ? t('merchant:shopStatus.active')
              : t('merchant:shopStatus.pending')}
          </span>
        </div>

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

export function MerchantLayout() {
  const { t } = useTranslation(['merchant', 'common']);
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const { data: myShopData } = useQuery({
    queryKey: ['merchant', 'shop', 'me'],
    queryFn: merchantShopApi.getMe,
    enabled: Boolean(user?.role === 'merchant'),
  });

  const { data: notifData } = useQuery({
    queryKey: ['notifications', { limit: 1 }],
    queryFn: () => notificationsApi.list({ page: 1, limit: 1 }),
    enabled: Boolean(user),
  });

  const shop = myShopData?.shop || myShopData || null;
  const unreadCount = Number(notifData?.unreadCount || 0);

  return (
    <div className="min-h-screen bg-background text-on-surface">
      {/* Desktop Persistent Sidebar (>= 1024px) */}
      <aside className="hidden lg:flex fixed top-0 start-0 h-full w-72 bg-surface-container-lowest border-e border-outline-variant/40 z-40 flex-col">
        <div className="h-20 px-5 flex items-center border-b border-outline-variant/30 shrink-0">
          <Logo to="/merchant" subtitle={t('merchant:portalSubtitle')} />
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <MerchantSidebarContent t={t} shop={shop} />
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="lg:ps-72 min-h-screen flex flex-col min-w-0">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-30 h-16 lg:h-20 bg-surface/90 backdrop-blur-md border-b border-outline-variant/30 px-3.5 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0 max-w-lg">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t('common:actions.openMenu')}
              className="lg:hidden h-10 w-10 rounded-md bg-surface-container-lowest border border-outline-variant/40 inline-flex items-center justify-center text-primary-container shrink-0"
            >
              <Icon name="menu" size={22} mirrorInRtl={false} />
            </button>

            <Logo to="/merchant" compact className="sm:hidden" />

            <div className="hidden sm:block relative flex-1 min-w-0">
              <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 flex items-center text-outline">
                <Icon name="search" size={19} mirrorInRtl={false} />
              </span>
              <input
                type="search"
                placeholder={t('merchant:searchPlaceholder')}
                className="h-10 lg:h-11 w-full min-w-0 rounded-md bg-surface-container-lowest ps-10 pe-3 text-body-md text-on-surface placeholder:text-outline border border-outline-variant/40 focus:outline-none focus:border-primary-container"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-low text-label-sm text-on-surface-variant border border-outline-variant/30">
              <Icon name="schedule" size={16} mirrorInRtl={false} />
              <span>{t('merchant:cairoTime')}:</span>
              <DateTime value={new Date()} mode="time" />
            </div>

            <LanguageSwitcher />

            <Link
              to="/merchant/chat"
              aria-label={t('merchant:menu.chat')}
              className="h-10 w-10 rounded-md bg-surface-container-lowest border border-outline-variant/40 inline-flex items-center justify-center text-on-surface-variant hover:text-primary-container transition-colors"
            >
              <Icon name="chat_bubble" size={19} mirrorInRtl={false} />
            </Link>

            <Link
              to="/notifications"
              aria-label={t('common:nav.notifications')}
              className="relative h-10 w-10 rounded-md bg-surface-container-lowest border border-outline-variant/40 inline-flex items-center justify-center text-on-surface-variant hover:text-primary-container transition-colors"
            >
              <Icon name="notifications" size={20} mirrorInRtl={false} />
              {unreadCount > 0 && (
                <span className="absolute top-1 end-1 min-w-4 h-4 px-1 rounded-full bg-secondary-container text-on-secondary text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {formatNumber(unreadCount)}
                </span>
              )}
            </Link>

            <div className="hidden sm:flex items-center gap-2.5 ps-2 border-s border-outline-variant/40">
              <div className="flex flex-col text-start leading-tight">
                <span className="text-label-md font-bold text-on-surface max-w-[8rem] truncate">
                  {user?.name || t('common:roles.merchant')}
                </span>
                <span className="text-label-sm text-on-surface-variant">
                  {t('common:roles.merchant')}
                </span>
              </div>
              <Avatar name={user?.name || 'M'} size="sm" />
            </div>

            <button
              type="button"
              onClick={logout}
              title={t('common:actions.logout')}
              aria-label={t('common:actions.logout')}
              className="h-10 w-10 rounded-md bg-surface-container-lowest border border-outline-variant/40 inline-flex items-center justify-center text-on-surface-variant hover:text-error transition-colors"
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
        title={<Logo to="/merchant" subtitle={t('merchant:portalSubtitle')} />}
        widthClass="w-[min(18.5rem,86dvw)]"
      >
        <MerchantSidebarContent
          t={t}
          shop={shop}
          onNavigate={() => setDrawerOpen(false)}
        />
      </Drawer>
    </div>
  );
}

export default MerchantLayout;
