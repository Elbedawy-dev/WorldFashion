import React from 'react';
import { ScrollView, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Card, EmptyState, Header } from '../../src/components/ui';
import { useAuthStore } from '../../src/store/authStore';
import { colors } from '../../src/theme/tokens';

export default function CustomerOrdersScreen() {
  const { t } = useTranslation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <Header title={t('customer:tabs.orders')} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Card>
          <EmptyState
            icon="local-mall"
            title={t('customer:tabs.orders')}
            description={t('customer:placeholders.foundationReady')}
          />
        </Card>
      </ScrollView>
    </View>
  );
}
