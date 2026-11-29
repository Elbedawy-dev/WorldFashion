import React, { forwardRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, fonts, radii } from '../../theme/tokens';
import { getLogicalTextStyle, useRTL } from './rtl';

export const Input = forwardRef(function Input(
  {
    label,
    required = false,
    hint,
    error,
    startIcon,
    endIcon,
    onEndIconPress,
    disabled = false,
    containerStyle,
    inputStyle,
    className = '',
    onFocus,
    onBlur,
    ...rest
  },
  ref
) {
  const isRTL = useRTL();
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? colors.error
    : focused
    ? colors.primaryContainer
    : colors.surfaceDim;

  const renderIcon = (icon, iconColor) => {
    if (!icon) return null;
    if (typeof icon === 'string') {
      return <MaterialIcons name={icon} size={20} color={iconColor} />;
    }
    return icon;
  };

  return (
    <View className={className} style={[{ width: '100%', gap: 6 }, containerStyle]}>
      {label ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text
            style={{
              fontFamily: fonts.semiBold,
              fontSize: 13,
              lineHeight: 18,
              color: colors.onSurface,
            }}
          >
            {label}
          </Text>
          {required ? (
            <Text
              style={{
                fontFamily: fonts.bold,
                fontSize: 13,
                color: colors.secondaryContainer,
              }}
            >
              *
            </Text>
          ) : null}
        </View>
      ) : null}

      <View
        style={{
          minHeight: 48,
          borderRadius: radii.md,
          backgroundColor: disabled ? colors.surfaceContainer : colors.surfaceContainerLowest,
          borderWidth: 1.5,
          borderColor,
          flexDirection: 'row',
          alignItems: 'center',
          paddingStart: 14,
          paddingEnd: endIcon ? 8 : 14,
          gap: 10,
          opacity: disabled ? 0.65 : 1,
        }}
      >
        {startIcon ? (
          <View style={{ justifyContent: 'center', alignItems: 'center' }}>
            {renderIcon(
              startIcon,
              error
                ? colors.error
                : focused
                ? colors.primaryContainer
                : colors.onSurfaceVariant
            )}
          </View>
        ) : null}

        <TextInput
          ref={ref}
          editable={!disabled}
          placeholderTextColor={colors.outline}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            {
              flex: 1,
              minHeight: 44,
              paddingVertical: 8,
              fontFamily: fonts.regular,
              fontSize: 14,
              lineHeight: 20,
              color: colors.onSurface,
              outlineStyle: 'none',
            },
            getLogicalTextStyle(isRTL),
            inputStyle,
          ]}
          {...rest}
        />

        {endIcon ? (
          onEndIconPress ? (
            <Pressable
              accessibilityRole="button"
              onPress={onEndIconPress}
              hitSlop={8}
              style={{
                width: 36,
                height: 36,
                borderRadius: radii.default,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {renderIcon(endIcon, colors.onSurfaceVariant)}
            </Pressable>
          ) : (
            <View style={{ paddingEnd: 4 }}>
              {renderIcon(endIcon, colors.onSurfaceVariant)}
            </View>
          )
        ) : null}
      </View>

      {error ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <MaterialIcons name="error-outline" size={15} color={colors.error} />
          <Text
            style={{
              flex: 1,
              fontFamily: fonts.medium,
              fontSize: 12,
              lineHeight: 18,
              color: colors.error,
            }}
          >
            {error}
          </Text>
        </View>
      ) : hint ? (
        <Text
          style={{
            fontFamily: fonts.regular,
            fontSize: 12,
            lineHeight: 18,
            color: colors.onSurfaceVariant,
          }}
        >
          {hint}
        </Text>
      ) : null}
    </View>
  );
});

export default Input;
