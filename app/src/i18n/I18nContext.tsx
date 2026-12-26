import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { catalogs } from './catalog';
import { I18nContext } from './context';
import type { I18nValue } from './context';
import {
  applyDocumentLanguage,
  formatLocalizedDate,
  formatLocalizedTime,
  getDeviceLanguages,
  isLanguagePreference,
  localeFor,
  readLanguagePreference,
  resolveLanguage,
  writeLanguagePreference,
  type LanguagePreference,
} from './language';

type InterpolationValues = Record<string, string | number>;
type PluralKeys = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

function languageStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<LanguagePreference>(() =>
    readLanguagePreference(languageStorage()),
  );
  const [deviceLanguages, setDeviceLanguages] = useState<string[]>(() =>
    typeof window === 'undefined' ? [] : getDeviceLanguages(window.navigator),
  );
  const language = resolveLanguage(preference, deviceLanguages);
  const locale = localeFor(language);

  useEffect(() => {
    applyDocumentLanguage(language, document);
  }, [language]);

  useEffect(() => {
    const refreshFromDevice = () => setDeviceLanguages(getDeviceLanguages(navigator));
    window.addEventListener('languagechange', refreshFromDevice);
    const refreshSavedPreference = (event: StorageEvent) => {
      if (event.key !== 'calrepas.language-preference') return;
      setPreference(isLanguagePreference(event.newValue) ? event.newValue : 'auto');
    };
    window.addEventListener('storage', refreshSavedPreference);
    return () => {
      window.removeEventListener('languagechange', refreshFromDevice);
      window.removeEventListener('storage', refreshSavedPreference);
    };
  }, []);

  const setLanguagePreference = useCallback((next: LanguagePreference) => {
    writeLanguagePreference(next, languageStorage());
    setPreference(next);
    if (next === 'auto') setDeviceLanguages(getDeviceLanguages(navigator));
  }, []);

  const t = useCallback((key: string, values: InterpolationValues = {}) => {
    const template = catalogs[language][key] ?? catalogs.fr[key] ?? key;
    return template.replace(/\{\{([\w.-]+)\}\}/g, (token, name: string) =>
      Object.hasOwn(values, name) ? String(values[name]) : token,
    );
  }, [language]);

  const plural = useCallback((keys: PluralKeys, count: number, values: InterpolationValues = {}) => {
    const category = new Intl.PluralRules(locale).select(count);
    return t(keys[category] ?? keys.other, { ...values, count });
  }, [locale, t]);

  const value = useMemo<I18nValue>(() => ({
    language,
    preference,
    locale,
    setLanguagePreference,
    t,
    plural,
    formatNumber: (number, options) => new Intl.NumberFormat(locale, options).format(number),
    formatDate: (date, options) => formatLocalizedDate(date, language, options),
    formatTime: (time) => formatLocalizedTime(time, language),
  }), [language, preference, locale, setLanguagePreference, t, plural]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
