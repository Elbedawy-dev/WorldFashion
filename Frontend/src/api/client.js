import axios from 'axios';
import { translateError } from '../i18n';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const REFRESH_STORAGE_KEY = 'wf_refresh_token';

let accessToken = null;
let refreshPromise = null;
let unauthorizedHandler = null;

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token) {
  accessToken = token || null;
}

export function getRefreshToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(REFRESH_STORAGE_KEY);
}

export function setRefreshToken(token) {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(REFRESH_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(REFRESH_STORAGE_KEY);
  }
}

export function clearAuthTokens() {
  accessToken = null;
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(REFRESH_STORAGE_KEY);
  }
}

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

/**
 * Normalize any Axios/network/API error to { code, details }.
 */
export function normalizeApiError(error) {
  if (
    error &&
    typeof error === 'object' &&
    typeof error.code === 'string' &&
    !error.isAxiosError
  ) {
    const normalized = { code: error.code };
    if (error.details !== undefined) normalized.details = error.details;
    return normalized;
  }

  if (!error?.response) {
    return { code: 'NETWORK' };
  }

  const payload = error.response.data;
  const code =
    typeof payload?.code === 'string' && payload.code.trim()
      ? payload.code.trim()
      : 'UNKNOWN';

  const normalized = { code };
  if (payload?.details !== undefined) {
    normalized.details = payload.details;
  }
  return normalized;
}

/**
 * Helper to bind VALIDATION_ERROR details = [{ field, code }] onto react-hook-form setError.
 */
export function applyValidationErrors(error, setError) {
  if (
    !error ||
    error.code !== 'VALIDATION_ERROR' ||
    !Array.isArray(error.details) ||
    typeof setError !== 'function'
  ) {
    return false;
  }
  let applied = false;
  for (const item of error.details) {
    if (item?.field) {
      setError(item.field, {
        type: 'server',
        message: translateError(item.code || 'INVALID_FORMAT'),
      });
      applied = true;
    }
  }
  return applied;
}

/**
 * Single-flight rotating refresh token exchange.
 * Shared across bootstrap() and 401 response interceptor so concurrent calls never
 * send a stale rotated refresh token.
 */
export function refreshSessionSingleFlight() {
  if (refreshPromise) return refreshPromise;

  const currentRefreshToken = getRefreshToken();
  if (!currentRefreshToken) {
    return Promise.reject({ code: 'UNAUTHORIZED' });
  }

  refreshPromise = axios
    .post(
      `${API_BASE_URL}/auth/refresh`,
      { refreshToken: currentRefreshToken },
      { headers: { 'Content-Type': 'application/json' } }
    )
    .then((res) => {
      const tokens = res.data?.data;
      if (!tokens?.accessToken || !tokens?.refreshToken) {
        throw { code: 'INVALID_REFRESH_TOKEN' };
      }
      setAccessToken(tokens.accessToken);
      setRefreshToken(tokens.refreshToken);
      return tokens.accessToken;
    })
    .catch((err) => {
      clearAuthTokens();
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
      throw normalizeApiError(err);
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (accessToken && !config._skipAuth) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

const AUTH_BYPASS_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;
    const requestUrl = originalRequest?.url || '';
    const isAuthEndpoint = AUTH_BYPASS_PATHS.some((path) => requestUrl.includes(path));

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint &&
      getRefreshToken()
    ) {
      originalRequest._retry = true;
      try {
        const newAccessToken = await refreshSessionSingleFlight();
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        return Promise.reject(normalizeApiError(refreshError));
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);

export function unwrap(requestPromise) {
  return requestPromise.then((res) => res.data?.data ?? res.data);
}

export default apiClient;
