import React from 'react';
import { Tabs, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { customerTabs } from '../../src/routes/customer.routes';
import { useAuthStore } from '../../src/store/authStore';
import { colors, fonts, shadows } from '../../src/theme/tokens';

export default function CustomerTabsLayout() {
  const { t } = useTranslation();
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.secondaryContainer,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarStyle: [
          {
            backgroundColor: colors.surfaceContainerLowest,
            borderTopColor: colors.surfaceContainerHighest,
            borderTopWidth: 1,
            height: 72,
            paddingTop: 6,
            paddingBottom: 8,
          },
          shadows.floating,
        ],
        tabBarItemStyle: {
          paddingVertical: 2,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bold,
          fontSize: 11,
          lineHeight: 16,
        },
      }}
    >
      {customerTabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.labelKey),
            tabBarIcon: ({ color }) => (
              <MaterialIcons name={tab.icon} size={23} color={color} />
            ),
          }}
          listeners={
            tab.authRequired
              ? {
                  tabPress: (e) => {
                    if (!isAuthenticated) {
                      e.preventDefault();
                      router.push({
                        pathname: '/(auth)/login',
                        params: { redirect: tab.path },
                      });
                    }
                  },
                }
              : undefined
          }
        />
      ))}
    </Tabs>
  );
}
