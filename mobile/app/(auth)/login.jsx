import React from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, Card, EmptyState, Header } from '../../src/components/ui';
import { colors } from '../../src/theme/tokens';

export default function LoginPlaceholderScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <Header
        showBack
        title={t('app.login')}
        subtitle={t('app.tagline')}
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Card>
          <EmptyState
            icon="lock-outline"
            title={t('app.login')}
            description={t('customer:placeholders.foundationReady')}
            actionLabel={t('app.register')}
            actionVariant="accent"
            onAction={() => router.push('/(auth)/register')}
          />
        </Card>
        <Button
          variant="outline"
          fullWidth
          startIcon="storefront"
          title={t('customer:placeholders.browseShops')}
          onPress={() => router.replace('/(customer)/home')}
        />
      </ScrollView>
    </View>
  );
}
