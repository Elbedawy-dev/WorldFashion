import React from 'react';
import { Redirect } from 'expo-router';
import { useAuthStore } from '../src/store/authStore';

export default function IndexRedirect() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const activeMode = useAuthStore((s) => s.activeMode);

  if (isAuthenticated && user?.role === 'merchant' && activeMode === 'merchant') {
    return <Redirect href="/(merchant)/dashboard" />;
  }

  return <Redirect href="/(customer)/home" />;
}
