export const customerTabs = [
  {
    name: 'home',
    path: '/(customer)/home',
    labelKey: 'customer:tabs.home',
    icon: 'home',
    authRequired: false,
  },
  {
    name: 'categories',
    path: '/(customer)/categories',
    labelKey: 'customer:tabs.categories',
    icon: 'grid-view',
    authRequired: false,
  },
  {
    name: 'cart',
    path: '/(customer)/cart',
    labelKey: 'customer:tabs.cart',
    icon: 'shopping-bag',
    authRequired: true,
  },
  {
    name: 'orders',
    path: '/(customer)/orders',
    labelKey: 'customer:tabs.orders',
    icon: 'local-mall',
    authRequired: true,
  },
  {
    name: 'account',
    path: '/(customer)/account',
    labelKey: 'customer:tabs.account',
    icon: 'person',
    authRequired: false,
  },
];

export const customerProtectedPrefixes = [
  '/cart',
  '/(customer)/cart',
  '/checkout',
  '/(customer)/checkout',
  '/orders',
  '/(customer)/orders',
  '/chat',
  '/(customer)/chat',
  '/conversations',
  '/(customer)/conversations',
  '/account/profile',
  '/account/addresses',
  '/account/favorites',
  '/(customer)/account/profile',
  '/(customer)/account/addresses',
  '/(customer)/account/favorites',
];

export const customerRoutes = [
  {
    name: '(customer)',
    path: '/(customer)',
    area: 'customer',
    rootScreen: true,
    authRequired: false,
    options: { headerShown: false },
  },
  ...customerTabs.map((tab) => ({
    name: `(customer)/${tab.name}`,
    path: tab.path,
    area: 'customer',
    rootScreen: false,
    authRequired: tab.authRequired,
  })),
];

export default customerRoutes;
