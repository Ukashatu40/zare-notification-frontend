import { useTranslation } from 'react-i18next';
import { LANGUAGES, setLanguage, type LanguageCode } from '@/i18n';
import { setTheme, useTheme, type ThemeChoice } from '@/lib/theme';
import { Select } from './ui';

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  return (
    <label className="flex items-center gap-2 text-sm text-ink2">
      <span className="w-20 shrink-0">{t('common.language')}</span>
      <Select
        value={i18n.resolvedLanguage}
        onChange={(e) => setLanguage(e.target.value as LanguageCode)}
        className="!py-1.5 !text-sm"
        lang="en"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </Select>
    </label>
  );
}

export function ThemeSwitcher() {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <label className="flex items-center gap-2 text-sm text-ink2">
      <span className="w-20 shrink-0">{t('common.theme')}</span>
      <Select value={theme} onChange={(e) => setTheme(e.target.value as ThemeChoice)} className="!py-1.5 !text-sm">
        <option value="system">{t('common.themeSystem')}</option>
        <option value="light">{t('common.themeLight')}</option>
        <option value="dark">{t('common.themeDark')}</option>
      </Select>
    </label>
  );
}
