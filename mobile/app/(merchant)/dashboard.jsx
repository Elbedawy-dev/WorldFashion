import React from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, Card, EmptyState, Header, StatusPill } from '../../src/components/ui';
import { useAuthStore } from '../../src/store/authStore';
import { colors } from '../../src/theme/tokens';

export default function MerchantDashboardScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const switchMode = useAuthStore((s) => s.switchMode);

  const handleSwitchToCustomer = async () => {
    await switchMode('customer');
    router.replace('/(customer)/home');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <Header
        title={t('merchant:tabs.dashboard')}
        endActions={
          <StatusPill status="approved" showDot />
        }
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Card>
          <EmptyState
            icon="dashboard"
            title={t('merchant:tabs.dashboard')}
            description={t('merchant:placeholders.foundationReady')}
          />
        </Card>

        <Button
          variant="outline"
          fullWidth
          startIcon="shopping-bag"
          title={t('app.switchToCustomerMode')}
          onPress={handleSwitchToCustomer}
        />
      </ScrollView>
    </View>
  );
}
