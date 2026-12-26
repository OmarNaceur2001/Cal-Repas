import { createContext } from 'react';
import type { AppLanguage, LanguagePreference } from './language';

type InterpolationValues = Record<string, string | number>;
type PluralKeys = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

export interface I18nValue {
  language: AppLanguage;
  preference: LanguagePreference;
  locale: string;
  setLanguagePreference: (value: LanguagePreference) => void;
  t: (key: string, values?: InterpolationValues) => string;
  plural: (keys: PluralKeys, count: number, values?: InterpolationValues) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatDate: (value: Date | number | string, options?: Intl.DateTimeFormatOptions) => string;
  formatTime: (value: string) => string;
}

export const I18nContext = createContext<I18nValue | null>(null);
