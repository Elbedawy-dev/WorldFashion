export const commonRoutes = [
  {
    name: 'index',
    path: '/',
    area: 'common',
    rootScreen: true,
    authRequired: false,
    options: { headerShown: false },
  },
  {
    name: '(auth)',
    path: '/(auth)',
    area: 'common',
    rootScreen: true,
    authRequired: false,
    guestOnly: true,
    options: { headerShown: false },
  },
  {
    name: 'dev/ui',
    path: '/dev/ui',
    area: 'common',
    rootScreen: true,
    authRequired: false,
    hidden: true,
    options: { headerShown: false },
  },
];

export default commonRoutes;
