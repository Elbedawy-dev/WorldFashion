import React from 'react';
import { Modal as RNModal, Pressable, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, fonts, radii, shadows } from '../../theme/tokens';
import { Button } from './Button';

export function Modal({
  visible = false,
  onClose,
  title,
  description,
  icon,
  iconTone = 'primary',
  confirmLabel,
  cancelLabel,
  confirmVariant = 'primary',
  confirmLoading = false,
  onConfirm,
  children,
}) {
  const iconColors =
    iconTone === 'danger'
      ? { bg: colors.errorContainer, fg: colors.error }
      : iconTone === 'accent'
      ? { bg: colors.secondaryFixed, fg: colors.secondary }
      : { bg: colors.primaryFixed, fg: colors.primaryContainer };

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(20, 24, 22, 0.5)',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
        }}
      >
        <Pressable
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            start: 0,
            end: 0,
          }}
          onPress={onClose}
        />

        <View
          style={[
            {
              width: '100%',
              maxWidth: 380,
              borderRadius: radii.xl,
              backgroundColor: colors.surfaceContainerLowest,
              padding: 20,
              borderWidth: 1,
              borderColor: colors.surfaceContainerHighest,
              alignItems: 'stretch',
              gap: 14,
            },
            shadows.popover,
          ]}
        >
          {icon ? (
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: radii.full,
                backgroundColor: iconColors.bg,
                alignItems: 'center',
                justifyContent: 'center',
                alignSelf: 'flex-start',
              }}
            >
              <MaterialIcons name={icon} size={24} color={iconColors.fg} />
            </View>
          ) : null}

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

          {description ? (
            <Text
              style={{
                fontFamily: fonts.regular,
                fontSize: 14,
                lineHeight: 22,
                color: colors.onSurfaceVariant,
              }}
            >
              {description}
            </Text>
          ) : null}

          {children}

          {confirmLabel || cancelLabel ? (
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'flex-end',
                gap: 10,
                marginTop: 4,
              }}
            >
              {cancelLabel ? (
                <Button
                  variant="ghost"
                  size="md"
                  title={cancelLabel}
                  onPress={onClose}
                />
              ) : null}
              {confirmLabel ? (
                <Button
                  variant={confirmVariant}
                  size="md"
                  title={confirmLabel}
                  loading={confirmLoading}
                  onPress={onConfirm}
                />
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    </RNModal>
  );
}

export default Modal;
