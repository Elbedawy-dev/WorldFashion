import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, fonts, radii } from '../../theme/tokens';
import { getFlipStyle, useRTL } from './rtl';

const VARIANT_STYLES = {
  primary: {
    bg: colors.primaryContainer,
    pressedBg: colors.primary,
    borderColor: 'transparent',
    borderWidth: 0,
    textColor: colors.onPrimary,
  },
  accent: {
    bg: colors.secondaryContainer,
    pressedBg: colors.secondary,
    borderColor: 'transparent',
    borderWidth: 0,
    textColor: colors.onSecondary,
  },
  outline: {
    bg: 'transparent',
    pressedBg: colors.surfaceContainer,
    borderColor: colors.primaryContainer,
    borderWidth: 1.5,
    textColor: colors.primaryContainer,
  },
  ghost: {
    bg: 'transparent',
    pressedBg: colors.surfaceContainer,
    borderColor: 'transparent',
    borderWidth: 0,
    textColor: colors.primaryContainer,
  },
  danger: {
    bg: colors.error,
    pressedBg: colors.onErrorContainer,
    borderColor: 'transparent',
    borderWidth: 0,
    textColor: colors.onError,
  },
};

const SIZE_STYLES = {
  sm: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: radii.default,
    fontSize: 13,
    lineHeight: 18,
    iconSize: 16,
    gap: 6,
  },
  md: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: radii.md,
    fontSize: 15,
    lineHeight: 22,
    iconSize: 20,
    gap: 8,
  },
  lg: {
    minHeight: 52,
    paddingHorizontal: 22,
    borderRadius: radii.md,
    fontSize: 16,
    lineHeight: 24,
    iconSize: 22,
    gap: 8,
  },
};

const DIRECTIONAL_ICONS = new Set([
  'arrow-back',
  'arrow-forward',
  'arrow-back-ios',
  'arrow-forward-ios',
  'chevron-left',
  'chevron-right',
  'login',
  'logout',
  'send',
  'open-in-new',
]);

export function Button({
  variant = 'primary',
  size = 'md',
  title,
  children,
  loading = false,
  disabled = false,
  fullWidth = false,
  startIcon,
  endIcon,
  onPress,
  style,
  className = '',
  accessibilityLabel,
}) {
  const isRTL = useRTL();
  const v = VARIANT_STYLES[variant] || VARIANT_STYLES.primary;
  const s = SIZE_STYLES[size] || SIZE_STYLES.md;
  const isDisabled = disabled || loading;
  const label = title ?? children;

  const renderIcon = (iconProp) => {
    if (!iconProp) return null;
    if (typeof iconProp === 'string') {
      const shouldFlip = isRTL && DIRECTIONAL_ICONS.has(iconProp);
      return (
        <MaterialIcons
          name={iconProp}
          size={s.iconSize}
          color={v.textColor}
          style={getFlipStyle(shouldFlip)}
        />
      );
    }
    return iconProp;
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || (typeof label === 'string' ? label : undefined)}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      className={className}
      style={({ pressed }) => [
        {
          minHeight: s.minHeight,
          paddingHorizontal: s.paddingHorizontal,
          borderRadius: s.borderRadius,
          backgroundColor: pressed && !isDisabled ? v.pressedBg : v.bg,
          borderColor: v.borderColor,
          borderWidth: v.borderWidth,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          opacity: isDisabled ? 0.55 : 1,
          gap: s.gap,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={v.textColor} />
      ) : (
        <>
          {renderIcon(startIcon)}
          {typeof label === 'string' ? (
            <Text
              numberOfLines={1}
              style={{
                fontFamily: fonts.bold,
                fontSize: s.fontSize,
                lineHeight: s.lineHeight,
                color: v.textColor,
              }}
            >
              {label}
            </Text>
          ) : (
            label
          )}
          {renderIcon(endIcon)}
        </>
      )}
    </Pressable>
  );
}

export default Button;
