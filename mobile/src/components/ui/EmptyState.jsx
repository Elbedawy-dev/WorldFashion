import React from 'react';
import { Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, fonts, radii } from '../../theme/tokens';
import { Button } from './Button';

export function EmptyState({
  icon = 'inventory-2',
  title,
  description,
  actionLabel,
  actionVariant = 'primary',
  onAction,
  style,
}) {
  return (
    <View
      style={[
        {
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 24,
          paddingVertical: 32,
          gap: 12,
        },
        style,
      ]}
    >
      <View
        style={{
          width: 76,
          height: 76,
          borderRadius: radii.full,
          backgroundColor: colors.surfaceContainerHigh,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: 54,
            height: 54,
            borderRadius: radii.full,
            backgroundColor: colors.primaryFixed,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialIcons
            name={icon}
            size={28}
            color={colors.primaryContainer}
          />
        </View>
      </View>

      {title ? (
        <Text
          style={{
            fontFamily: fonts.bold,
            fontSize: 18,
            lineHeight: 26,
            color: colors.primaryContainer,
            textAlign: 'center',
          }}
        >
          {title}
        </Text>
      ) : null}

      {description ? (
        <Text
          style={{
            fontFamily: fonts.regular,
            fontSize: 14,
            lineHeight: 22,
            color: colors.onSurfaceVariant,
            textAlign: 'center',
            maxWidth: 290,
          }}
        >
          {description}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <View style={{ marginTop: 6 }}>
          <Button
            variant={actionVariant}
            title={actionLabel}
            onPress={onAction}
          />
        </View>
      ) : null}
    </View>
  );
}

export default EmptyState;
