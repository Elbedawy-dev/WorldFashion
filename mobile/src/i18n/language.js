import { I18nManager, Platform, DevSettings } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Updates from 'expo-updates';
import * as Localization from 'expo-localization';

export const LANGUAGE_STORAGE_KEY = 'wf_app_language';
export const DEFAULT_LANGUAGE = 'ar';
export const SUPPORTED_LANGUAGES = ['ar', 'en'];

const memoryFallback = {};

async function readStoredValue(key) {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      return memoryFallback[key] || null;
    }
    const available = await SecureStore.isAvailableAsync();
    if (available) {
      return await SecureStore.getItemAsync(key);
    }
    return memoryFallback[key] || null;
  } catch {
    return memoryFallback[key] || null;
  }
}

async function writeStoredValue(key, value) {
  memoryFallback[key] = value;
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
      return;
    }
    const available = await SecureStore.isAvailableAsync();
    if (available) {
      await SecureStore.setItemAsync(key, value);
    }
  } catch {
    // Keep memoryFallback value if secure storage write fails
  }
}

export function getDeviceLocaleCode() {
  try {
    const locales = Localization.getLocales?.() || [];
    return locales[0]?.languageCode || DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

export function applyLayoutDirection(lang) {
  const shouldBeRTL = lang === 'ar';

  I18nManager.allowRTL(shouldBeRTL);
  I18nManager.forceRTL(shouldBeRTL);
  if (typeof I18nManager.swapLeftAndRightInRTL === 'function') {
    I18nManager.swapLeftAndRightInRTL(shouldBeRTL);
  }

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.documentElement.dir = shouldBeRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }

  return shouldBeRTL;
}

export async function getInitialLanguage() {
  const saved = await readStoredValue(LANGUAGE_STORAGE_KEY);
  if (saved && SUPPORTED_LANGUAGES.includes(saved)) {
    return saved;
  }
  return DEFAULT_LANGUAGE;
}

export async function reloadAppForDirectionChange() {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location) {
      window.location.reload();
    }
    return;
  }

  try {
    await Updates.reloadAsync();
    return;
  } catch {
    // In Expo Go / local Metro development, Updates.reloadAsync may reject when expo-updates is not embedded
    if (DevSettings && typeof DevSettings.reload === 'function') {
      DevSettings.reload();
    }
  }
}

export async function switchLanguage(i18nInstance, nextLang, options = { reload: true }) {
  const normalized = SUPPORTED_LANGUAGES.includes(nextLang) ? nextLang : DEFAULT_LANGUAGE;
  const previousRTL = I18nManager.isRTL;
  const nextRTL = normalized === 'ar';

  await writeStoredValue(LANGUAGE_STORAGE_KEY, normalized);
  applyLayoutDirection(normalized);
  await i18nInstance.changeLanguage(normalized);

  if (options.reload && (Platform.OS === 'web' || previousRTL !== nextRTL || options.forceReload)) {
    await reloadAppForDirectionChange();
  }

  return normalized;
}
