import apiClient, { unwrapData } from './client';

export const adminApi = {
  ping: () => unwrapData(apiClient.get('/admin/ping')),
  getStats: () => unwrapData(apiClient.get('/admin/stats')),
  listShops: (params) => unwrapData(apiClient.get('/admin/shops', { params })),
  getShop: (id) => unwrapData(apiClient.get(`/admin/shops/${id}`)),
  listReports: (params) =>
    unwrapData(apiClient.get('/admin/reports', { params })),
  listOrders: (params) =>
    unwrapData(apiClient.get('/admin/orders', { params })),
};

export default adminApi;
