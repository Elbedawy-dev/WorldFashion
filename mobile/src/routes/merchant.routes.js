export const merchantTabs = [
  {
    name: 'dashboard',
    path: '/(merchant)/dashboard',
    labelKey: 'merchant:tabs.dashboard',
    icon: 'dashboard',
    authRequired: true,
    roles: ['merchant'],
  },
  {
    name: 'orders',
    path: '/(merchant)/orders',
    labelKey: 'merchant:tabs.orders',
    icon: 'receipt-long',
    authRequired: true,
    roles: ['merchant'],
  },
  {
    name: 'products',
    path: '/(merchant)/products',
    labelKey: 'merchant:tabs.products',
    icon: 'checkroom',
    authRequired: true,
    roles: ['merchant'],
  },
  {
    name: 'wallet',
    path: '/(merchant)/wallet',
    labelKey: 'merchant:tabs.wallet',
    icon: 'account-balance-wallet',
    authRequired: true,
    roles: ['merchant'],
  },
  {
    name: 'settings',
    path: '/(merchant)/settings',
    labelKey: 'merchant:tabs.settings',
    icon: 'settings',
    authRequired: true,
    roles: ['merchant'],
  },
];

export const merchantRoutes = [
  {
    name: '(merchant)',
    path: '/(merchant)',
    area: 'merchant',
    rootScreen: true,
    authRequired: true,
    roles: ['merchant'],
    options: { headerShown: false },
  },
  ...merchantTabs.map((tab) => ({
    name: `(merchant)/${tab.name}`,
    path: tab.path,
    area: 'merchant',
    rootScreen: false,
    authRequired: true,
    roles: ['merchant'],
  })),
];

export default merchantRoutes;
