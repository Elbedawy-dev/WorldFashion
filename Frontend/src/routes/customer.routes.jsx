import { lazy } from 'react';
import { LazyBoundary, RequireAuth } from '../components/guards/RouteGuards';

const CustomerLayout = lazy(() => import('../layouts/CustomerLayout'));
const CustomerPlaceholderPage = lazy(() =>
  import('../pages/customer/CustomerPlaceholderPage')
);

function renderCustomerPage(pageKey, icon) {
  return (
    <LazyBoundary>
      <CustomerPlaceholderPage pageKey={pageKey} icon={icon} />
    </LazyBoundary>
  );
}

export const customerRoutes = [
  {
    path: '/',
    element: (
      <LazyBoundary>
        <CustomerLayout />
      </LazyBoundary>
    ),
    children: [
      { index: true, element: renderCustomerPage('home', 'storefront') },
      { path: 'products', element: renderCustomerPage('products', 'checkroom') },
      { path: 'products/:id', element: renderCustomerPage('productDetails', 'styler') },
      { path: 'shops', element: renderCustomerPage('shops', 'store') },
      { path: 'shops/:id', element: renderCustomerPage('shopDetails', 'storefront') },
      { path: 'cart', element: renderCustomerPage('cart', 'shopping_bag') },
      { path: 'login', element: renderCustomerPage('login', 'login') },
      { path: 'register', element: renderCustomerPage('register', 'person_add') },

      // Authenticated customer routes
      {
        element: <RequireAuth />,
        children: [
          { path: 'checkout', element: renderCustomerPage('checkout', 'payments') },
          { path: 'account', element: renderCustomerPage('account', 'person') },
          { path: 'orders', element: renderCustomerPage('orders', 'receipt_long') },
          { path: 'orders/:id', element: renderCustomerPage('orderDetails', 'receipt') },
          { path: 'returns', element: renderCustomerPage('returns', 'assignment_return') },
          { path: 'favorites', element: renderCustomerPage('favorites', 'favorite') },
          { path: 'addresses', element: renderCustomerPage('addresses', 'location_on') },
          { path: 'chats', element: renderCustomerPage('chats', 'chat_bubble') },
          { path: 'notifications', element: renderCustomerPage('notifications', 'notifications') },
          { path: 'shops/apply', element: renderCustomerPage('applyShop', 'add_business') },
        ],
      },
    ],
  },
];

export default customerRoutes;
