'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_LOCALE,
  getLocaleOption,
  isLocale,
  LOCALE_STORAGE_KEY,
  LOCALES,
  type Locale,
  type LocaleOption,
} from '@/lib/i18n/types';
import { translate, type TranslationKey } from '@/lib/i18n/dictionaries';

interface I18nContextValue {
  locale: Locale;
  localeOption: LocaleOption;
  locales: readonly LocaleOption[];
  setLocale: (next: Locale) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      try {
        const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
        if (isLocale(stored)) {
          setLocaleState(stored);
          document.documentElement.lang = getLocaleOption(stored).htmlLang;
        } else {
          document.documentElement.lang = getLocaleOption(DEFAULT_LOCALE).htmlLang;
        }
      } catch {
        document.documentElement.lang = getLocaleOption(DEFAULT_LOCALE).htmlLang;
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    const option = getLocaleOption(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = option.htmlLang;
    }
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) => translate(locale, key, params),
    [locale]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      localeOption: getLocaleOption(locale),
      locales: LOCALES,
      setLocale,
      t,
    }),
    [locale, setLocale, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      locale: DEFAULT_LOCALE,
      localeOption: getLocaleOption(DEFAULT_LOCALE),
      locales: LOCALES,
      setLocale: () => {},
      t: (key, params) => translate(DEFAULT_LOCALE, key, params),
    };
  }
  return ctx;
}
