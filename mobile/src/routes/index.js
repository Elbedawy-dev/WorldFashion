import { commonRoutes } from './common.routes';
import { customerRoutes, customerProtectedPrefixes, customerTabs } from './customer.routes';
import { merchantRoutes, merchantTabs } from './merchant.routes';
import { adminRoutes } from './admin.routes';

// Single-line merge of all area route arrays so parallel agents only edit their own <area>.routes.js
export const routes = [...commonRoutes, ...customerRoutes, ...merchantRoutes, ...adminRoutes];

export const rootStackRoutes = routes.filter((route) => route.rootScreen);

export function isProtectedCustomerPath(pathname = '') {
  return customerProtectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export { customerTabs, merchantTabs, commonRoutes, customerRoutes, merchantRoutes, adminRoutes };
export default routes;
