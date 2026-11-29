import '../global.css';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { I18nextProvider } from 'react-i18next';
import {
  useFonts,
  Cairo_400Regular,
  Cairo_500Medium,
  Cairo_600SemiBold,
  Cairo_700Bold,
  Cairo_800ExtraBold,
} from '@expo-google-fonts/cairo';

import i18n, { initI18n } from '../src/i18n';
import { QueryProvider } from '../src/api';
import { ToastProvider } from '../src/components/ui';
import { useAuthStore } from '../src/store/authStore';
import { rootStackRoutes } from '../src/routes';
import { useNavigationGuards } from '../src/hooks/useAuthGuard';
import { colors } from '../src/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

function NavigationGuardController({ ready }) {
  useNavigationGuards(ready);
  return null;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Cairo_800ExtraBold,
    Cairo: Cairo_400Regular,
  });

  const [i18nReady, setI18nReady] = useState(false);
  const bootstrap = useAuthStore((s) => s.bootstrap);
  const isBootstrapping = useAuthStore((s) => s.isBootstrapping);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await Promise.all([initI18n(), bootstrap()]);
      } finally {
        if (mounted) {
          setI18nReady(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [bootstrap]);

  const appReady = (fontsLoaded || Boolean(fontError)) && i18nReady && !isBootstrapping;

  useEffect(() => {
    if (appReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [appReady]);

  if (!appReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <I18nextProvider i18n={i18n}>
        <QueryProvider>
          <ToastProvider>
            <View style={{ flex: 1, backgroundColor: colors.surface }}>
              <StatusBar style="dark" backgroundColor={colors.surface} />
              <NavigationGuardController ready={appReady} />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.surface },
                }}
              >
                {rootStackRoutes.map((route) => (
                  <Stack.Screen
                    key={route.name}
                    name={route.name}
                    options={route.options}
                  />
                ))}
              </Stack>
            </View>
          </ToastProvider>
        </QueryProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
}
