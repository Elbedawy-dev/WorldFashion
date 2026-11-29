import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, fonts, radii } from '../../theme/tokens';
import { formatWesternNumber } from './rtl';

/**
 * Dual-purpose Stepper:
 * 1. Quantity stepper (default): <Stepper value={2} min={1} max={10} onChange={setQty} />
 * 2. Multi-step flow indicator (when `steps` array is provided):
 *    <Stepper steps={['بيانات المتجر', 'المستندات', 'التحقق', 'المراجعة']} currentStep={1} />
 */
export function Stepper({
  // Quantity stepper props
  value = 1,
  min = 1,
  max = 99,
  step = 1,
  onChange,
  disabled = false,
  size = 'md',
  // Multi-step indicator props
  steps,
  currentStep = 0,
  style,
}) {
  if (Array.isArray(steps) && steps.length > 0) {
    return (
      <View
        style={[
          {
            width: '100%',
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
          },
          style,
        ]}
      >
        {steps.map((stepItem, index) => {
          const label = typeof stepItem === 'string' ? stepItem : stepItem?.label;
          const isCompleted = index < currentStep;
          const isActive = index === currentStep;

          const circleBg = isCompleted
            ? colors.primaryContainer
            : isActive
            ? colors.secondaryContainer
            : colors.surfaceContainerHighest;

          const circleText =
            isCompleted || isActive ? colors.onPrimary : colors.onSurfaceVariant;

          return (
            <React.Fragment key={String(label || index)}>
              <View
                style={{
                  flex: 1,
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: radii.full,
                    backgroundColor: circleBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {isCompleted ? (
                    <MaterialIcons
                      name="check"
                      size={16}
                      color={colors.onPrimary}
                    />
                  ) : (
                    <Text
                      style={{
                        fontFamily: fonts.bold,
                        fontSize: 13,
                        color: circleText,
                      }}
                    >
                      {index + 1}
                    </Text>
                  )}
                </View>

                {label ? (
                  <Text
                    numberOfLines={2}
                    style={{
                      fontFamily: isActive ? fonts.bold : fonts.medium,
                      fontSize: 11,
                      lineHeight: 15,
                      color: isActive
                        ? colors.primaryContainer
                        : colors.onSurfaceVariant,
                      textAlign: 'center',
                    }}
                  >
                    {label}
                  </Text>
                ) : null}
              </View>

              {index < steps.length - 1 ? (
                <View
                  style={{
                    height: 2,
                    flex: 0.5,
                    marginTop: 14,
                    backgroundColor:
                      index < currentStep
                        ? colors.primaryContainer
                        : colors.surfaceContainerHighest,
                    borderRadius: radii.full,
                  }}
                />
              ) : null}
            </React.Fragment>
          );
        })}
      </View>
    );
  }

  const canDecrement = !disabled && value - step >= min;
  const canIncrement = !disabled && value + step <= max;
  const btnDim = size === 'sm' ? 30 : 36;

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          backgroundColor: colors.surfaceContainerLow,
          borderRadius: radii.md,
          borderWidth: 1,
          borderColor: colors.surfaceContainerHighest,
          padding: 3,
          gap: 6,
          opacity: disabled ? 0.55 : 1,
        },
        style,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Decrease quantity"
        disabled={!canDecrement}
        onPress={() => onChange?.(Math.max(min, value - step))}
        style={({ pressed }) => ({
          width: btnDim,
          height: btnDim,
          borderRadius: radii.default,
          backgroundColor:
            pressed && canDecrement
              ? colors.surfaceContainerHigh
              : colors.surfaceContainerLowest,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: canDecrement ? 1 : 0.4,
        })}
      >
        <MaterialIcons name="remove" size={18} color={colors.primaryContainer} />
      </Pressable>

      <Text
        style={{
          minWidth: 28,
          textAlign: 'center',
          fontFamily: fonts.bold,
          fontSize: size === 'sm' ? 13 : 15,
          color: colors.primaryContainer,
        }}
      >
        {formatWesternNumber(value)}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Increase quantity"
        disabled={!canIncrement}
        onPress={() => onChange?.(Math.min(max, value + step))}
        style={({ pressed }) => ({
          width: btnDim,
          height: btnDim,
          borderRadius: radii.default,
          backgroundColor:
            pressed && canIncrement
              ? colors.primary
              : colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: canIncrement ? 1 : 0.4,
        })}
      >
        <MaterialIcons name="add" size={18} color={colors.onPrimary} />
      </Pressable>
    </View>
  );
}

export default Stepper;
