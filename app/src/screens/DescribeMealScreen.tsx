import { Mic, Sparkles } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { HeaderBar } from '../components/HeaderBar';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/AppStateContext';
import { getSupabaseClient } from '../lib/supabase';
import { getFunctionErrorMessage } from '../lib/functionError';
import type { MealType } from '../types/calrepas';

interface SpeechResultLike {
  0: { transcript: string };
  isFinal: boolean;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<SpeechResultLike>; resultIndex?: number }) => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

export function DescribeMealScreen() {
  const navigate = useNavigate();
  const { setDraftScanMeal } = useAppState();
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [estimating, setEstimating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const SpeechRecognitionCtor = useMemo(() => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
  }, []);

  const handleDictate = () => {
    if (!SpeechRecognitionCtor) return;
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    const rec = new SpeechRecognitionCtor();
    recognitionRef.current = rec;
    const processedResultIndexes = new Set<number>();
    const browserLanguage = (navigator.language || 'fr-FR').toLowerCase();
    rec.lang = browserLanguage.startsWith('ar') ? 'ar-TN' : 'fr-FR';
    rec.interimResults = false;
    rec.continuous = false;

    rec.onresult = (ev) => {
      const segments: string[] = [];
      const firstChanged = ev.resultIndex ?? 0;
      for (let index = firstChanged; index < ev.results.length; index += 1) {
        const result = ev.results[index];
        const transcript = result?.[0]?.transcript?.trim();
        if (result?.isFinal && transcript && !processedResultIndexes.has(index)) {
          processedResultIndexes.add(index);
          segments.push(transcript);
        }
      }
      if (segments.length) {
        setText((previous) => [previous.trim(), segments.join(' ')].filter(Boolean).join(' '));
      }
    };
    rec.onerror = (event) => {
      const messages: Record<string, string> = {
        'not-allowed': 'Autorise le microphone dans les paramètres du navigateur.',
        'no-speech': 'Aucune parole détectée. Réessaie plus près du microphone.',
        'network': 'Le service de reconnaissance vocale est indisponible.',
      };
      setError(messages[event?.error ?? ''] || 'La dictée a échoué. Tu peux saisir le texte manuellement.');
      setListening(false);
    };
    rec.onend = () => setListening(false);

    try {
      setError(null);
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setError('Impossible de démarrer le microphone. Réessaie.');
    }
  };

  const handleEstimate = async () => {
    if (!text.trim()) {
      setError('Décris ce que tu as mangé pour lancer une estimation.');
      return;
    }
    setError(null);
    setEstimating(true);
    try {
      const { data, error: invokeError } = await getSupabaseClient().functions.invoke('analyze-meal', {
        body: { text: text.trim(), purpose: 'description' },
      });
      if (invokeError) throw invokeError;
      if (!data || typeof data !== 'object') throw new Error('Réponse IA invalide.');
      const result = data as {
        is_food?: boolean;
        meal_name?: string;
        meal_type?: string;
        items?: Array<{ name: string; grams: number; count?: number; per_100g: { kcal: number; protein: number; carbs: number; fat: number } }>;
        error?: string;
      };
      if (result.error) throw new Error(result.error);
      if (!result.is_food) throw new Error('Aucun repas reconnu. Ajoute des détails puis réessaie.');
      if (!result.meal_name || !Array.isArray(result.items) || result.items.length === 0) {
        throw new Error('Aucun ingrédient exploitable n’a été reconnu.');
      }
      setDraftScanMeal({
        name: result.meal_name,
        mealType: (result.meal_type || 'lunch') as MealType,
        portions: 1,
        items: result.items.map((item) => ({
          id: crypto.randomUUID(),
          name: item.name,
          grams: item.grams,
          count: Math.max(1, Math.floor(item.count ?? 1)),
          per100g: {
            kcal: item.per_100g.kcal,
            protein: item.per_100g.protein,
            carbs: item.per_100g.carbs,
            fat: item.per_100g.fat,
          },
        })),
        source: 'describe',
      });
      navigate('/resultat');
    } catch (err) {
      setError(await getFunctionErrorMessage(err, 'Impossible d’estimer ce repas pour le moment.'));
    } finally {
      setEstimating(false);
    }
  };

  return (
    <MobileShell className="px-5 py-6 justify-between">
      <div className="flex flex-col gap-6">
        <HeaderBar title="Décrire un repas" />

        <section className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md text-ink-muted">Qu&apos;as-tu mangé ?</span>
            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ex : 2 œufs pochés, une tranche de pain complet et un demi-avocat"
              className="w-full p-3 rounded-lg bg-surface-low border-0 text-body-md text-ink placeholder:text-ink-muted focus:outline-none resize-none"
            />
          </label>

          {error && (
            <p role="alert" className="text-label-md text-error">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            {SpeechRecognitionCtor ? (
              <button
                type="button"
                onClick={handleDictate}
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full text-label-lg ${
                  listening ? 'bg-accent-soft text-on-accent' : 'bg-surface-low text-ink'
                }`}
              >
                <Mic className="w-5 h-5 text-accent" aria-hidden="true" />
                <span>{listening ? 'Arrêter' : 'Dicter'}</span>
              </button>
            ) : (
              <div />
            )}

            <button
              type="button"
              disabled={estimating}
              onClick={handleEstimate}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full bg-primary text-on-primary text-label-lg hover:opacity-90"
            >
              <Sparkles className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>{estimating ? 'Analyse…' : 'Estimer'}</span>
            </button>
          </div>
        </section>

        <section className="rounded-card bg-surface p-5 shadow-card text-center flex flex-col gap-1.5">
          <p className="text-title-md text-ink">Estimation nutritionnelle par IA</p>
          <p className="text-body-md text-ink-muted">
            Tu pourras ajuster les grammes et les ingrédients sur l&apos;écran de résultat.
          </p>
        </section>
      </div>

      <div />
    </MobileShell>
  );
}
