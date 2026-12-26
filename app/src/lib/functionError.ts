import { FunctionsHttpError } from '@supabase/supabase-js';
import { catalogs } from '../i18n/catalog';

interface FunctionErrorPayload { error?: unknown; code?: unknown }
type Translate = (key: string, values?: Record<string, string | number>) => string;

const MESSAGE_KEYS: Record<string, string> = {
  AUTH_REQUIRED: 'errors.session', INVALID_SESSION: 'errors.session',
  SERVER_CONFIG_MISSING: 'errors.serverConfig',
  SUBSCRIPTION_CHECK_FAILED: 'errors.quotaCheck', AI_USAGE_CHECK_FAILED: 'errors.quotaCheck',
  AI_QUOTA_EXHAUSTED: 'errors.quota', GEMINI_API_ERROR: 'errors.gemini',
  GEMINI_EMPTY_RESPONSE: 'errors.empty', GEMINI_INVALID_JSON: 'errors.invalidResult',
  GEMINI_INVALID_RESULT: 'errors.invalidResult', GEMINI_TIMEOUT: 'errors.timeout',
  AI_USAGE_WRITE_FAILED: 'errors.usageWrite', REQUEST_TOO_LARGE: 'errors.largeImage',
  INVALID_IMAGE: 'errors.image', INVALID_REQUEST: 'errors.request', MEAL_INPUT_REQUIRED: 'errors.mealInput',
};

const CLIENT_ERROR_KEYS: Record<string, string> = {
  CALREPAS_AUTH_REQUIRED: 'errors.session',
  CALREPAS_PROFILE_REQUIRED: 'errors.profileRequired',
  CALREPAS_MEAL_ITEM_REQUIRED: 'errors.mealItemRequired',
  CALREPAS_STORAGE_CONFIG: 'errors.storageConfig',
  CALREPAS_IMAGE_UNSUPPORTED: 'errors.image',
  CALREPAS_IMAGE_TOO_LARGE: 'errors.largeImage',
  CALREPAS_IMAGE_BAD_SIZE: 'errors.request',
  CALREPAS_IMAGE_READ: 'errors.imageRead',
  CALREPAS_IMAGE_PROCESS: 'errors.imageProcessing',
  CALREPAS_IMAGE_COMPRESS: 'errors.imageCompress',
  CALREPAS_IMAGE_COMPRESSED_LARGE: 'errors.imageCompressedLarge',
  CALREPAS_IMAGE_PREPARE: 'errors.imagePrepare',
  CALREPAS_IMAGE_BAD_FORMAT: 'errors.image',
};

export function getLocalizedClientError(error: unknown, t: Translate, fallbackKey: string): string {
  const message = typeof error === 'string' ? error : error instanceof Error ? error.message : '';
  if (!message) return t(fallbackKey);

  const key = CLIENT_ERROR_KEYS[message.trim()];
  if (key) return t(key);

  for (const catalog of Object.values(catalogs)) {
    const translatedEntry = Object.entries(catalog).find(([, value]) => value === message);
    if (translatedEntry) return t(translatedEntry[0]);
  }

  const normalized = message.toLowerCase();
  if (normalized.includes('invalid login credentials')) return t('auth.credentials');
  if (normalized.includes('email not confirmed')) return t('auth.emailNotConfirmed');
  if (normalized.includes('user already registered') || normalized.includes('already registered')) return t('auth.alreadyExists');
  if (normalized.includes('password should be at least') || normalized.includes('password must be at least')) return t('auth.passwordLength');
  if (normalized.includes('weak password') || normalized.includes('password is too weak')) return t('auth.passwordWeak');
  return t(fallbackKey);
}

export async function getFunctionErrorMessage(error: unknown, t: Translate, fallbackKey: string): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    const response = error.context;
    try {
      const payload = (await response.clone().json()) as FunctionErrorPayload;
      const code = typeof payload.code === 'string' ? payload.code : '';
      if (code && MESSAGE_KEYS[code]) return t(MESSAGE_KEYS[code]);
    } catch {
      // Keep the fallback below when the server did not return JSON.
    }
    return t('errors.http', { status: response.status, fallback: t(fallbackKey) });
  }
  return getLocalizedClientError(error, t, fallbackKey);
}
