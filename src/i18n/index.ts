import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { local } from '@/lib/storage';
import en from './locales/en.json';
import ha from './locales/ha.json';
import pcm from './locales/pcm.json';

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ha', label: 'Hausa' },
  { code: 'pcm', label: 'Pidgin' },
] as const;
export type LanguageCode = (typeof LANGUAGES)[number]['code'];

const KEY = 'nc.lang';
const isSupported = (v: string | null): v is LanguageCode => LANGUAGES.some((l) => l.code === v);

function initialLanguage(): LanguageCode {
  const saved = local.get(KEY);
  if (isSupported(saved)) return saved;
  const prefs = typeof navigator === 'undefined' ? [] : navigator.languages;
  for (const p of prefs) {
    const base = p.toLowerCase().split('-')[0] ?? '';
    if (isSupported(base)) return base;
  }
  return 'en';
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ha: { translation: ha }, pcm: { translation: pcm } },
  lng: initialLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // React escapes
  returnNull: false,
});

const applyLang = (lng: string) => {
  document.documentElement.lang = lng;
};
applyLang(i18n.language);
i18n.on('languageChanged', applyLang);

export function setLanguage(code: LanguageCode): void {
  local.set(KEY, code);
  void i18n.changeLanguage(code);
}

export default i18n;
