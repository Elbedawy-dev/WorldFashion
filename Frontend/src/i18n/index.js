import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import arCommon from '../locales/ar/common.json';
import arCustomer from '../locales/ar/customer.json';
import arMerchant from '../locales/ar/merchant.json';
import arAdmin from '../locales/ar/admin.json';

import enCommon from '../locales/en/common.json';
import enCustomer from '../locales/en/customer.json';
import enMerchant from '../locales/en/merchant.json';
import enAdmin from '../locales/en/admin.json';

const STORAGE_KEY = 'wf_lang';

const savedLang =
  typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
const initialLang = savedLang === 'en' ? 'en' : 'ar';

export function applyDocumentDirection(lng) {
  if (typeof document === 'undefined') return;
  const normalized = lng === 'en' ? 'en' : 'ar';
  const dir = normalized === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = normalized;
  document.documentElement.dir = dir;
}

i18n.use(initReactI18next).init({
  resources: {
    ar: {
      common: arCommon,
      customer: arCustomer,
      merchant: arMerchant,
      admin: arAdmin,
    },
    en: {
      common: enCommon,
      customer: enCustomer,
      merchant: enMerchant,
      admin: enAdmin,
    },
  },
  lng: initialLang,
  fallbackLng: 'ar',
  ns: ['common', 'customer', 'merchant', 'admin'],
  defaultNS: 'common',
  fallbackNS: ['common', 'customer', 'merchant', 'admin'],
  interpolation: {
    escapeValue: false,
  },
});

applyDocumentDirection(initialLang);

i18n.on('languageChanged', (lng) => {
  applyDocumentDirection(lng);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, lng);
  }
});

export function translateError(code, fallbackKey = 'errors.UNKNOWN') {
  if (!code) return i18n.t(fallbackKey);
  const key = `errors.${code}`;
  return i18n.exists(key) ? i18n.t(key) : i18n.t(fallbackKey);
}

export default i18n;
