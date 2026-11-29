import React from 'react';
import { Text, View } from 'react-native';
import { colors, fonts, radii } from '../../theme/tokens';
import { formatWesternNumber } from './rtl';

const VARIANT_PALETTE = {
  accent: {
    bg: colors.secondaryContainer,
    text: colors.onSecondary,
  },
  primary: {
    bg: colors.primaryContainer,
    text: colors.onPrimary,
  },
  danger: {
    bg: colors.error,
    text: colors.onError,
  },
  success: {
    bg: colors.success,
    text: '#ffffff',
  },
  neutral: {
    bg: colors.surfaceContainerHighest,
    text: colors.onSurface,
  },
};

export function Badge({
  count,
  maxCount = 99,
  label,
  dot = false,
  variant = 'accent',
  children,
  style,
}) {
  const palette = VARIANT_PALETTE[variant] || VARIANT_PALETTE.accent;

  const hasCount = typeof count === 'number' && count > 0;
  const displayText =
    label !== undefined
      ? String(label)
      : hasCount
      ? count > maxCount
        ? `${formatWesternNumber(maxCount)}+`
        : formatWesternNumber(count)
      : null;

  const shouldRenderBadge = dot || displayText !== null;

  const badgeElement = shouldRenderBadge ? (
    dot ? (
      <View
        style={[
          {
            width: 9,
            height: 9,
            borderRadius: radii.full,
            backgroundColor: palette.bg,
            borderWidth: 1.5,
            borderColor: colors.surface,
          },
          !children ? style : null,
        ]}
      />
    ) : (
      <View
        style={[
          {
            minWidth: 20,
            height: 20,
            paddingHorizontal: 6,
            borderRadius: radii.full,
            backgroundColor: palette.bg,
            alignItems: 'center',
            justifyContent: 'center',
          },
          !children ? style : null,
        ]}
      >
        <Text
          numberOfLines={1}
          style={{
            fontFamily: fonts.bold,
            fontSize: 11,
            lineHeight: 14,
            color: palette.text,
          }}
        >
          {displayText}
        </Text>
      </View>
    )
  ) : null;

  if (!children) {
    return badgeElement;
  }

  return (
    <View style={[{ position: 'relative', alignSelf: 'flex-start' }, style]}>
      {children}
      {badgeElement ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: dot ? -2 : -6,
            end: dot ? -2 : -6,
          }}
        >
          {badgeElement}
        </View>
      ) : null}
    </View>
  );
}

export default Badge;
