import { useEffect, useRef, useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { categoriesApi, notificationsApi } from '../api/common';
import { cartApi } from '../api/customer';
import { useAuthStore } from '../stores/authStore';
import { formatNumber } from '../utils/format';
import { cn } from '../utils/cn';
import {
  Avatar,
  Button,
  Drawer,
  Icon,
  LanguageSwitcher,
  Logo,
  Money,
} from '../components/ui';

export function CustomerLayout() {
  const { t, i18n } = useTranslation(['customer', 'common']);
  const navigate = useNavigate();
  const location = useLocation();

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const accountRef = useRef(null);

  useEffect(() => {
    setMobileDrawerOpen(false);
    setAccountMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, []);

  const canUseCart = Boolean(
    user && (user.role === 'customer' || user.role === 'merchant')
  );

  const { data: cartData } = useQuery({
    queryKey: ['cart'],
    queryFn: cartApi.get,
    enabled: canUseCart,
  });

  const { data: notifData } = useQuery({
    queryKey: ['notifications', { limit: 1 }],
    queryFn: () => notificationsApi.list({ page: 1, limit: 1 }),
    enabled: Boolean(user),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
    staleTime: 5 * 60 * 1000,
  });

  const apiCategories = Array.isArray(categoriesData?.items)
    ? categoriesData.items
    : Array.isArray(categoriesData?.categories)
      ? categoriesData.categories
      : Array.isArray(categoriesData)
        ? categoriesData
        : [];

  const navCategories =
    apiCategories.length > 0
      ? apiCategories.slice(0, 6).map((cat) => ({
          id: cat.id || cat._id || cat.slug,
          label:
            i18n.language === 'ar'
              ? cat.nameAr || cat.name || cat.slug
              : cat.nameEn || cat.name || cat.slug,
          to: `/products?category=${encodeURIComponent(cat.slug || cat.id || cat._id)}`,
        }))
      : [
          {
            id: 'new',
            label: t('customer:header.categories.newArrivals'),
            to: '/products?sort=newest',
          },
          {
            id: 'men',
            label: t('customer:header.categories.men'),
            to: '/products?category=men',
          },
          {
            id: 'women',
            label: t('customer:header.categories.women'),
            to: '/products?category=women',
          },
          {
            id: 'kids',
            label: t('customer:header.categories.kids'),
            to: '/products?category=kids',
          },
          {
            id: 'abaya',
            label: t('customer:header.categories.abaya'),
            to: '/products?category=abaya',
          },
        ];

  const cartCount = Number(cartData?.itemsCount || 0);
  const cartTotal = Number(cartData?.total || 0);
  const unreadNotifications = Number(notifData?.unreadCount || 0);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedCategory) params.set('category', selectedCategory);
    const qs = params.toString();
    navigate(qs ? `/products?${qs}` : '/products');
    setMobileDrawerOpen(false);
  };

  const currentYear = 2026;

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Sticky Header */}
      <header className="sticky top-0 inset-x-0 z-40 bg-surface-container-lowest shadow-level-1 border-b border-outline-variant/25">
        {/* 1. Top Promo Bar */}
        <div className="bg-primary-container text-on-primary text-body-sm py-2 px-4 lg:px-margin">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
            <p className="truncate font-medium">
              {t('customer:promoBar.message')}
            </p>
            <div className="flex items-center gap-3 sm:gap-5 shrink-0">
              <span className="hidden sm:inline-flex items-center gap-1 text-primary-fixed">
                <Icon name="payments" size={16} mirrorInRtl={false} />
                <span>{t('customer:promoBar.currencyLabel')}</span>
              </span>
              <LanguageSwitcher variant="topbar" />
            </div>
          </div>
        </div>

        {/* 2. Main Header Row */}
        <div className="max-w-[1440px] mx-auto px-4 lg:px-margin h-16 lg:h-20 flex items-center justify-between gap-3 lg:gap-6">
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label={t('common:actions.openMenu')}
              aria-expanded={mobileDrawerOpen}
              className="lg:hidden h-10 w-10 rounded-md inline-flex items-center justify-center text-primary-container hover:bg-surface-container transition-colors"
            >
              <Icon name="menu" size={24} mirrorInRtl={false} />
            </button>

            <Logo to="/" />
          </div>

          {/* Desktop Omni-Search */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-2xl items-center bg-surface-container-low rounded-md ps-3.5 pe-2 h-11 border border-outline-variant/40 focus-within:border-primary-container focus-within:bg-surface-container-lowest transition-all"
          >
            <Icon
              name="search"
              size={20}
              mirrorInRtl={false}
              className="text-outline me-2"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('customer:header.searchPlaceholder')}
              className="w-full bg-transparent text-body-md text-on-surface placeholder:text-outline focus:outline-none"
            />
            <span className="h-5 w-px bg-outline-variant/60 mx-2.5 shrink-0" />
            <div className="relative flex items-center shrink-0">
              <select
                aria-label={t('customer:header.allCategories')}
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="appearance-none bg-transparent ps-3 pe-8 py-1 text-label-md font-semibold text-on-surface-variant hover:text-primary-container focus:outline-none cursor-pointer"
              >
                <option value="">{t('customer:header.allCategories')}</option>
                {navCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute end-1.5 flex items-center text-on-surface-variant">
                <Icon name="expand_more" size={17} mirrorInRtl={false} />
              </span>
            </div>
          </form>

          {/* End Actions: Account, Notifications, Favorites, Cart */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Account Dropdown */}
            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((v) => !v)}
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-surface-container-low transition-colors"
              >
                <Avatar
                  name={user?.name || 'WF'}
                  size="sm"
                />
                <div className="hidden xl:flex flex-col text-start leading-tight">
                  <span className="text-body-sm text-outline truncate max-w-[7.5rem]">
                    {user
                      ? t('customer:header.hello', {
                          name: user.name?.split(' ')[0] || '',
                        })
                      : t('customer:header.guestWelcome')}
                  </span>
                  <span className="text-label-md font-bold text-on-surface flex items-center gap-0.5">
                    <span>{t('customer:header.myAccount')}</span>
                    <Icon name="expand_more" size={15} mirrorInRtl={false} />
                  </span>
                </div>
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute end-0 top-full mt-2 w-60 rounded-lg bg-surface-container-lowest p-2 shadow-level-3 border border-outline-variant/40 z-50 text-start"
                >
                  {user ? (
                    <>
                      <div className="px-3 py-2 border-b border-outline-variant/30 mb-1">
                        <div className="text-label-lg font-bold text-primary-container truncate">
                          {user.name}
                        </div>
                        <div className="text-body-sm text-outline truncate">
                          {user.email}
                        </div>
                      </div>

                      {user.role === 'merchant' && (
                        <Link
                          to="/merchant"
                          className="flex items-center gap-2.5 px-3 py-2 rounded-md text-label-md font-bold text-secondary hover:bg-secondary-fixed/40"
                        >
                          <Icon name="storefront" size={18} />
                          <span>
                            {t('customer:header.accountMenu.merchantDashboard')}
                          </span>
                        </Link>
                      )}

                      {(user.role === 'admin' || user.role === 'support') && (
                        <Link
                          to={user.role === 'support' ? '/admin/reports' : '/admin'}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-md text-label-md font-bold text-secondary hover:bg-secondary-fixed/40"
                        >
                          <Icon name="admin_panel_settings" size={18} />
                          <span>
                            {t('customer:header.accountMenu.adminDashboard')}
                          </span>
                        </Link>
                      )}

                      <Link
                        to="/account"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-md text-body-md text-on-surface hover:bg-surface-container-low"
                      >
                        <Icon name="person" size={18} />
                        <span>{t('customer:header.accountMenu.dashboard')}</span>
                      </Link>
                      <Link
                        to="/orders"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-md text-body-md text-on-surface hover:bg-surface-container-low"
                      >
                        <Icon name="receipt_long" size={18} />
                        <span>{t('customer:header.accountMenu.orders')}</span>
                      </Link>
                      <Link
                        to="/returns"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-md text-body-md text-on-surface hover:bg-surface-container-low"
                      >
                        <Icon name="assignment_return" size={18} />
                        <span>{t('customer:header.accountMenu.returns')}</span>
                      </Link>
                      <Link
                        to="/addresses"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-md text-body-md text-on-surface hover:bg-surface-container-low"
                      >
                        <Icon name="location_on" size={18} />
                        <span>{t('customer:header.accountMenu.addresses')}</span>
                      </Link>
                      <Link
                        to="/chats"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-md text-body-md text-on-surface hover:bg-surface-container-low"
                      >
                        <Icon name="chat_bubble" size={18} />
                        <span>{t('customer:header.accountMenu.chats')}</span>
                      </Link>
                      {user.role === 'customer' && (
                        <Link
                          to="/shops/apply"
                          className="flex items-center gap-2.5 px-3 py-2 rounded-md text-body-md text-primary-container font-semibold hover:bg-surface-container-low"
                        >
                          <Icon name="add_business" size={18} />
                          <span>{t('customer:header.accountMenu.openShop')}</span>
                        </Link>
                      )}

                      <div className="my-1 border-t border-outline-variant/30" />
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-body-md text-error hover:bg-error-container/40"
                      >
                        <Icon name="logout" size={18} />
                        <span>{t('common:actions.logout')}</span>
                      </button>
                    </>
                  ) : (
                    <div className="flex flex-col gap-2 p-2">
                      <Button
                        as={Link}
                        to="/login"
                        variant="primary"
                        size="sm"
                        fullWidth
                      >
                        {t('common:actions.login')}
                      </Button>
                      <Button
                        as={Link}
                        to="/register"
                        variant="secondary"
                        size="sm"
                        fullWidth
                      >
                        {t('common:actions.register')}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Notifications Bell */}
            <Link
              to="/notifications"
              aria-label={t('customer:header.notifications')}
              className="relative h-10 w-10 rounded-md inline-flex items-center justify-center text-on-surface hover:bg-surface-container-low hover:text-primary-container transition-colors"
            >
              <Icon name="notifications" size={22} mirrorInRtl={false} />
              {unreadNotifications > 0 && (
                <span className="absolute top-1 end-1 min-w-4 h-4 px-1 rounded-full bg-secondary-container text-on-secondary text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {formatNumber(unreadNotifications)}
                </span>
              )}
            </Link>

            {/* Favorites */}
            <Link
              to="/favorites"
              aria-label={t('customer:header.favorites')}
              className="hidden sm:inline-flex h-10 w-10 rounded-md items-center justify-center text-on-surface hover:bg-surface-container-low hover:text-secondary-container transition-colors"
            >
              <Icon name="favorite" size={22} mirrorInRtl={false} />
            </Link>

            {/* Cart Button + Live Badge */}
            <Link
              to="/cart"
              aria-label={t('customer:header.cart')}
              className="flex items-center gap-2.5 bg-surface-container hover:bg-surface-container-high px-3 py-2 rounded-md transition-colors"
            >
              <span className="relative inline-flex text-primary-container">
                <Icon name="shopping_bag" size={22} mirrorInRtl={false} />
                <span className="absolute -top-1.5 -end-1.5 min-w-4 h-4 px-1 rounded-full bg-secondary-container text-on-secondary text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {formatNumber(cartCount)}
                </span>
              </span>
              <span className="hidden sm:flex flex-col text-start leading-tight">
                <span className="text-body-sm text-outline">
                  {t('customer:header.cart')}
                </span>
                <Money
                  amount={cartTotal}
                  size="sm"
                  className="text-label-md font-bold"
                />
              </span>
            </Link>
          </div>
        </div>

        {/* 3. Desktop Categories Navigation Bar */}
        <div className="hidden lg:block bg-surface-container-lowest border-t border-outline-variant/25">
          <div className="max-w-[1440px] mx-auto px-margin">
            <nav
              aria-label="Categories"
              className="flex items-center gap-7 overflow-x-auto no-scrollbar h-12"
            >
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  cn(
                    'h-full inline-flex items-center whitespace-nowrap text-label-lg transition-colors border-b-2',
                    isActive
                      ? 'border-secondary-container text-secondary-container font-bold'
                      : 'border-transparent text-on-surface-variant hover:text-primary-container'
                  )
                }
              >
                {t('common:nav.home')}
              </NavLink>

              {navCategories.map((cat) => (
                <Link
                  key={cat.id}
                  to={cat.to}
                  className="h-full inline-flex items-center whitespace-nowrap text-label-lg text-on-surface-variant hover:text-primary-container border-b-2 border-transparent hover:border-secondary-container/60 transition-colors"
                >
                  {cat.label}
                </Link>
              ))}

              <NavLink
                to="/shops"
                className={({ isActive }) =>
                  cn(
                    'h-full inline-flex items-center whitespace-nowrap text-label-lg transition-colors border-b-2',
                    isActive
                      ? 'border-secondary-container text-secondary-container font-bold'
                      : 'border-transparent text-on-surface-variant hover:text-primary-container'
                  )
                }
              >
                {t('customer:header.categories.featuredShops')}
              </NavLink>

              <Link
                to="/products?hasOffer=true"
                className="h-full inline-flex items-center gap-1 whitespace-nowrap text-label-lg font-bold text-secondary hover:text-secondary-container border-b-2 border-transparent transition-colors"
              >
                <Icon name="local_fire_department" size={17} mirrorInRtl={false} />
                <span>{t('customer:header.categories.offers')}</span>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Mobile Search Strip (< 768px) */}
      <div className="md:hidden bg-surface-container-lowest px-4 py-2.5 border-b border-outline-variant/25">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center bg-surface-container-low rounded-md px-3 h-10 border border-outline-variant/40 focus-within:border-primary-container"
        >
          <Icon
            name="search"
            size={19}
            mirrorInRtl={false}
            className="text-outline me-2"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('customer:header.searchPlaceholder')}
            className="w-full bg-transparent text-body-md text-on-surface placeholder:text-outline focus:outline-none"
          />
        </form>
      </div>

      {/* Main Content with Bottom-Safe Padding */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 lg:px-margin py-6 lg:py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <Outlet />
      </main>

      {/* Footer (matching design/web-customer _6) */}
      <footer className="w-full bg-surface-container-lowest border-t border-outline-variant/30 text-on-surface mt-auto">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-margin py-12 lg:py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="flex flex-col gap-4 text-start">
            <Logo to="/" />
            <p className="text-body-md text-on-surface-variant leading-relaxed">
              {t('customer:footer.about')}
            </p>
          </div>

          <div className="flex flex-col gap-3 text-start">
            <h2 className="text-label-lg font-bold text-primary-container">
              {t('customer:footer.customerCare')}
            </h2>
            <ul className="flex flex-col gap-2 text-body-md text-on-surface-variant">
              <li>
                <Link to="/orders" className="hover:text-primary-container transition-colors">
                  {t('customer:footer.trackOrder')}
                </Link>
              </li>
              <li>
                <Link to="/shops" className="hover:text-primary-container transition-colors">
                  {t('customer:footer.fulfillmentInfo')}
                </Link>
              </li>
              <li>
                <Link to="/returns" className="hover:text-primary-container transition-colors">
                  {t('customer:footer.returnPolicy')}
                </Link>
              </li>
              <li>
                <Link to="/chats" className="hover:text-primary-container transition-colors">
                  {t('customer:header.accountMenu.chats')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-3 text-start">
            <h2 className="text-label-lg font-bold text-primary-container">
              {t('customer:footer.shopsPartners')}
            </h2>
            <ul className="flex flex-col gap-2 text-body-md text-on-surface-variant">
              <li>
                <Link to="/shops/apply" className="hover:text-primary-container transition-colors">
                  {t('customer:footer.joinMerchant')}
                </Link>
              </li>
              <li>
                <Link to="/merchant" className="hover:text-primary-container transition-colors">
                  {t('customer:footer.merchantPortal')}
                </Link>
              </li>
              <li>
                <Link to="/shops" className="hover:text-primary-container transition-colors">
                  {t('customer:footer.browseShops')}
                </Link>
              </li>
              <li>
                <Link
                  to="/products?hasOffer=true"
                  className="hover:text-primary-container transition-colors"
                >
                  {t('customer:footer.specialOffers')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-3 text-start">
            <h2 className="text-label-lg font-bold text-primary-container">
              {t('customer:footer.mobileAppTitle')}
            </h2>
            <p className="text-body-md text-on-surface-variant">
              {t('customer:footer.mobileAppDesc')}
            </p>
            <div className="flex flex-col gap-2">
              <div className="bg-surface-container px-4 py-2.5 rounded-md flex items-center gap-3">
                <Icon name="phone_iphone" size={22} mirrorInRtl={false} />
                <div className="text-start leading-tight">
                  <span className="block text-body-sm text-outline">
                    {t('customer:footer.downloadFrom')}
                  </span>
                  <span className="text-label-md font-bold text-on-surface">
                    App Store
                  </span>
                </div>
              </div>
              <div className="bg-surface-container px-4 py-2.5 rounded-md flex items-center gap-3">
                <Icon name="android" size={22} mirrorInRtl={false} />
                <div className="text-start leading-tight">
                  <span className="block text-body-sm text-outline">
                    {t('customer:footer.downloadFrom')}
                  </span>
                  <span className="text-label-md font-bold text-on-surface">
                    Google Play
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-outline-variant/25 bg-surface-container-low py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="max-w-[1440px] mx-auto px-4 lg:px-margin flex flex-col sm:flex-row items-center justify-between gap-3 text-body-sm text-outline">
            <div>{t('customer:footer.rights', { year: currentYear })}</div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-surface-container-lowest px-2.5 py-1 rounded text-on-surface text-label-sm font-bold shadow-sm">
                {t('customer:footer.paymentMethods.cod')}
              </span>
              <span className="bg-surface-container-lowest px-2.5 py-1 rounded text-on-surface text-label-sm font-bold shadow-sm">
                Visa
              </span>
              <span className="bg-surface-container-lowest px-2.5 py-1 rounded text-on-surface text-label-sm font-bold shadow-sm">
                Mastercard
              </span>
              <span className="bg-surface-container-lowest px-2.5 py-1 rounded text-on-surface text-label-sm font-bold shadow-sm">
                {t('customer:footer.paymentMethods.paymob')}
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Hamburger Drawer */}
      <Drawer
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        title={<Logo to="/" />}
        footer={
          <div className="flex items-center justify-between gap-2">
            <LanguageSwitcher />
            {user ? (
              <Button variant="danger-tonal" size="sm" onClick={logout}>
                {t('common:actions.logout')}
              </Button>
            ) : (
              <Button as={Link} to="/login" variant="primary" size="sm">
                {t('common:actions.login')}
              </Button>
            )}
          </div>
        }
      >
        <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-md text-label-lg text-on-surface hover:bg-surface-container-low"
          >
            <Icon name="home" size={20} />
            <span>{t('common:nav.home')}</span>
          </Link>
          <Link
            to="/shops"
            className="flex items-center gap-3 px-3 py-2.5 rounded-md text-label-lg text-on-surface hover:bg-surface-container-low"
          >
            <Icon name="storefront" size={20} />
            <span>{t('customer:header.categories.featuredShops')}</span>
          </Link>

          <div className="my-2 border-t border-outline-variant/30 pt-2">
            <div className="px-3 py-1 text-label-sm font-bold text-outline uppercase">
              {t('customer:header.allCategories')}
            </div>
            {navCategories.map((cat) => (
              <Link
                key={cat.id}
                to={cat.to}
                className="flex items-center justify-between px-3 py-2 rounded-md text-body-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              >
                <span>{cat.label}</span>
                <Icon name="chevron_right" size={18} />
              </Link>
            ))}
          </div>

          <div className="my-2 border-t border-outline-variant/30 pt-2">
            <Link
              to="/account"
              className="flex items-center gap-3 px-3 py-2 rounded-md text-body-md text-on-surface hover:bg-surface-container-low"
            >
              <Icon name="person" size={19} />
              <span>{t('customer:header.myAccount')}</span>
            </Link>
            <Link
              to="/orders"
              className="flex items-center gap-3 px-3 py-2 rounded-md text-body-md text-on-surface hover:bg-surface-container-low"
            >
              <Icon name="receipt_long" size={19} />
              <span>{t('customer:header.accountMenu.orders')}</span>
            </Link>
            <Link
              to="/favorites"
              className="flex items-center gap-3 px-3 py-2 rounded-md text-body-md text-on-surface hover:bg-surface-container-low"
            >
              <Icon name="favorite" size={19} />
              <span>{t('customer:header.favorites')}</span>
            </Link>
            <Link
              to="/chats"
              className="flex items-center gap-3 px-3 py-2 rounded-md text-body-md text-on-surface hover:bg-surface-container-low"
            >
              <Icon name="chat_bubble" size={19} />
              <span>{t('customer:header.accountMenu.chats')}</span>
            </Link>
            {user?.role === 'merchant' && (
              <Link
                to="/merchant"
                className="flex items-center gap-3 px-3 py-2 rounded-md text-label-lg font-bold text-secondary hover:bg-secondary-fixed/40"
              >
                <Icon name="dashboard" size={19} />
                <span>{t('customer:header.accountMenu.merchantDashboard')}</span>
              </Link>
            )}
            {(user?.role === 'admin' || user?.role === 'support') && (
              <Link
                to={user.role === 'support' ? '/admin/reports' : '/admin'}
                className="flex items-center gap-3 px-3 py-2 rounded-md text-label-lg font-bold text-secondary hover:bg-secondary-fixed/40"
              >
                <Icon name="admin_panel_settings" size={19} />
                <span>{t('customer:header.accountMenu.adminDashboard')}</span>
              </Link>
            )}
          </div>
        </nav>
      </Drawer>
    </div>
  );
}

export default CustomerLayout;
