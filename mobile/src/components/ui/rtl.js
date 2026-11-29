import { I18nManager, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';

export function useRTL() {
  const { i18n } = useTranslation();
  const isRTL = i18n?.language ? i18n.language === 'ar' : I18nManager.isRTL;
  return isRTL;
}

export function getFlipStyle(shouldFlip) {
  return shouldFlip ? { transform: [{ scaleX: -1 }] } : undefined;
}

/**
 * Formats a number strictly using Western digits (0-9) and thousands separators.
 */
export function formatWesternNumber(value, decimals = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return '0';
  }
  const hasCents = decimals > 0 || Math.round(num * 100) % 100 !== 0;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: hasCents ? Math.max(decimals, 2) : 0,
    maximumFractionDigits: hasCents ? Math.max(decimals, 2) : 0,
  }).format(num);
}

/**
 * Logical text alignment helper that works consistently across iOS, Android, and Web preview.
 */
export function getLogicalTextStyle(isRTL) {
  return {
    writingDirection: isRTL ? 'rtl' : 'ltr',
    textAlign: Platform.OS === 'web' ? 'start' : 'auto',
  };
}
