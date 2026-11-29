import apiClient, { unwrapData } from './client';

export const commonApi = {
  // Authentication (/api/v1/auth)
  register: (payload) => unwrapData(apiClient.post('/auth/register', payload)),
  login: (payload) => unwrapData(apiClient.post('/auth/login', payload)),
  refresh: (refreshToken) =>
    unwrapData(apiClient.post('/auth/refresh', { refreshToken })),
  logout: (refreshToken) =>
    unwrapData(apiClient.post('/auth/logout', { refreshToken })),
  me: () => unwrapData(apiClient.get('/auth/me')),

  // Notifications & Devices (/api/v1/notifications & /api/v1/devices)
  listNotifications: (params) =>
    unwrapData(apiClient.get('/notifications', { params })),
  markNotificationRead: (id) =>
    unwrapData(apiClient.patch(`/notifications/${id}/read`)),
  markAllNotificationsRead: () =>
    unwrapData(apiClient.patch('/notifications/read-all')),
  registerDevice: (payload) =>
    unwrapData(apiClient.post('/devices', payload)),
  unregisterDevice: (token) =>
    unwrapData(apiClient.delete(`/devices/${encodeURIComponent(token)}`)),

  // Chat & Conversations (/api/v1/conversations)
  startOrGetConversation: (payload) =>
    unwrapData(apiClient.post('/conversations', payload)),
  listConversations: (params) =>
    unwrapData(apiClient.get('/conversations', { params })),
  listMessages: (conversationId, params) =>
    unwrapData(
      apiClient.get(`/conversations/${conversationId}/messages`, { params })
    ),
  sendMessage: (conversationId, payload) =>
    unwrapData(
      apiClient.post(`/conversations/${conversationId}/messages`, payload)
    ),
  markConversationRead: (conversationId) =>
    unwrapData(apiClient.patch(`/conversations/${conversationId}/read`)),

  // Reports (/api/v1/reports)
  createReport: (payload) => unwrapData(apiClient.post('/reports', payload)),
};

export default commonApi;
