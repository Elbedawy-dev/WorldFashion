import axios from 'axios';
import {
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens,
} from './tokenStorage';
import { normalizeApiError } from './errors';

/**
 * Backend API Base URL:
 * - Default `http://10.0.2.2:5000/api/v1` points Android Emulator to the host PC's localhost:5000.
 * - IMPORTANT FOR REAL PHONES: A physical Android/iOS device on Wi-Fi CANNOT reach 10.0.2.2 or localhost.
 *   Set `EXPO_PUBLIC_API_URL=http://<YOUR_PC_LAN_IP>:5000/api/v1` (e.g. `http://192.168.1.15:5000/api/v1`)
 *   in `mobile/.env` and restart Expo (`npx expo start -c`).
 * - iOS Simulator / local Web preview on the same PC can use `http://localhost:5000/api/v1`.
 */
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:5000/api/v1';

const AUTH_SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
];

let refreshPromise = null;
let onUnauthorizedCallback = null;

export function setOnUnauthorized(callback) {
  onUnauthorizedCallback = callback;
}

function shouldSkipRefresh(url = '') {
  return AUTH_SKIP_REFRESH_PATHS.some((path) => url.includes(path));
}

/**
 * Single-flight refresh token rotation.
 * Parallel 401 responses (and startup bootstrap) await the same promise so a rotating
 * refresh token is never sent twice.
 */
export async function refreshSessionTokens() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const currentRefreshToken = await getRefreshToken();
    if (!currentRefreshToken) {
      throw {
        code: 'INVALID_REFRESH_TOKEN',
        details: [],
        status: 401,
        __isNormalizedApiError: true,
      };
    }

    try {
      const response = await axios.post(
        `${API_BASE_URL}/auth/refresh`,
        { refreshToken: currentRefreshToken },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000,
        }
      );

      const tokens = response?.data?.data;
      if (!tokens?.accessToken || !tokens?.refreshToken) {
        throw {
          code: 'INVALID_REFRESH_TOKEN',
          details: [],
          status: 401,
          __isNormalizedApiError: true,
        };
      }

      await setTokens({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });

      return tokens;
    } catch (err) {
      const normalized = normalizeApiError(err);
      if (
        normalized.status === 401 ||
        normalized.status === 403 ||
        normalized.code === 'INVALID_REFRESH_TOKEN' ||
        normalized.code === 'ACCOUNT_DISABLED'
      ) {
        await clearTokens();
        if (typeof onUnauthorizedCallback === 'function') {
          onUnauthorizedCallback();
        }
      }
      throw normalized;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  async (config) => {
    const token = await getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(normalizeApiError(error))
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !shouldSkipRefresh(originalRequest.url)
    ) {
      originalRequest._retry = true;
      try {
        const tokens = await refreshSessionTokens();
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${tokens.accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        return Promise.reject(normalizeApiError(refreshError));
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);

export async function unwrapData(requestPromise) {
  const response = await requestPromise;
  if (response?.data && Object.prototype.hasOwnProperty.call(response.data, 'data')) {
    return response.data.data;
  }
  return response?.data;
}

export default apiClient;
