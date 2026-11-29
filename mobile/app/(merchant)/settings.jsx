import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, Card, EmptyState, Header, Tabs } from '../../src/components/ui';
import { setAppLanguage } from '../../src/i18n';
import { useAuthStore } from '../../src/store/authStore';
import { colors, fonts } from '../../src/theme/tokens';

export default function MerchantSettingsScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const switchMode = useAuthStore((s) => s.switchMode);
  const logout = useAuthStore((s) => s.logout);

  const handleSwitchToCustomer = async () => {
    await switchMode('customer');
    router.replace('/(customer)/home');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <Header title={t('merchant:tabs.settings')} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Card>
          <EmptyState
            icon="settings"
            title={t('merchant:tabs.settings')}
            description={t('merchant:placeholders.foundationReady')}
          />
        </Card>

        <Button
          variant="primary"
          fullWidth
          startIcon="shopping-bag"
          title={t('app.switchToCustomerMode')}
          onPress={handleSwitchToCustomer}
        />

        <Card style={{ gap: 10 }}>
          <Text
            style={{
              fontFamily: fonts.bold,
              fontSize: 15,
              color: colors.primaryContainer,
            }}
          >
            {t('app.language')}
          </Text>
          <Tabs
            value={i18n.language === 'en' ? 'en' : 'ar'}
            onChange={(lng) => setAppLanguage(lng)}
            tabs={[
              { value: 'ar', label: t('app.arabic') },
              { value: 'en', label: t('app.english') },
            ]}
          />
        </Card>

        <Button
          variant="danger"
          fullWidth
          startIcon="logout"
          title={t('app.logout')}
          onPress={() => logout()}
        />
      </ScrollView>
    </View>
  );
}
