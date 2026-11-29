import apiClient, { unwrap } from './client';

export const merchantShopApi = {
  apply: (payload) => unwrap(apiClient.post('/shops/apply', payload)),
  getMe: () => unwrap(apiClient.get('/shops/me')),
  updateProfile: (payload) =>
    unwrap(apiClient.patch('/shops/me/profile', payload)),
  getBalance: () => unwrap(apiClient.get('/shops/me/balance')),
  getLedger: (params) => unwrap(apiClient.get('/shops/me/ledger', { params })),
  uploadLogo: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return unwrap(
      apiClient.put('/shops/me/images/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
  },
  uploadCover: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return unwrap(
      apiClient.put('/shops/me/images/cover', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
  },
  addGalleryImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return unwrap(
      apiClient.post('/shops/me/images/gallery', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
  },
  deleteGalleryImage: (publicId) =>
    unwrap(
      apiClient.delete(`/shops/me/images/gallery/${encodeURIComponent(publicId)}`)
    ),
  updateDelivery: (payload) =>
    unwrap(apiClient.patch('/shops/me/delivery', payload)),
  listVerificationDocuments: () =>
    unwrap(apiClient.get('/shops/me/verification-documents')),
  uploadVerificationDocument: (formData) =>
    unwrap(
      apiClient.post('/shops/me/verification-documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    ),
};

export const merchantProductsApi = {
  list: (params) => unwrap(apiClient.get('/shop/products', { params })),
  getById: (id) => unwrap(apiClient.get(`/shop/products/${id}`)),
  create: (payload) => unwrap(apiClient.post('/shop/products', payload)),
  update: (id, payload) =>
    unwrap(apiClient.patch(`/shop/products/${id}`, payload)),
  updateStatus: (id, status) =>
    unwrap(apiClient.patch(`/shop/products/${id}/status`, { status })),
};

export const merchantOrdersApi = {
  list: (params) => unwrap(apiClient.get('/shop/orders', { params })),
  getById: (id) => unwrap(apiClient.get(`/shop/orders/${id}`)),
  updateStatus: (id, payload) =>
    unwrap(apiClient.patch(`/shop/orders/${id}/status`, payload)),
};

export const merchantOffersApi = {
  listOffers: (params) => unwrap(apiClient.get('/shop/offers', { params })),
  getOffer: (id) => unwrap(apiClient.get(`/shop/offers/${id}`)),
  createOffer: (payload) => unwrap(apiClient.post('/shop/offers', payload)),
  updateOffer: (id, payload) =>
    unwrap(apiClient.patch(`/shop/offers/${id}`, payload)),
  deactivateOffer: (id) =>
    unwrap(apiClient.patch(`/shop/offers/${id}/deactivate`)),

  listCoupons: (params) => unwrap(apiClient.get('/shop/coupons', { params })),
  getCoupon: (id) => unwrap(apiClient.get(`/shop/coupons/${id}`)),
  createCoupon: (payload) => unwrap(apiClient.post('/shop/coupons', payload)),
  updateCoupon: (id, payload) =>
    unwrap(apiClient.patch(`/shop/coupons/${id}`, payload)),
  deactivateCoupon: (id) =>
    unwrap(apiClient.patch(`/shop/coupons/${id}/deactivate`)),
};

export const merchantReturnsApi = {
  list: (params) => unwrap(apiClient.get('/shop/returns', { params })),
  decide: (id, payload) =>
    unwrap(apiClient.patch(`/shop/returns/${id}/decision`, payload)),
  markReceived: (id) =>
    unwrap(apiClient.patch(`/shop/returns/${id}/received`)),
};
