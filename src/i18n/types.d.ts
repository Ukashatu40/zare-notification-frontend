import 'i18next';
import type en from './locales/en.json';

// Compile-time checked translation keys: t('nav.live') is fine, t('nav.lvie') is a type error.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof en };
  }
}
