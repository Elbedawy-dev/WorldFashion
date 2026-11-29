import React from 'react';
import { Pressable, View } from 'react-native';
import { colors, radii, shadows } from '../../theme/tokens';

const PADDING_MAP = {
  none: 0,
  sm: 12,
  md: 16,
  lg: 20,
};

const VARIANT_MAP = {
  elevated: {
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.surfaceContainerHighest,
    withShadow: true,
  },
  subtle: {
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.surfaceContainer,
    withShadow: false,
  },
  outlined: {
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1.5,
    borderColor: colors.outlineVariant,
    withShadow: false,
  },
  primary: {
    backgroundColor: colors.primaryContainer,
    borderWidth: 0,
    borderColor: 'transparent',
    withShadow: true,
  },
};

export function Card({
  variant = 'elevated',
  padding = 'md',
  onPress,
  children,
  style,
  className = '',
}) {
  const v = VARIANT_MAP[variant] || VARIANT_MAP.elevated;
  const pad = PADDING_MAP[padding] ?? PADDING_MAP.md;

  const baseStyle = [
    {
      borderRadius: radii.lg,
      backgroundColor: v.backgroundColor,
      borderWidth: v.borderWidth,
      borderColor: v.borderColor,
      padding: pad,
      overflow: 'hidden',
    },
    v.withShadow ? shadows.card : null,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        className={className}
        style={({ pressed }) => [
          ...baseStyle,
          pressed ? { opacity: 0.92 } : null,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View className={className} style={baseStyle}>
      {children}
    </View>
  );
}

export default Card;
