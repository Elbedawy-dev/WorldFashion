import apiClient, { unwrap } from './client';

export const adminApi = {
  ping: () => unwrap(apiClient.get('/admin/ping')),
  getStats: (params) => unwrap(apiClient.get('/admin/stats', { params })),

  // Shops & Verification
  listShops: (params) => unwrap(apiClient.get('/admin/shops', { params })),
  getShop: (id) => unwrap(apiClient.get(`/admin/shops/${id}`)),
  updateShopStatus: (id, payload) =>
    unwrap(apiClient.patch(`/admin/shops/${id}/status`, payload)),
  listShopDocuments: (shopId) =>
    unwrap(apiClient.get(`/admin/shops/${shopId}/verification-documents`)),
  fetchDocumentBlob: (docId) =>
    apiClient
      .get(`/admin/verification-documents/${docId}/file`, {
        responseType: 'blob',
      })
      .then((res) => res.data),
  listDocumentAccessLogs: (params) =>
    unwrap(apiClient.get('/admin/document-access-logs', { params })),

  // Commissions, Credit Limits, Debts & Ledger
  updateCommission: (shopId, payload) =>
    unwrap(apiClient.patch(`/admin/shops/${shopId}/commission`, payload)),
  updateCreditLimit: (shopId, payload) =>
    unwrap(apiClient.patch(`/admin/shops/${shopId}/credit-limit`, payload)),
  listShopDebts: (params) =>
    unwrap(apiClient.get('/admin/shops/debts', { params })),
  recordDebtPayment: (shopId, payload) =>
    unwrap(apiClient.post(`/admin/shops/${shopId}/ledger/payments`, payload)),
  recordPayout: (shopId, payload) =>
    unwrap(apiClient.post(`/admin/shops/${shopId}/payouts`, payload)),
  listLedger: (params) => unwrap(apiClient.get('/admin/ledger', { params })),

  // Orders
  listOrders: (params) => unwrap(apiClient.get('/admin/orders', { params })),
  getSubOrder: (id) => unwrap(apiClient.get(`/admin/orders/sub-orders/${id}`)),
  overrideSubOrderStatus: (id, payload) =>
    unwrap(apiClient.patch(`/admin/orders/sub-orders/${id}/status`, payload)),

  // Reports & Violations
  listReports: (params) => unwrap(apiClient.get('/admin/reports', { params })),
  getReportConversation: (reportId) =>
    unwrap(apiClient.get(`/admin/reports/${reportId}/conversation`)),
  resolveReport: (reportId, payload) =>
    unwrap(apiClient.patch(`/admin/reports/${reportId}/resolve`, payload)),
  listShopViolations: (shopId, params) =>
    unwrap(apiClient.get(`/admin/shops/${shopId}/violations`, { params })),
  createShopViolation: (shopId, payload) =>
    unwrap(apiClient.post(`/admin/shops/${shopId}/violations`, payload)),

  // Users
  listUsers: (params) => unwrap(apiClient.get('/admin/users', { params })),
  getUser: (id) => unwrap(apiClient.get(`/admin/users/${id}`)),
  createUser: (payload) => unwrap(apiClient.post('/admin/users', payload)),
  setUserActive: (id, payload) =>
    unwrap(apiClient.patch(`/admin/users/${id}/active`, payload)),
};
