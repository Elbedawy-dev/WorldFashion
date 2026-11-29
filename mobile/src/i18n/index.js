import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager } from 'react-native';

import arCommon from '../locales/ar/common.json';
import arCustomer from '../locales/ar/customer.json';
import arMerchant from '../locales/ar/merchant.json';
import arAdmin from '../locales/ar/admin.json';

import enCommon from '../locales/en/common.json';
import enCustomer from '../locales/en/customer.json';
import enMerchant from '../locales/en/merchant.json';
import enAdmin from '../locales/en/admin.json';

import {
  DEFAULT_LANGUAGE,
  applyLayoutDirection,
  getInitialLanguage,
  switchLanguage as switchLangInternal,
} from './language';

// Ensure Arabic RTL is enabled immediately before first render
applyLayoutDirection(DEFAULT_LANGUAGE);

const resources = {
  ar: {
    common: arCommon,
    customer: arCustomer,
    merchant: arMerchant,
    admin: arAdmin,
    translation: {
      ...arCommon,
      customer: arCustomer,
      merchant: arMerchant,
      admin: arAdmin,
    },
  },
  en: {
    common: enCommon,
    customer: enCustomer,
    merchant: enMerchant,
    admin: enAdmin,
    translation: {
      ...enCommon,
      customer: enCustomer,
      merchant: enMerchant,
      admin: enAdmin,
    },
  },
};

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    compatibilityJSON: 'v3',
    resources,
    lng: DEFAULT_LANGUAGE,
    fallbackLng: DEFAULT_LANGUAGE,
    ns: ['common', 'customer', 'merchant', 'admin', 'translation'],
    defaultNS: 'common',
    fallbackNS: ['translation', 'common', 'customer', 'merchant', 'admin'],
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });
}

export async function initI18n() {
  const initialLang = await getInitialLanguage();
  const shouldBeRTL = initialLang === 'ar';
  const rtlMismatch = I18nManager.isRTL !== shouldBeRTL;

  applyLayoutDirection(initialLang);
  if (i18n.language !== initialLang) {
    await i18n.changeLanguage(initialLang);
  }

  return { language: initialLang, isRTL: shouldBeRTL, rtlMismatch };
}

export async function setAppLanguage(nextLang, options) {
  return switchLangInternal(i18n, nextLang, options);
}

export async function toggleAppLanguage(options) {
  const nextLang = i18n.language === 'ar' ? 'en' : 'ar';
  return switchLangInternal(i18n, nextLang, options);
}

export function isAppRTL() {
  return i18n.language ? i18n.language === 'ar' : I18nManager.isRTL;
}

export default i18n;
