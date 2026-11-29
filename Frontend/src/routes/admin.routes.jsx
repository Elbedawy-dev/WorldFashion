import { lazy } from 'react';
import {
  LazyBoundary,
  RequireAuth,
  RequireRole,
} from '../components/guards/RouteGuards';

const AdminLayout = lazy(() => import('../layouts/AdminLayout'));
const AdminPlaceholderPage = lazy(() =>
  import('../pages/admin/AdminPlaceholderPage')
);

function renderAdminPage(pageKey, icon, permission) {
  const page = (
    <LazyBoundary>
      <AdminPlaceholderPage pageKey={pageKey} icon={icon} />
    </LazyBoundary>
  );

  if (!permission) return page;
  return (
    <RequireRole roles={['admin', 'support']} permission={permission}>
      {page}
    </RequireRole>
  );
}

export const adminRoutes = [
  {
    path: '/admin',
    element: (
      <RequireAuth>
        <RequireRole roles={['admin', 'support']}>
          <LazyBoundary>
            <AdminLayout />
          </LazyBoundary>
        </RequireRole>
      </RequireAuth>
    ),
    children: [
      {
        index: true,
        element: renderAdminPage('overview', 'grid_view', 'admin:overview'),
      },
      {
        path: 'shops',
        element: renderAdminPage('shops', 'storefront', 'shops:list'),
      },
      {
        path: 'shops/:id',
        element: renderAdminPage('shopDetails', 'verified_user', 'shops:read_detail'),
      },
      {
        path: 'orders',
        element: renderAdminPage('orders', 'receipt_long', 'orders:list'),
      },
      {
        path: 'orders/:id',
        element: renderAdminPage('orderDetails', 'receipt', 'orders:read_detail'),
      },
      {
        path: 'reports',
        element: renderAdminPage('reports', 'gavel', 'reports:list'),
      },
      {
        path: 'violations',
        element: renderAdminPage('violations', 'report_problem', 'violations:create'),
      },
      {
        path: 'commissions',
        element: renderAdminPage('commissions', 'percent', 'commission'),
      },
      {
        path: 'ledger',
        element: renderAdminPage('ledger', 'account_balance_wallet', 'ledger'),
      },
      {
        path: 'users',
        element: renderAdminPage('users', 'group', 'users:create'),
      },
      {
        path: 'document-access-logs',
        element: renderAdminPage(
          'documentLogs',
          'policy',
          'verification_documents'
        ),
      },
    ],
  },
];

export default adminRoutes;
