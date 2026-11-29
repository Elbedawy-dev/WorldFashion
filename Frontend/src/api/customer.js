import apiClient, { unwrap } from './client';

export const customerProductsApi = {
  list: (params) => unwrap(apiClient.get('/products', { params })),
  getById: (id) => unwrap(apiClient.get(`/products/${id}`)),
  listReviews: (id, params) =>
    unwrap(apiClient.get(`/products/${id}/reviews`, { params })),
};

export const customerShopsApi = {
  list: (params) => unwrap(apiClient.get('/shops', { params })),
  getById: (id) => unwrap(apiClient.get(`/shops/${id}`)),
  getBySlug: (slug) =>
    unwrap(apiClient.get(`/shops/by-slug/${encodeURIComponent(slug)}`)),
  listReviews: (id, params) =>
    unwrap(apiClient.get(`/shops/${id}/reviews`, { params })),
  follow: (id) => unwrap(apiClient.post(`/shops/${id}/follow`)),
  unfollow: (id) => unwrap(apiClient.delete(`/shops/${id}/follow`)),
};

export const cartApi = {
  get: () => unwrap(apiClient.get('/cart')),
  addItem: (payload) => unwrap(apiClient.post('/cart/items', payload)),
  updateItem: (itemId, payload) =>
    unwrap(apiClient.patch(`/cart/items/${itemId}`, payload)),
  removeItem: (itemId) => unwrap(apiClient.delete(`/cart/items/${itemId}`)),
  clear: () => unwrap(apiClient.delete('/cart')),
  validateCoupon: (payload) =>
    unwrap(apiClient.post('/cart/coupons/validate', payload)),
};

export const customerOrdersApi = {
  checkout: (payload, idempotencyKey) =>
    unwrap(
      apiClient.post('/orders/checkout', payload, {
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
      })
    ),
  list: (params) => unwrap(apiClient.get('/orders', { params })),
  getById: (id) => unwrap(apiClient.get(`/orders/${id}`)),
  cancelSubOrder: (orderId, subId, payload = {}) =>
    unwrap(
      apiClient.patch(
        `/orders/${orderId}/sub-orders/${subId}/cancel`,
        payload
      )
    ),
};

export const customerReturnsApi = {
  create: (payload) => unwrap(apiClient.post('/returns', payload)),
  list: (params) => unwrap(apiClient.get('/returns', { params })),
  getById: (id) => unwrap(apiClient.get(`/returns/${id}`)),
};

export const customerReviewsApi = {
  create: (payload) => unwrap(apiClient.post('/reviews', payload)),
};

export const favoritesApi = {
  list: (params) => unwrap(apiClient.get('/favorites', { params })),
  add: (productId) => unwrap(apiClient.post(`/favorites/${productId}`)),
  remove: (productId) => unwrap(apiClient.delete(`/favorites/${productId}`)),
};

export const customerMeApi = {
  listFollowing: (params) =>
    unwrap(apiClient.get('/me/following', { params })),
  listAddresses: () => unwrap(apiClient.get('/me/addresses')),
  createAddress: (payload) =>
    unwrap(apiClient.post('/me/addresses', payload)),
  updateAddress: (addressId, payload) =>
    unwrap(apiClient.patch(`/me/addresses/${addressId}`, payload)),
  deleteAddress: (addressId) =>
    unwrap(apiClient.delete(`/me/addresses/${addressId}`)),
};

export const paymentsApi = {
  mockConfirm: (payload) =>
    unwrap(apiClient.post('/payments/mock/confirm', payload)),
};
