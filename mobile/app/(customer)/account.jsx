import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  Avatar,
  Button,
  Card,
  Header,
  Tabs,
  getFlipStyle,
  getLogicalTextStyle,
  useRTL,
  useToast,
} from '../../src/components/ui';
import { setAppLanguage } from '../../src/i18n';
import { useAuthStore } from '../../src/store/authStore';
import { useAuthGuard } from '../../src/hooks/useAuthGuard';
import { colors, fonts, radii } from '../../src/theme/tokens';

export default function CustomerAccountScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const isRTL = useRTL();
  const toast = useToast();

  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const switchMode = useAuthStore((s) => s.switchMode);
  const logout = useAuthStore((s) => s.logout);
  const { requireAuth } = useAuthGuard();

  const handleSwitchToMerchant = async () => {
    await switchMode('merchant');
    router.replace('/(merchant)/dashboard');
  };

  const protectedItems = [
    {
      key: 'profile',
      icon: 'manage-accounts',
      label: t('customer:placeholders.myProfile'),
    },
    {
      key: 'addresses',
      icon: 'location-on',
      label: t('customer:placeholders.addresses'),
    },
    {
      key: 'favorites',
      icon: 'favorite-border',
      label: t('customer:placeholders.favorites'),
    },
    {
      key: 'chats',
      icon: 'forum',
      label: t('customer:placeholders.chats'),
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <Header
        title={t('customer:tabs.account')}
        subtitle={user ? user.email : t('app.guestBanner')}
      />

      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        {/* Profile / Guest Hero Card */}
        <Card style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar
              name={user?.name}
              size="lg"
              verified={Boolean(user)}
            />
            <View style={{ flex: 1, alignItems: 'flex-start' }}>
              <Text
                style={[
                  {
                    fontFamily: fonts.bold,
                    fontSize: 17,
                    lineHeight: 24,
                    color: colors.primaryContainer,
                  },
                  getLogicalTextStyle(isRTL),
                ]}
              >
                {user ? user.name : t('app.name')}
              </Text>
              <Text
                style={[
                  {
                    fontFamily: fonts.regular,
                    fontSize: 13,
                    lineHeight: 20,
                    color: colors.onSurfaceVariant,
                  },
                  getLogicalTextStyle(isRTL),
                ]}
              >
                {user ? t(`roles.${user.role}`) : t('app.guestBanner')}
              </Text>
            </View>
          </View>

          {!isAuthenticated ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button
                variant="accent"
                style={{ flex: 1 }}
                title={t('app.login')}
                onPress={() => router.push('/(auth)/login')}
              />
              <Button
                variant="outline"
                style={{ flex: 1 }}
                title={t('app.register')}
                onPress={() => router.push('/(auth)/register')}
              />
            </View>
          ) : null}

          {/* Reverse Mode Switcher for Merchant Users */}
          {isAuthenticated && user?.role === 'merchant' ? (
            <Button
              variant="primary"
              fullWidth
              startIcon="storefront"
              title={t('app.switchToMerchantMode')}
              onPress={handleSwitchToMerchant}
            />
          ) : null}
        </Card>

        {/* Protected Account Actions */}
        <Card padding="none">
          {protectedItems.map((item, idx) => (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              onPress={() =>
                requireAuth(() => {
                  toast.info(t('customer:placeholders.foundationReady'), item.label);
                }, `/(customer)/account`)
              }
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 14,
                backgroundColor: pressed
                  ? colors.surfaceContainerLow
                  : colors.surfaceContainerLowest,
                borderBottomWidth: idx < protectedItems.length - 1 ? 1 : 0,
                borderBottomColor: colors.surfaceContainer,
              })}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: radii.md,
                    backgroundColor: colors.surfaceContainerHigh,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons
                    name={item.icon}
                    size={20}
                    color={colors.primaryContainer}
                  />
                </View>
                <Text
                  style={{
                    fontFamily: fonts.bold,
                    fontSize: 14,
                    color: colors.onSurface,
                  }}
                >
                  {item.label}
                </Text>
              </View>

              <MaterialIcons
                name="chevron-right"
                size={22}
                color={colors.outline}
                style={getFlipStyle(isRTL)}
              />
            </Pressable>
          ))}
        </Card>

        {/* Language Switcher */}
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <MaterialIcons
              name="translate"
              size={20}
              color={colors.primaryContainer}
            />
            <Text
              style={{
                fontFamily: fonts.bold,
                fontSize: 15,
                color: colors.primaryContainer,
              }}
            >
              {t('app.language')}
            </Text>
          </View>

          <Tabs
            value={i18n.language === 'en' ? 'en' : 'ar'}
            onChange={(lng) => setAppLanguage(lng)}
            tabs={[
              { value: 'ar', label: t('app.arabic') },
              { value: 'en', label: t('app.english') },
            ]}
          />
        </Card>

        {isAuthenticated ? (
          <Button
            variant="danger"
            fullWidth
            startIcon="logout"
            title={t('app.logout')}
            onPress={() => logout()}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}
