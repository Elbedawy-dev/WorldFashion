import React from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, Card, EmptyState, Header, StatusPill } from '../../src/components/ui';
import { useAuthGuard } from '../../src/hooks/useAuthGuard';
import { colors } from '../../src/theme/tokens';

export default function CustomerHomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isAuthenticated, requireAuth } = useAuthGuard();

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <Header
        title={t('app.name')}
        subtitle={t('app.tagline')}
        endActions={
          <StatusPill
            tone="primary"
            label={t('customer:tabs.home')}
            showDot
          />
        }
      />

      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Card>
          <EmptyState
            icon="storefront"
            title={t('customer:placeholders.browseShops')}
            description={t('customer:placeholders.foundationReady')}
            actionLabel={t('customer:tabs.categories')}
            actionVariant="primary"
            onAction={() => router.push('/(customer)/categories')}
          />
        </Card>

        {!isAuthenticated ? (
          <Card variant="subtle" style={{ gap: 12 }}>
            <Button
              variant="accent"
              fullWidth
              startIcon="shopping-bag"
              title={t('customer:placeholders.checkout')}
              onPress={() => requireAuth(null, '/(customer)/cart')}
            />
          </Card>
        ) : null}
      </ScrollView>
    </View>
  );
}
