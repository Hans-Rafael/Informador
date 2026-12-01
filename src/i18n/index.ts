import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en';
import es from './locales/es';
import hi from './locales/hi';
import pt from './locales/pt';

export const LANGUAGES = [
  { code: 'es', label: 'Español' },
  { code: 'en', label: 'English' },
  { code: 'pt', label: 'Português' },
  { code: 'hi', label: 'हिन्दी' },
] as const;
export type LanguageCode = (typeof LANGUAGES)[number]['code'];

const STORAGE_KEY = 'infobarrio:idioma';
const isSupported = (code?: string | null): code is LanguageCode => LANGUAGES.some((l) => l.code === code);

function deviceLanguage(): LanguageCode {
  const code = getLocales()[0]?.languageCode;
  return isSupported(code) ? code : 'es';
}

i18n.use(initReactI18next).init({
  resources: { es: { translation: es }, en: { translation: en }, pt: { translation: pt }, hi: { translation: hi } },
  lng: deviceLanguage(),
  fallbackLng: 'es',
  interpolation: { escapeValue: false },
  returnNull: false,
});

// Si la persona eligió un idioma antes, se aplica apenas se lee del teléfono.
AsyncStorage.getItem(STORAGE_KEY)
  .then((saved) => {
    if (isSupported(saved)) i18n.changeLanguage(saved);
  })
  .catch(() => {});

export function setLanguage(code: LanguageCode) {
  i18n.changeLanguage(code);
  AsyncStorage.setItem(STORAGE_KEY, code).catch(() => {});
}

export default i18n;
