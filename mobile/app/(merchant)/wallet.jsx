import React from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, EmptyState, Header } from '../../src/components/ui';
import { colors } from '../../src/theme/tokens';

export default function MerchantWalletScreen() {
  const { t } = useTranslation();

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <Header title={t('merchant:tabs.wallet')} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Card>
          <EmptyState
            icon="account-balance-wallet"
            title={t('merchant:tabs.wallet')}
            description={t('merchant:placeholders.foundationReady')}
          />
        </Card>
      </ScrollView>
    </View>
  );
}
