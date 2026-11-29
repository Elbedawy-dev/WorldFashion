import apiClient, { unwrapData } from './client';

/**
 * Generates an RFC4122-style UUID v4 for Checkout Idempotency-Key header.
 * Reuse the same key when retrying a single checkout attempt; generate a new key only after definitive completion.
 */
export function generateIdempotencyKey() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const value = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

export const customerApi = {
  // Public Products (/api/v1/products)
  listProducts: (params) => unwrapData(apiClient.get('/products', { params })),
  getProduct: (id) => unwrapData(apiClient.get(`/products/${id}`)),
  listProductReviews: (id, params) =>
    unwrapData(apiClient.get(`/products/${id}/reviews`, { params })),

  // Public Shops (/api/v1/shops)
  getShop: (id) => unwrapData(apiClient.get(`/shops/${id}`)),
  listShopReviews: (id, params) =>
    unwrapData(apiClient.get(`/shops/${id}/reviews`, { params })),

  // Cart (/api/v1/cart)
  getCart: () => unwrapData(apiClient.get('/cart')),
  addCartItem: (payload) => unwrapData(apiClient.post('/cart/items', payload)),
  updateCartItem: (itemId, payload) =>
    unwrapData(apiClient.patch(`/cart/items/${itemId}`, payload)),
  removeCartItem: (itemId) =>
    unwrapData(apiClient.delete(`/cart/items/${itemId}`)),
  clearCart: () => unwrapData(apiClient.delete('/cart')),
  validateCoupon: (payload) =>
    unwrapData(apiClient.post('/cart/coupons/validate', payload)),

  // Customer Orders (/api/v1/orders)
  checkout: (payload, idempotencyKey) =>
    unwrapData(
      apiClient.post('/orders/checkout', payload, {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      })
    ),
  listOrders: (params) => unwrapData(apiClient.get('/orders', { params })),
  getOrder: (id) => unwrapData(apiClient.get(`/orders/${id}`)),
  cancelSubOrder: (orderId, subId, payload = {}) =>
    unwrapData(
      apiClient.patch(`/orders/${orderId}/sub-orders/${subId}/cancel`, payload)
    ),

  // Customer Returns & Reviews (/api/v1/returns & /api/v1/reviews)
  createReturn: (payload) => unwrapData(apiClient.post('/returns', payload)),
  listReturns: (params) => unwrapData(apiClient.get('/returns', { params })),
  getReturn: (id) => unwrapData(apiClient.get(`/returns/${id}`)),
  createReview: (payload) => unwrapData(apiClient.post('/reviews', payload)),
};

export default customerApi;
