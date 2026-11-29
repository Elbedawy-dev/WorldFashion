import apiClient, { unwrap } from './client';

export const authApi = {
  register: ({ name, email, phone, password }) =>
    unwrap(apiClient.post('/auth/register', { name, email, phone, password })),
  login: ({ email, password }) =>
    unwrap(apiClient.post('/auth/login', { email, password })),
  refresh: (refreshToken) =>
    unwrap(apiClient.post('/auth/refresh', { refreshToken })),
  logout: (refreshToken) =>
    unwrap(apiClient.post('/auth/logout', { refreshToken })),
  me: () => unwrap(apiClient.get('/auth/me')),
};

export const categoriesApi = {
  list: (params) => unwrap(apiClient.get('/categories', { params })),
};

export const metaApi = {
  getMeasurements: () => unwrap(apiClient.get('/meta/measurements')),
};

export const notificationsApi = {
  list: (params) => unwrap(apiClient.get('/notifications', { params })),
  markRead: (id) => unwrap(apiClient.patch(`/notifications/${id}/read`)),
  markAllRead: () => unwrap(apiClient.patch('/notifications/read-all')),
};

export const conversationsApi = {
  startOrGet: (payload) => unwrap(apiClient.post('/conversations', payload)),
  list: (params) => unwrap(apiClient.get('/conversations', { params })),
  listMessages: (id, params) =>
    unwrap(apiClient.get(`/conversations/${id}/messages`, { params })),
  sendMessage: (id, payload) =>
    unwrap(apiClient.post(`/conversations/${id}/messages`, payload)),
  markRead: (id) => unwrap(apiClient.patch(`/conversations/${id}/read`)),
};

export const reportsApi = {
  create: (payload) => unwrap(apiClient.post('/reports', payload)),
};

export const devicesApi = {
  register: (payload) => unwrap(apiClient.post('/devices', payload)),
  unregister: (token) =>
    unwrap(apiClient.delete(`/devices/${encodeURIComponent(token)}`)),
};
