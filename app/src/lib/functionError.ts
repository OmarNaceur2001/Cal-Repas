import { FunctionsHttpError } from '@supabase/supabase-js';

interface FunctionErrorPayload {
  error?: unknown;
  code?: unknown;
}

function messageForCode(code: string, serverMessage: string): string {
  switch (code) {
    case 'AUTH_REQUIRED':
    case 'INVALID_SESSION':
      return 'Ta session a expiré. Reconnecte-toi puis réessaie.';
    case 'SERVER_CONFIG_MISSING':
      return 'Le service IA n’est pas correctement configuré. Contacte le support.';
    case 'SUBSCRIPTION_CHECK_FAILED':
    case 'AI_USAGE_CHECK_FAILED':
      return 'Impossible de vérifier ta limite quotidienne d’analyses. Réessaie dans quelques instants.';
    case 'AI_QUOTA_EXHAUSTED':
      return 'Tu as atteint ta limite quotidienne d’analyses IA. Réessaie demain.';
    case 'GEMINI_API_ERROR':
      return 'Le service Gemini a refusé l’analyse. Vérifie la configuration de l’API puis réessaie.';
    case 'GEMINI_EMPTY_RESPONSE':
      return 'L’IA n’a pas retourné de résultat. Essaie avec une photo plus nette ou une description plus précise.';
    case 'GEMINI_INVALID_JSON':
    case 'GEMINI_INVALID_RESULT':
      return 'L’IA a retourné un résultat inexploitable. Réessaie avec davantage de détails.';
    case 'GEMINI_TIMEOUT':
      return 'L’analyse a pris trop de temps. Réessaie.';
    case 'AI_USAGE_WRITE_FAILED':
      return 'L’analyse a réussi, mais son enregistrement a échoué. Réessaie.';
    case 'REQUEST_TOO_LARGE':
      return 'La photo est trop volumineuse. Choisis une image plus petite.';
    case 'INVALID_IMAGE':
    case 'INVALID_REQUEST':
    case 'MEAL_INPUT_REQUIRED':
      return serverMessage;
    default:
      return serverMessage || 'Le service IA est temporairement indisponible.';
  }
}

export async function getFunctionErrorMessage(error: unknown, fallback: string): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    const response = error.context;
    try {
      const payload = (await response.clone().json()) as FunctionErrorPayload;
      const serverMessage = typeof payload.error === 'string' ? payload.error : '';
      const code = typeof payload.code === 'string' ? payload.code : '';
      if (code || serverMessage) return messageForCode(code, serverMessage);
    } catch {
      // Keep the fallback below when the server did not return JSON.
    }
    return `Le serveur a répondu avec une erreur HTTP (${response.status}). ${fallback}`;
  }

  if (error instanceof Error && error.message && !error.message.includes('non-2xx status code')) {
    return error.message;
  }
  return fallback;
}
