import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, fonts } from '../../theme/tokens';
import { formatWesternNumber } from './rtl';

export function Rating({
  value = 0,
  max = 5,
  count,
  size = 18,
  showValue = true,
  interactive = false,
  onChange,
  style,
}) {
  const numericValue = Math.max(0, Math.min(max, Number(value) || 0));

  const renderStar = (starIndex) => {
    const starNumber = starIndex + 1;
    let iconName = 'star-border';
    if (numericValue >= starNumber - 0.25) {
      iconName = 'star';
    } else if (numericValue >= starNumber - 0.75) {
      iconName = 'star-half';
    }

    const filled = iconName !== 'star-border';
    const starNode = (
      <MaterialIcons
        name={iconName}
        size={size}
        color={filled ? colors.secondaryContainer : colors.outlineVariant}
      />
    );

    if (interactive) {
      return (
        <Pressable
          key={starNumber}
          accessibilityRole="button"
          accessibilityLabel={`Rate ${starNumber}`}
          hitSlop={6}
          onPress={() => onChange?.(starNumber)}
        >
          {starNode}
        </Pressable>
      );
    }

    return <View key={starNumber}>{starNode}</View>;
  };

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
        {Array.from({ length: max }).map((_, idx) => renderStar(idx))}
      </View>

      {showValue ? (
        <Text
          style={{
            fontFamily: fonts.bold,
            fontSize: Math.max(12, size - 4),
            color: colors.onSurface,
            marginStart: 2,
          }}
        >
          {numericValue.toFixed(1)}
        </Text>
      ) : null}

      {typeof count === 'number' ? (
        <Text
          style={{
            fontFamily: fonts.regular,
            fontSize: Math.max(11, size - 5),
            color: colors.onSurfaceVariant,
          }}
        >
          {`(${formatWesternNumber(count)})`}
        </Text>
      ) : null}
    </View>
  );
}

export default Rating;
