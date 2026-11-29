import { create } from 'zustand';
import {
  clearAuthTokens,
  getRefreshToken,
  refreshSessionSingleFlight,
  setAccessToken,
  setRefreshToken,
  setUnauthorizedHandler,
} from '../api/client';
import { authApi } from '../api/common';
import queryClient from '../api/queryClient';

const SUPPORT_ALLOWED_PERMISSIONS = new Set([
  'reports:list',
  'reports:read',
  'reports:resolve_without_violations',
  'shops:list',
  'shops:read_detail',
  'orders:list',
  'orders:read_detail',
  'users:read_basic_info',
]);

export function hasRoleHelper(user, ...roles) {
  if (!user?.role) return false;
  const flatRoles = roles.flat();
  return flatRoles.includes(user.role);
}

export function hasAdminPermission(user, permission) {
  if (!user?.role) return false;
  if (user.role === 'admin') return true;
  if (user.role === 'support') {
    return SUPPORT_ALLOWED_PERMISSIONS.has(permission);
  }
  return false;
}

export function getDefaultRouteForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'support') return '/admin/reports';
  if (role === 'merchant') return '/merchant';
  return '/';
}

let bootstrapInFlight = null;

export const useAuthStore = create((set, get) => {
  setUnauthorizedHandler(() => {
    set({ user: null, status: 'guest', isBootstrapped: true });
    queryClient.clear();
  });

  return {
    user: null,
    status: 'idle', // 'idle' | 'bootstrapping' | 'authenticated' | 'guest'
    isBootstrapped: false,

    bootstrap: async () => {
      if (get().isBootstrapped) return get().user;
      if (bootstrapInFlight) return bootstrapInFlight;

      const storedRefresh = getRefreshToken();
      if (!storedRefresh) {
        set({ user: null, status: 'guest', isBootstrapped: true });
        return null;
      }

      set({ status: 'bootstrapping' });

      bootstrapInFlight = (async () => {
        try {
          await refreshSessionSingleFlight();
          const data = await authApi.me();
          const user = data?.user || null;
          set({
            user,
            status: user ? 'authenticated' : 'guest',
            isBootstrapped: true,
          });
          return user;
        } catch {
          clearAuthTokens();
          set({ user: null, status: 'guest', isBootstrapped: true });
          return null;
        } finally {
          bootstrapInFlight = null;
        }
      })();

      return bootstrapInFlight;
    },

    login: async ({ email, password }) => {
      const data = await authApi.login({ email, password });
      setAccessToken(data.accessToken);
      setRefreshToken(data.refreshToken);
      set({
        user: data.user,
        status: 'authenticated',
        isBootstrapped: true,
      });
      queryClient.invalidateQueries();
      return data.user;
    },

    /**
     * Register ALWAYS creates a customer (never sends "role" per backend rules).
     */
    register: async ({ name, email, phone, password }) => {
      const data = await authApi.register({ name, email, phone, password });
      setAccessToken(data.accessToken);
      setRefreshToken(data.refreshToken);
      set({
        user: data.user,
        status: 'authenticated',
        isBootstrapped: true,
      });
      queryClient.invalidateQueries();
      return data.user;
    },

    logout: async () => {
      const refreshToken = getRefreshToken();
      clearAuthTokens();
      set({ user: null, status: 'guest', isBootstrapped: true });
      queryClient.clear();
      if (refreshToken) {
        try {
          await authApi.logout(refreshToken);
        } catch {
          // Best-effort token revocation on server
        }
      }
    },

    setUser: (user) =>
      set({
        user,
        status: user ? 'authenticated' : 'guest',
      }),

    // Role helpers
    isAuthenticated: () => Boolean(get().user),
    hasRole: (...roles) => hasRoleHelper(get().user, ...roles),
    isCustomer: () => get().user?.role === 'customer',
    isMerchant: () => get().user?.role === 'merchant',
    isAdmin: () => get().user?.role === 'admin',
    isSupport: () => get().user?.role === 'support',
    isStaff: () => hasRoleHelper(get().user, 'admin', 'support'),
    can: (permission) => hasAdminPermission(get().user, permission),
  };
});

export default useAuthStore;
