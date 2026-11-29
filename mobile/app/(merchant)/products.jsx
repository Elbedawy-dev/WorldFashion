import React from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, EmptyState, Header } from '../../src/components/ui';
import { colors } from '../../src/theme/tokens';

export default function MerchantProductsScreen() {
  const { t } = useTranslation();

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <Header title={t('merchant:tabs.products')} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Card>
          <EmptyState
            icon="checkroom"
            title={t('merchant:tabs.products')}
            description={t('merchant:placeholders.foundationReady')}
          />
        </Card>
      </ScrollView>
    </View>
  );
}
