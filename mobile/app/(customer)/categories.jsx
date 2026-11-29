import React from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, EmptyState, Header } from '../../src/components/ui';
import { colors } from '../../src/theme/tokens';

export default function CustomerCategoriesScreen() {
  const { t } = useTranslation();

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <Header
        title={t('customer:tabs.categories')}
        subtitle={t('customer:placeholders.browseShops')}
      />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Card>
          <EmptyState
            icon="grid-view"
            title={t('customer:tabs.categories')}
            description={t('customer:placeholders.foundationReady')}
          />
        </Card>
      </ScrollView>
    </View>
  );
}
