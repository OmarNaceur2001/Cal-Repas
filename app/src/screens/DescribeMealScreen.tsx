import { Mic, Sparkles } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { HeaderBar } from '../components/HeaderBar';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { getSupabaseClient } from '../lib/supabase';
import { getFunctionErrorMessage } from '../lib/functionError';
import type { MealType } from '../types/calrepas';
import { useI18n } from '../i18n/useI18n';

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
  const { t, language } = useI18n();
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
    rec.lang = language === 'ar' ? 'ar-TN' : language === 'fr' ? 'fr-FR' : 'en-US';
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
        'not-allowed': t('describe.microphone'),
        'no-speech': t('describe.noSpeech'),
        'network': t('describe.voiceNetwork'),
      };
      setError(messages[event?.error ?? ''] || t('describe.dictationFailed'));
      setListening(false);
    };
    rec.onend = () => setListening(false);

    try {
      setError(null);
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setError(t('describe.microphoneStart'));
    }
  };

  const handleEstimate = async () => {
    if (!text.trim()) {
      setError(t('describe.required'));
      return;
    }
    setError(null);
    setEstimating(true);
    try {
      const { data, error: invokeError } = await getSupabaseClient().functions.invoke('analyze-meal', {
          body: { text: text.trim(), purpose: 'description', language },
      });
      if (invokeError) throw invokeError;
      if (!data || typeof data !== 'object') throw new Error(t('analysis.invalidResponse'));
      const result = data as {
        is_food?: boolean;
        meal_name?: string;
        meal_type?: string;
        items?: Array<{ name: string; grams: number; count?: number; per_100g: { kcal: number; protein: number; carbs: number; fat: number } }>;
        error?: string;
      };
      if (result.error) throw new Error(result.error);
      if (!result.is_food) throw new Error(t('describe.notFood'));
      if (!result.meal_name || !Array.isArray(result.items) || result.items.length === 0) {
        throw new Error(t('describe.noIngredient'));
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
      setError(await getFunctionErrorMessage(err, t, 'describe.estimateError'));
    } finally {
      setEstimating(false);
    }
  };

  return (
    <MobileShell className="px-5 py-6 justify-between">
      <div className="flex flex-col gap-6">
        <HeaderBar title={t('describe.title')} />

        <section className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md text-ink-muted">{t('describe.question')}</span>
            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('describe.placeholder')}
              dir="auto"
              className="w-full p-3 rounded-lg bg-surface-low border-0 text-body-md text-ink placeholder:text-ink-muted focus:outline-none resize-none"
            />
          </label>

          {error && (
            <p role="alert" className="text-label-md text-error">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {SpeechRecognitionCtor ? (
              <button
                type="button"
                onClick={handleDictate}
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full text-label-lg ${
                  listening ? 'bg-accent-soft text-on-accent' : 'bg-surface-low text-ink'
                }`}
              >
                <Mic className="w-5 h-5 text-accent" aria-hidden="true" />
                <span>{listening ? t('describe.stop') : t('describe.dictate')}</span>
              </button>
            ) : (
              <p role="note" className="min-w-0 flex-1 text-label-sm text-ink-muted">
                {t('describe.voiceUnsupported')}
              </p>
            )}

            <button
              type="button"
              disabled={estimating}
              onClick={handleEstimate}
              className="inline-flex shrink-0 items-center gap-1.5 min-h-[44px] px-5 rounded-full bg-primary text-on-primary text-label-lg hover:opacity-90"
            >
              <Sparkles className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>{estimating ? t('describe.analyzing') : t('describe.estimate')}</span>
            </button>
          </div>
        </section>

        <section className="rounded-card bg-surface p-5 shadow-card text-center flex flex-col gap-1.5">
          <p className="text-title-md text-ink">{t('aiConsent.title')}</p>
          <p className="text-body-md text-ink-muted">
            {t('describe.help')}
          </p>
        </section>
      </div>

      <div />
    </MobileShell>
  );
}
