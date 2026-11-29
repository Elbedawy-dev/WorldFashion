import React from 'react';
import { Text, View } from 'react-native';
import { colors, fonts, radii } from '../../theme/tokens';
import { formatWesternNumber } from './rtl';

const VARIANT_COLORS = {
  primary: colors.primaryContainer,
  accent: colors.secondaryContainer,
  success: colors.success,
  warning: colors.warning,
  danger: colors.error,
};

/**
 * ProgressBar fills naturally from logical start to logical end (right-to-left in RTL, left-to-right in LTR).
 * Supports `autoThreshold` for Merchant Wallet credit limit (warning >= 70%, danger >= 90%).
 */
export function ProgressBar({
  value = 0,
  max = 100,
  label,
  showPercentage = false,
  variant = 'primary',
  autoThreshold = false,
  height = 8,
  style,
}) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, (Number(value) / safeMax) * 100));

  let fillColor = VARIANT_COLORS[variant] || VARIANT_COLORS.primary;
  if (autoThreshold) {
    if (pct >= 90) {
      fillColor = colors.error;
    } else if (pct >= 70) {
      fillColor = colors.warning;
    } else {
      fillColor = colors.primaryContainer;
    }
  }

  return (
    <View style={[{ width: '100%', gap: 6 }, style]}>
      {label || showPercentage ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {label ? (
            <Text
              style={{
                fontFamily: fonts.semiBold,
                fontSize: 12,
                lineHeight: 18,
                color: colors.onSurfaceVariant,
              }}
            >
              {label}
            </Text>
          ) : (
            <View />
          )}

          {showPercentage ? (
            <Text
              style={{
                fontFamily: fonts.bold,
                fontSize: 12,
                lineHeight: 18,
                color: fillColor,
              }}
            >
              {`${formatWesternNumber(Math.round(pct))}%`}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: safeMax, now: Number(value) || 0 }}
        style={{
          width: '100%',
          height,
          borderRadius: radii.full,
          backgroundColor: colors.surfaceContainerHighest,
          overflow: 'hidden',
          flexDirection: 'row',
        }}
      >
        <View
          style={{
            width: `${pct}%`,
            height: '100%',
            borderRadius: radii.full,
            backgroundColor: fillColor,
          }}
        />
      </View>
    </View>
  );
}

export default ProgressBar;
