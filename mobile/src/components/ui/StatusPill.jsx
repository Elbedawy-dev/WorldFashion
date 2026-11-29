import React from 'react';
import { Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, fonts, radii } from '../../theme/tokens';

const TONE_MAP = {
  primary: {
    bg: colors.primaryFixed,
    text: colors.onPrimaryFixed,
    dot: colors.primaryContainer,
  },
  accent: {
    bg: colors.secondaryFixed,
    text: colors.onSecondaryFixedVariant,
    dot: colors.secondaryContainer,
  },
  success: {
    bg: colors.tertiaryFixed,
    text: colors.onTertiaryFixed,
    dot: colors.success,
  },
  warning: {
    bg: colors.warningContainer,
    text: colors.onWarningContainer,
    dot: colors.warning,
  },
  danger: {
    bg: colors.errorContainer,
    text: colors.onErrorContainer,
    dot: colors.error,
  },
  neutral: {
    bg: colors.surfaceContainerHigh,
    text: colors.onSurfaceVariant,
    dot: colors.outline,
  },
};

const STATUS_TO_TONE = {
  awaiting_payment: 'warning',
  placed: 'accent',
  ready: 'primary',
  out_for_delivery: 'accent',
  completed: 'success',
  cancelled: 'danger',
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  suspended: 'danger',
  closed: 'neutral',
  draft: 'neutral',
  published: 'success',
  archived: 'neutral',
};

export function StatusPill({
  status,
  label,
  tone,
  icon,
  showDot = true,
  style,
}) {
  const { t } = useTranslation();
  const resolvedToneKey = tone || STATUS_TO_TONE[status] || 'neutral';
  const palette = TONE_MAP[resolvedToneKey] || TONE_MAP.neutral;
  const resolvedLabel =
    label ||
    (status
      ? t(`statuses.${status}`, { defaultValue: status })
      : '');

  return (
    <View
      style={[
        {
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: radii.full,
          backgroundColor: palette.bg,
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          gap: 6,
        },
        style,
      ]}
    >
      {icon ? (
        <MaterialIcons name={icon} size={13} color={palette.text} />
      ) : showDot ? (
        <View
          style={{
            width: 6,
            height: 6,
            borderRadius: radii.full,
            backgroundColor: palette.dot,
          }}
        />
      ) : null}

      <Text
        numberOfLines={1}
        style={{
          fontFamily: fonts.bold,
          fontSize: 11,
          lineHeight: 16,
          color: palette.text,
        }}
      >
        {resolvedLabel}
      </Text>
    </View>
  );
}

export default StatusPill;
