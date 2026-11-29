import React from 'react';
import { Text, View } from 'react-native';
import { colors, fonts } from '../../theme/tokens';
import { formatWesternNumber } from './rtl';

export const CURRENCY_LABEL = 'ج.م';

/**
 * Formats EGP amount strictly with Western digits and "ج.م", e.g. 1850 -> "1,850 ج.م"
 */
export function formatMoney(amount, options = {}) {
  const { currency = CURRENCY_LABEL, decimals = 0 } = options;
  const formatted = formatWesternNumber(amount, decimals);
  return `${formatted} ${currency}`;
}

const SIZE_MAP = {
  sm: {
    amountSize: 14,
    amountLine: 20,
    currencySize: 11,
    strikeSize: 11,
  },
  md: {
    amountSize: 18,
    amountLine: 24,
    currencySize: 12,
    strikeSize: 12,
  },
  lg: {
    amountSize: 22,
    amountLine: 28,
    currencySize: 13,
    strikeSize: 13,
  },
  hero: {
    amountSize: 30,
    amountLine: 38,
    currencySize: 15,
    strikeSize: 14,
  },
};

const TONE_MAP = {
  default: colors.primaryContainer,
  accent: colors.secondary,
  muted: colors.onSurfaceVariant,
  inverse: colors.onPrimary,
};

export function Money({
  amount = 0,
  originalAmount,
  size = 'md',
  tone = 'default',
  currency = CURRENCY_LABEL,
  style,
}) {
  const s = SIZE_MAP[size] || SIZE_MAP.md;
  const mainColor = TONE_MAP[tone] || TONE_MAP.default;
  const formattedMain = formatWesternNumber(amount);
  const showOriginal =
    typeof originalAmount === 'number' && originalAmount > Number(amount);

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'baseline',
          flexWrap: 'wrap',
          gap: 6,
        },
        style,
      ]}
    >
      <Text
        style={{
          fontFamily: fonts.extraBold,
          fontSize: s.amountSize,
          lineHeight: s.amountLine,
          color: mainColor,
        }}
      >
        {formattedMain}{' '}
        <Text
          style={{
            fontFamily: fonts.bold,
            fontSize: s.currencySize,
            color:
              tone === 'inverse' ? colors.primaryFixed : colors.onSurfaceVariant,
          }}
        >
          {currency}
        </Text>
      </Text>

      {showOriginal ? (
        <Text
          style={{
            fontFamily: fonts.regular,
            fontSize: s.strikeSize,
            lineHeight: s.strikeSize + 8,
            color: colors.outline,
            textDecorationLine: 'line-through',
          }}
        >
          {`${formatWesternNumber(originalAmount)} ${currency}`}
        </Text>
      ) : null}
    </View>
  );
}

export default Money;
