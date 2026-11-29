import { create } from 'zustand';
import {
  commonApi,
  queryClient,
  refreshSessionTokens,
  setOnUnauthorized,
  getRefreshToken,
  setTokens,
  clearTokens,
} from '../api';
import {
  getStoredActiveMode,
  setStoredActiveMode,
} from '../api/tokenStorage';

export const useAuthStore = create((set, get) => {
  // Reset store automatically when single-flight refresh rejects with 401
  setOnUnauthorized(() => {
    queryClient.clear();
    set({
      user: null,
      isAuthenticated: false,
      activeMode: 'customer',
      isBootstrapping: false,
      isLoading: false,
    });
  });

  return {
    user: null,
    isAuthenticated: false,
    isBootstrapping: true,
    isLoading: false,
    activeMode: 'customer', // 'customer' | 'merchant'
    pendingMerchantOnboarding: false,

    /**
     * Bootstrap auth session on app startup:
     * 1. Check stored refresh token in SecureStore
     * 2. Rotate via POST /auth/refresh
     * 3. Load profile via GET /auth/me
     */
    bootstrap: async () => {
      try {
        const storedRefresh = await getRefreshToken();
        if (!storedRefresh) {
          await clearTokens();
          set({
            user: null,
            isAuthenticated: false,
            activeMode: 'customer',
            isBootstrapping: false,
          });
          return null;
        }

        await refreshSessionTokens();
        const data = await commonApi.me();
        const user = data?.user || null;

        if (!user) {
          await clearTokens();
          set({
            user: null,
            isAuthenticated: false,
            activeMode: 'customer',
            isBootstrapping: false,
          });
          return null;
        }

        let resolvedMode = 'customer';
        if (user.role === 'merchant') {
          const savedMode = await getStoredActiveMode();
          resolvedMode = savedMode === 'customer' ? 'customer' : 'merchant';
        }

        set({
          user,
          isAuthenticated: true,
          activeMode: resolvedMode,
          isBootstrapping: false,
        });
        return user;
      } catch (err) {
        if (
          err?.status === 401 ||
          err?.status === 403 ||
          err?.code === 'INVALID_REFRESH_TOKEN'
        ) {
          await clearTokens();
        }
        set({
          user: null,
          isAuthenticated: false,
          activeMode: 'customer',
          isBootstrapping: false,
        });
        return null;
      }
    },

    login: async ({ email, password }) => {
      set({ isLoading: true });
      try {
        const data = await commonApi.login({ email, password });
        await setTokens({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        });
        const user = data.user;
        const resolvedMode = user?.role === 'merchant' ? 'merchant' : 'customer';
        await setStoredActiveMode(resolvedMode);

        set({
          user,
          isAuthenticated: true,
          activeMode: resolvedMode,
          isLoading: false,
        });
        return user;
      } catch (err) {
        set({ isLoading: false });
        throw err;
      }
    },

    /**
     * Register ALWAYS creates a customer (never sends `role` to the backend).
     * If `wantsMerchantOnboarding` is true ("صاحب متجر" UI option), caller redirects
     * after registration to merchant onboarding (POST /shops/apply).
     */
    register: async ({
      name,
      email,
      phone,
      password,
      wantsMerchantOnboarding = false,
    }) => {
      set({ isLoading: true });
      try {
        const data = await commonApi.register({
          name,
          email,
          phone,
          password,
        });
        await setTokens({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        });
        const user = data.user;
        await setStoredActiveMode('customer');

        set({
          user,
          isAuthenticated: true,
          activeMode: 'customer',
          pendingMerchantOnboarding: Boolean(wantsMerchantOnboarding),
          isLoading: false,
        });
        return user;
      } catch (err) {
        set({ isLoading: false });
        throw err;
      }
    },

    logout: async () => {
      set({ isLoading: true });
      try {
        const refreshToken = await getRefreshToken();
        if (refreshToken) {
          await commonApi.logout(refreshToken).catch(() => {});
        }
      } finally {
        await clearTokens();
        await setStoredActiveMode(null);
        queryClient.clear();
        set({
          user: null,
          isAuthenticated: false,
          activeMode: 'customer',
          pendingMerchantOnboarding: false,
          isLoading: false,
        });
      }
    },

    setUser: (user) => {
      set({
        user,
        isAuthenticated: Boolean(user),
      });
    },

    switchMode: async (nextMode) => {
      const { user } = get();
      if (nextMode === 'merchant' && user?.role !== 'merchant') {
        return 'customer';
      }
      const mode = nextMode === 'merchant' ? 'merchant' : 'customer';
      await setStoredActiveMode(mode);
      set({ activeMode: mode });
      return mode;
    },

    clearPendingMerchantOnboarding: () => {
      set({ pendingMerchantOnboarding: false });
    },
  };
});

export default useAuthStore;
