import { useCallback, useEffect } from 'react';
import { usePathname, useRouter, useSegments } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import { isProtectedCustomerPath } from '../routes';

/**
 * Imperative guard hook for actions inside public screens (e.g. Add to Cart, Message Shop,
 * Checkout, Account actions). Sends unauthenticated users to /(auth)/login.
 */
export function useAuthGuard() {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const requireAuth = useCallback(
    (callback, redirectPath) => {
      if (!isAuthenticated) {
        router.push({
          pathname: '/(auth)/login',
          params: { redirect: redirectPath || pathname || '/(customer)/home' },
        });
        return false;
      }
      if (typeof callback === 'function') {
        callback();
      }
      return true;
    },
    [isAuthenticated, pathname, router]
  );

  return { isAuthenticated, requireAuth };
}

/**
 * Global declarative route guard mounted inside root _layout.jsx.
 */
export function useNavigationGuards(ready) {
  const router = useRouter();
  const segments = useSegments();
  const pathname = usePathname();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isBootstrapping = useAuthStore((s) => s.isBootstrapping);
  const user = useAuthStore((s) => s.user);
  const activeMode = useAuthStore((s) => s.activeMode);

  useEffect(() => {
    if (!ready || isBootstrapping) {
      return;
    }

    const firstSegment = segments[0];

    // Hidden dev showcase screen is always accessible
    if (firstSegment === 'dev' || pathname?.startsWith('/dev')) {
      return;
    }

    // Authenticated user visiting (auth) -> route to their active home
    if (firstSegment === '(auth)' && isAuthenticated) {
      if (user?.role === 'merchant' && activeMode === 'merchant') {
        router.replace('/(merchant)/dashboard');
      } else {
        router.replace('/(customer)/home');
      }
      return;
    }

    // Guard (merchant) group
    if (firstSegment === '(merchant)') {
      if (!isAuthenticated) {
        router.replace('/(auth)/login');
        return;
      }
      if (user?.role !== 'merchant') {
        router.replace('/(customer)/home');
        return;
      }
      return;
    }

    // Guard protected customer routes for unauthenticated guests
    if (!isAuthenticated && isProtectedCustomerPath(pathname)) {
      router.replace({
        pathname: '/(auth)/login',
        params: { redirect: pathname },
      });
    }
  }, [
    ready,
    isBootstrapping,
    isAuthenticated,
    user,
    activeMode,
    segments,
    pathname,
    router,
  ]);
}

export default useAuthGuard;
