import { Suspense } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  getDefaultRouteForRole,
  hasAdminPermission,
  hasRoleHelper,
  useAuthStore,
} from '../../stores/authStore';
import { Skeleton } from '../ui';

export function PageLoader() {
  return (
    <div className="w-full max-w-[1200px] mx-auto p-6 flex flex-col gap-4">
      <Skeleton className="h-10 w-64" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export function LazyBoundary({ children }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

export function RequireAuth({ children }) {
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const isBootstrapped = useAuthStore((s) => s.isBootstrapped);

  if (!isBootstrapped) {
    return <PageLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children || <Outlet />;
}

export function RequireRole({ roles = [], permission, children }) {
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const isBootstrapped = useAuthStore((s) => s.isBootstrapped);

  if (!isBootstrapped) {
    return <PageLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles.length > 0 && !hasRoleHelper(user, roles)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  if (permission && !hasAdminPermission(user, permission)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return children || <Outlet />;
}
