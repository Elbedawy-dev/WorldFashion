import { createBrowserRouter } from 'react-router-dom';
import { customerRoutes } from './customer.routes';
import { merchantRoutes } from './merchant.routes';
import { adminRoutes } from './admin.routes';
import { commonRoutes } from './common.routes';

export const routes = [...customerRoutes, ...merchantRoutes, ...adminRoutes, ...commonRoutes];

export const router = createBrowserRouter(routes);

export default router;
