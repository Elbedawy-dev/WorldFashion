import apiClient, { unwrapData } from './client';

export const merchantApi = {
  // Shop Onboarding & Management (/api/v1/shops)
  applyForShop: (payload) => unwrapData(apiClient.post('/shops/apply', payload)),
  getMyShop: () => unwrapData(apiClient.get('/shops/me')),
  getMyBalance: () => unwrapData(apiClient.get('/shops/me/balance')),
  getMyLedger: (params) =>
    unwrapData(apiClient.get('/shops/me/ledger', { params })),
  updateDelivery: (payload) =>
    unwrapData(apiClient.patch('/shops/me/delivery', payload)),

  // Shop Images & Verification Documents
  uploadLogo: (formData) =>
    unwrapData(
      apiClient.put('/shops/me/images/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    ),
  uploadCover: (formData) =>
    unwrapData(
      apiClient.put('/shops/me/images/cover', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    ),
  addGalleryImage: (formData) =>
    unwrapData(
      apiClient.post('/shops/me/images/gallery', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    ),
  deleteGalleryImage: (publicId) =>
    unwrapData(
      apiClient.delete(`/shops/me/images/gallery/${encodeURIComponent(publicId)}`)
    ),
  uploadVerificationDocument: (formData) =>
    unwrapData(
      apiClient.post('/shops/me/verification-documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    ),
  listVerificationDocuments: () =>
    unwrapData(apiClient.get('/shops/me/verification-documents')),

  // Merchant Products (/api/v1/shop/products)
  createProduct: (payload) =>
    unwrapData(apiClient.post('/shop/products', payload)),
  listProducts: (params) =>
    unwrapData(apiClient.get('/shop/products', { params })),
  getProduct: (id) => unwrapData(apiClient.get(`/shop/products/${id}`)),
  updateProduct: (id, payload) =>
    unwrapData(apiClient.patch(`/shop/products/${id}`, payload)),
  updateProductStatus: (id, status) =>
    unwrapData(apiClient.patch(`/shop/products/${id}/status`, { status })),

  // Merchant Sub-Orders (/api/v1/shop/orders)
  listOrders: (params) =>
    unwrapData(apiClient.get('/shop/orders', { params })),
  getOrder: (id) => unwrapData(apiClient.get(`/shop/orders/${id}`)),
  updateOrderStatus: (id, payload) =>
    unwrapData(apiClient.patch(`/shop/orders/${id}/status`, payload)),

  // Merchant Offers & Coupons (/api/v1/shop/offers & /api/v1/shop/coupons)
  createOffer: (payload) =>
    unwrapData(apiClient.post('/shop/offers', payload)),
  listOffers: (params) =>
    unwrapData(apiClient.get('/shop/offers', { params })),
  getOffer: (id) => unwrapData(apiClient.get(`/shop/offers/${id}`)),
  updateOffer: (id, payload) =>
    unwrapData(apiClient.patch(`/shop/offers/${id}`, payload)),
  deactivateOffer: (id) =>
    unwrapData(apiClient.patch(`/shop/offers/${id}/deactivate`)),

  createCoupon: (payload) =>
    unwrapData(apiClient.post('/shop/coupons', payload)),
  listCoupons: (params) =>
    unwrapData(apiClient.get('/shop/coupons', { params })),
  getCoupon: (id) => unwrapData(apiClient.get(`/shop/coupons/${id}`)),
  updateCoupon: (id, payload) =>
    unwrapData(apiClient.patch(`/shop/coupons/${id}`, payload)),
  deactivateCoupon: (id) =>
    unwrapData(apiClient.patch(`/shop/coupons/${id}/deactivate`)),

  // Merchant Returns (/api/v1/shop/returns)
  listReturns: (params) =>
    unwrapData(apiClient.get('/shop/returns', { params })),
  decideReturn: (id, payload) =>
    unwrapData(apiClient.patch(`/shop/returns/${id}/decision`, payload)),
  markReturnReceived: (id) =>
    unwrapData(apiClient.patch(`/shop/returns/${id}/received`)),
};

export default merchantApi;
