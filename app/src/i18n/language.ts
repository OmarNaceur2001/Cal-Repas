export const LANGUAGE_PREFERENCE_KEY = 'calrepas.language-preference';

export type AppLanguage = 'fr' | 'ar' | 'en';
export type LanguagePreference = AppLanguage | 'auto';

export function normalizeLanguageCode(code: string): AppLanguage | null {
  if (typeof code !== 'string') return null;
  const normalized = code.trim().replaceAll('_', '-').toLowerCase();
  if (!normalized) return null;
  const primary = normalized.split('-')[0];
  return primary === 'fr' || primary === 'ar' || primary === 'en' ? primary : null;
}

export function detectLanguage(candidates: readonly string[] | undefined): AppLanguage {
  for (const candidate of candidates ?? []) {
    const detected = normalizeLanguageCode(candidate);
    if (detected) return detected;
  }
  return 'en';
}

export function getDeviceLanguages(nav: Pick<Navigator, 'languages' | 'language'> | null | undefined): string[] {
  if (!nav) return [];
  const languages = Array.isArray(nav.languages) ? nav.languages : [];
  return [...languages, nav.language].filter((value): value is string => typeof value === 'string' && value.length > 0);
}

export function resolveLanguage(preference: LanguagePreference, deviceLanguages: readonly string[]): AppLanguage {
  return preference === 'auto' ? detectLanguage(deviceLanguages) : preference;
}

export function isLanguagePreference(value: string | null): value is LanguagePreference {
  return value === 'auto' || value === 'fr' || value === 'ar' || value === 'en';
}

export function readLanguagePreference(storage?: Pick<Storage, 'getItem'> | null): LanguagePreference {
  try {
    const saved = storage?.getItem(LANGUAGE_PREFERENCE_KEY) ?? null;
    return isLanguagePreference(saved) ? saved : 'auto';
  } catch {
    return 'auto';
  }
}

export function writeLanguagePreference(value: LanguagePreference, storage?: Pick<Storage, 'setItem'> | null): void {
  try {
    storage?.setItem(LANGUAGE_PREFERENCE_KEY, value);
  } catch {
    // The in-memory selection still works when browser storage is unavailable.
  }
}

export function applyDocumentLanguage(language: AppLanguage, doc?: Pick<Document, 'documentElement'> | null): void {
  if (!doc?.documentElement) return;
  doc.documentElement.lang = language;
  doc.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
}

export function initializeDocumentLanguage(): void {
  if (typeof window === 'undefined') return;
  let preference: LanguagePreference = 'auto';
  try {
    preference = readLanguagePreference(window.localStorage);
  } catch {
    preference = 'auto';
  }
  applyDocumentLanguage(resolveLanguage(preference, getDeviceLanguages(window.navigator)), window.document);
}

export function localeFor(language: AppLanguage): string {
  return language === 'fr' ? 'fr-FR' : language === 'ar' ? 'ar' : 'en';
}

export function formatLocalizedNumber(value: number, language: AppLanguage, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(localeFor(language), options).format(value);
}

export function formatLocalizedDate(value: Date | number | string, language: AppLanguage, options?: Intl.DateTimeFormatOptions): string {
  const date = value instanceof Date
    ? value
    : typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, Number(value.slice(8, 10)))
      : new Date(value);
  return new Intl.DateTimeFormat(localeFor(language), options ?? { dateStyle: 'medium' }).format(date);
}

export function formatLocalizedTime(value: string, language: AppLanguage): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return value;
  const date = new Date(2000, 0, 1, Number(match[1]), Number(match[2]));
  return new Intl.DateTimeFormat(localeFor(language), { hour: 'numeric', minute: '2-digit' }).format(date);
}
