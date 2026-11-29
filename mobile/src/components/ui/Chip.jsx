import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, fonts, radii } from '../../theme/tokens';

export function Chip({
  label,
  selected = false,
  icon,
  onPress,
  onRemove,
  disabled = false,
  style,
}) {
  const bg = selected ? colors.primaryContainer : colors.surfaceContainerLowest;
  const textColor = selected ? colors.onPrimary : colors.onSurface;
  const borderColor = selected
    ? colors.primaryContainer
    : colors.surfaceContainerHighest;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          height: 36,
          paddingHorizontal: 14,
          borderRadius: radii.full,
          backgroundColor:
            pressed && !selected ? colors.surfaceContainerLow : bg,
          borderWidth: 1,
          borderColor,
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          gap: 6,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {icon ? (
        <MaterialIcons
          name={icon}
          size={16}
          color={selected ? colors.onPrimary : colors.onSurfaceVariant}
        />
      ) : null}

      <Text
        numberOfLines={1}
        style={{
          fontFamily: selected ? fonts.bold : fonts.semiBold,
          fontSize: 13,
          lineHeight: 18,
          color: textColor,
        }}
      >
        {label}
      </Text>

      {onRemove ? (
        <Pressable
          onPress={(e) => {
            e?.stopPropagation?.();
            onRemove();
          }}
          hitSlop={8}
          accessibilityRole="button"
          style={{
            marginStart: 2,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialIcons name="close" size={15} color={textColor} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

export default Chip;
