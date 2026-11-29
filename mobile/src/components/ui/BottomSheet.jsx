import React from 'react';
import {
  KeyboardAvoidingView,
  Modal as RNModal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, fonts, radii, shadows } from '../../theme/tokens';

export function BottomSheet({
  visible = false,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxHeight = '82%',
}) {
  return (
    <RNModal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          backgroundColor: 'rgba(20, 24, 22, 0.48)',
        }}
      >
        <Pressable
          style={{ flex: 1 }}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close bottom sheet backdrop"
        />

        <View
          style={[
            {
              backgroundColor: colors.surfaceContainerLowest,
              borderTopStartRadius: radii.xl,
              borderTopEndRadius: radii.xl,
              maxHeight,
              paddingBottom: 24,
              borderTopWidth: 1,
              borderColor: colors.surfaceContainerHighest,
            },
            shadows.floating,
          ]}
        >
          {/* Drag Handle */}
          <View
            style={{
              alignItems: 'center',
              paddingTop: 10,
              paddingBottom: 6,
            }}
          >
            <View
              style={{
                width: 42,
                height: 4,
                borderRadius: radii.full,
                backgroundColor: colors.outlineVariant,
              }}
            />
          </View>

          {title || onClose ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 18,
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: colors.surfaceContainer,
              }}
            >
              <View style={{ flex: 1, paddingEnd: 12, alignItems: 'flex-start' }}>
                {title ? (
                  <Text
                    style={{
                      fontFamily: fonts.bold,
                      fontSize: 18,
                      lineHeight: 26,
                      color: colors.primaryContainer,
                    }}
                  >
                    {title}
                  </Text>
                ) : null}
                {subtitle ? (
                  <Text
                    style={{
                      fontFamily: fonts.regular,
                      fontSize: 12,
                      lineHeight: 18,
                      color: colors.onSurfaceVariant,
                      marginTop: 2,
                    }}
                  >
                    {subtitle}
                  </Text>
                ) : null}
              </View>

              {onClose ? (
                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: radii.full,
                    backgroundColor: colors.surfaceContainer,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons
                    name="close"
                    size={20}
                    color={colors.onSurface}
                  />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: 18,
              paddingTop: 14,
              paddingBottom: 8,
            }}
          >
            {children}
          </ScrollView>

          {footer ? (
            <View
              style={{
                paddingHorizontal: 18,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: colors.surfaceContainer,
              }}
            >
              {footer}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </RNModal>
  );
}

export default BottomSheet;
