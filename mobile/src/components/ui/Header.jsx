import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, fonts, radii } from '../../theme/tokens';
import { getFlipStyle, getLogicalTextStyle, useRTL } from './rtl';

export function Header({
  title,
  subtitle,
  showBack = false,
  onBackPress,
  startAction,
  endActions,
  withSafeArea = true,
  bordered = true,
  style,
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useTranslation();
  const isRTL = useRTL();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          paddingTop: withSafeArea ? insets.top : 0,
          borderBottomWidth: bordered ? 1 : 0,
          borderBottomColor: colors.surfaceContainerHighest,
        },
        style,
      ]}
    >
      <View
        style={{
          minHeight: 58,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}
        >
          {showBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('app.back')}
              onPress={handleBack}
              style={({ pressed }) => ({
                width: 40,
                height: 40,
                borderRadius: radii.md,
                backgroundColor: pressed
                  ? colors.surfaceContainer
                  : colors.surfaceContainerLowest,
                borderWidth: 1,
                borderColor: colors.surfaceContainerHighest,
                alignItems: 'center',
                justifyContent: 'center',
              })}
            >
              {/* arrow-back points left by default; flipping in RTL points right as required */}
              <MaterialIcons
                name="arrow-back"
                size={20}
                color={colors.primaryContainer}
                style={getFlipStyle(isRTL)}
              />
            </Pressable>
          ) : startAction ? (
            startAction
          ) : null}

          <View style={{ flex: 1, alignItems: 'flex-start' }}>
            {title ? (
              <Text
                numberOfLines={1}
                style={[
                  {
                    fontFamily: fonts.bold,
                    fontSize: 18,
                    lineHeight: 26,
                    color: colors.primaryContainer,
                  },
                  getLogicalTextStyle(isRTL),
                ]}
              >
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text
                numberOfLines={1}
                style={[
                  {
                    fontFamily: fonts.regular,
                    fontSize: 12,
                    lineHeight: 18,
                    color: colors.onSurfaceVariant,
                  },
                  getLogicalTextStyle(isRTL),
                ]}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        {endActions ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {endActions}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export default Header;
