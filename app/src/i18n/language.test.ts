import { describe, expect, it } from 'vitest';
import { catalogs } from './catalog';
import { getLocalizedClientError } from '../lib/functionError';
import {
  LANGUAGE_PREFERENCE_KEY,
  applyDocumentLanguage,
  detectLanguage,
  formatLocalizedDate,
  formatLocalizedNumber,
  formatLocalizedTime,
  getDeviceLanguages,
  readLanguagePreference,
  resolveLanguage,
  writeLanguagePreference,
} from './language';

describe('device language detection', () => {
  it.each([
    ['ar', 'ar'], ['ar-TN', 'ar'], ['ar-SA', 'ar'],
    ['fr', 'fr'], ['fr-FR', 'fr'], ['fr-TN', 'fr'],
    ['en', 'en'], ['en-US', 'en'], ['en-GB', 'en'],
    ['de', 'en'], ['es', 'en'], ['it', 'en'], ['tr', 'en'],
  ])('maps %s to %s', (deviceLocale, expected) => {
    expect(detectLanguage([deviceLocale])).toBe(expected);
  });

  it('normalizes underscores and tries the browser locale fallbacks', () => {
    expect(detectLanguage(['', 'xx', 'fr_CA'])).toBe('fr');
    expect(getDeviceLanguages({ languages: ['de', 'ar-TN'], language: 'en-US' })).toEqual(['de', 'ar-TN', 'en-US']);
    expect(getDeviceLanguages({ languages: [], language: 'fr-FR' })).toEqual(['fr-FR']);
  });

  it('defaults missing and invalid locales to English', () => {
    expect(detectLanguage(undefined)).toBe('en');
    expect(detectLanguage([])).toBe('en');
    expect(detectLanguage(['not_a_locale'])).toBe('en');
  });
});

describe('language preference', () => {
  it('uses automatic device detection until a manual choice is saved', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };

    expect(readLanguagePreference(storage)).toBe('auto');
    expect(resolveLanguage(readLanguagePreference(storage), ['ar-TN'])).toBe('ar');
    writeLanguagePreference('fr', storage);
    expect(values.get(LANGUAGE_PREFERENCE_KEY)).toBe('fr');
    expect(resolveLanguage(readLanguagePreference(storage), ['ar-TN'])).toBe('fr');
    writeLanguagePreference('auto', storage);
    expect(resolveLanguage(readLanguagePreference(storage), ['en-GB'])).toBe('en');
  });

  it('keeps the saved language separate from authentication and account storage', () => {
    const values = new Map<string, string>([['active-user', 'account-a']]);
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };

    writeLanguagePreference('ar', storage);
    values.set('active-user', 'account-b');
    expect(readLanguagePreference(storage)).toBe('ar');
    values.delete('active-user');
    expect(readLanguagePreference(storage)).toBe('ar');
  });

  it('applies the expected document language and direction', () => {
    const documentElement = { lang: '', dir: '' };
    applyDocumentLanguage('ar', { documentElement } as Document);
    expect(documentElement).toEqual({ lang: 'ar', dir: 'rtl' });
    applyDocumentLanguage('fr', { documentElement } as Document);
    expect(documentElement).toEqual({ lang: 'fr', dir: 'ltr' });
    applyDocumentLanguage('en', { documentElement } as Document);
    expect(documentElement).toEqual({ lang: 'en', dir: 'ltr' });
  });
});

describe('locale-aware formatting', () => {
  it('formats numbers and clock times for the selected locale without changing stored time', () => {
    expect(formatLocalizedNumber(1234.5, 'fr')).toContain(',');
    expect(formatLocalizedNumber(1234.5, 'en')).toContain('.');
    expect(formatLocalizedTime('09:05', 'fr')).toContain('9:05');
    expect(formatLocalizedDate('2024-03-07', 'en', { year: 'numeric', month: '2-digit', day: '2-digit' })).toBe('03/07/2024');
    expect(formatLocalizedTime('invalid', 'ar')).toBe('invalid');
  });
});

describe('translation catalogs', () => {
  it('provides the same keys in French, Arabic and English', () => {
    const keys = Object.keys(catalogs.fr).sort();
    expect(Object.keys(catalogs.ar).sort()).toEqual(keys);
    expect(Object.keys(catalogs.en).sort()).toEqual(keys);
  });

  it('localizes known data and authentication errors instead of exposing raw messages', () => {
    const translate = (key: string) => catalogs.ar[key] ?? key;
    expect(getLocalizedClientError(new Error('CALREPAS_IMAGE_TOO_LARGE'), translate, 'common.error'))
      .toBe(catalogs.ar['errors.largeImage']);
    expect(getLocalizedClientError(new Error('Invalid login credentials'), translate, 'auth.failed'))
      .toBe(catalogs.ar['auth.credentials']);
    expect(getLocalizedClientError(Object.assign(new Error('Signup unavailable'), { code: 'signup_disabled' }), translate, 'auth.createFailed'))
      .toBe(catalogs.ar['auth.signupDisabled']);
    expect(getLocalizedClientError(new Error('Unknown provider details'), translate, 'common.error'))
      .toBe(catalogs.ar['common.error']);
  });
});
