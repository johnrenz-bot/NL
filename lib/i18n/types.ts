export type Locale = 'en' | 'fil' | 'ko';

export interface LocaleOption {
  code: Locale;
  label: string;
  nativeLabel: string;
  flag: string;
  htmlLang: string;
}

export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_STORAGE_KEY = 'nathlee_locale';

export const LOCALES: readonly LocaleOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', flag: '', htmlLang: 'en' },
  { code: 'fil', label: 'Filipino', nativeLabel: 'Filipino', flag: '', htmlLang: 'tl' },
  { code: 'ko', label: 'Korean', nativeLabel: '???', flag: '', htmlLang: 'ko' },
] as const;

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'fil' || value === 'ko';
}

export function getLocaleOption(locale: Locale): LocaleOption {
  return LOCALES.find((item) => item.code === locale) ?? LOCALES[0];
}
