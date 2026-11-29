import { lazy } from 'react';
import { LazyBoundary } from '../components/guards/RouteGuards';

const DevUiPage = lazy(() => import('../pages/dev/DevUiPage'));
const NotFoundPage = lazy(() => import('../pages/common/NotFoundPage'));

export const commonRoutes = [
  {
    path: '/dev/ui',
    element: (
      <LazyBoundary>
        <DevUiPage />
      </LazyBoundary>
    ),
  },
  {
    path: '*',
    element: (
      <LazyBoundary>
        <NotFoundPage />
      </LazyBoundary>
    ),
  },
];

export default commonRoutes;
