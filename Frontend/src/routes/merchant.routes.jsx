import { lazy } from 'react';
import {
  LazyBoundary,
  RequireAuth,
  RequireRole,
} from '../components/guards/RouteGuards';

const MerchantLayout = lazy(() => import('../layouts/MerchantLayout'));
const MerchantPlaceholderPage = lazy(() =>
  import('../pages/merchant/MerchantPlaceholderPage')
);

function renderMerchantPage(pageKey, icon) {
  return (
    <LazyBoundary>
      <MerchantPlaceholderPage pageKey={pageKey} icon={icon} />
    </LazyBoundary>
  );
}

export const merchantRoutes = [
  {
    path: '/merchant',
    element: (
      <RequireAuth>
        <RequireRole roles={['merchant']}>
          <LazyBoundary>
            <MerchantLayout />
          </LazyBoundary>
        </RequireRole>
      </RequireAuth>
    ),
    children: [
      { index: true, element: renderMerchantPage('dashboard', 'dashboard') },
      { path: 'orders', element: renderMerchantPage('orders', 'shopping_bag') },
      { path: 'orders/:id', element: renderMerchantPage('orderDetails', 'receipt_long') },
      { path: 'products', element: renderMerchantPage('products', 'inventory_2') },
      { path: 'products/new', element: renderMerchantPage('productNew', 'add_circle') },
      { path: 'products/:id/edit', element: renderMerchantPage('productEdit', 'edit') },
      { path: 'offers', element: renderMerchantPage('offers', 'local_offer') },
      { path: 'returns', element: renderMerchantPage('returns', 'assignment_return') },
      { path: 'chat', element: renderMerchantPage('chat', 'chat_bubble') },
      { path: 'wallet', element: renderMerchantPage('wallet', 'account_balance_wallet') },
      { path: 'reviews', element: renderMerchantPage('reviews', 'reviews') },
      { path: 'settings', element: renderMerchantPage('settings', 'settings') },
    ],
  },
];

export default merchantRoutes;
