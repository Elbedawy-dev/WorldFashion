import React, { forwardRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, fonts, radii } from '../../theme/tokens';
import { getLogicalTextStyle, useRTL } from './rtl';

export const Textarea = forwardRef(function Textarea(
  {
    label,
    required = false,
    hint,
    error,
    maxLength,
    value,
    onChangeText,
    disabled = false,
    minHeight = 112,
    containerStyle,
    inputStyle,
    onFocus,
    onBlur,
    ...rest
  },
  ref
) {
  const isRTL = useRTL();
  const [focused, setFocused] = useState(false);
  const currentLength = typeof value === 'string' ? value.length : 0;

  const borderColor = error
    ? colors.error
    : focused
    ? colors.primaryContainer
    : colors.surfaceDim;

  return (
    <View style={[{ width: '100%', gap: 6 }, containerStyle]}>
      {label || maxLength ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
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
          ) : (
            <View />
          )}

          {maxLength ? (
            <Text
              style={{
                fontFamily: fonts.medium,
                fontSize: 11,
                lineHeight: 16,
                color: colors.outline,
              }}
            >
              {`${currentLength}/${maxLength}`}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View
        style={{
          minHeight,
          borderRadius: radii.md,
          backgroundColor: disabled ? colors.surfaceContainer : colors.surfaceContainerLowest,
          borderWidth: 1.5,
          borderColor,
          paddingHorizontal: 14,
          paddingVertical: 10,
          opacity: disabled ? 0.65 : 1,
        }}
      >
        <TextInput
          ref={ref}
          multiline
          editable={!disabled}
          maxLength={maxLength}
          value={value}
          onChangeText={onChangeText}
          textAlignVertical="top"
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
              minHeight: minHeight - 24,
              fontFamily: fonts.regular,
              fontSize: 14,
              lineHeight: 22,
              color: colors.onSurface,
              outlineStyle: 'none',
            },
            getLogicalTextStyle(isRTL),
            inputStyle,
          ]}
          {...rest}
        />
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

export default Textarea;
