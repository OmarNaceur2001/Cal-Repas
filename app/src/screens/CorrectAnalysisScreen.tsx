import { RefreshCw, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { getSupabaseClient } from '../lib/supabase';
import { getFunctionErrorMessage } from '../lib/functionError';
import type { MealType } from '../types/calrepas';
import { useI18n } from '../i18n/useI18n';

const QUICK_CHIP_KEYS = ['correction.quickSauce', 'correction.quickPortion', 'correction.quickIngredient'] as const;

export function CorrectAnalysisScreen() {
  const navigate = useNavigate();
  const { t, language, formatNumber } = useI18n();
  const { pendingScanPhoto, draftScanMeal, setDraftScanMeal } = useAppState();
  const [correction, setCorrection] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const appendChip = (chip: string) => {
    setCorrection((prev) => (prev.trim() ? `${prev.trim()}, ${chip.toLowerCase()}` : chip));
  };

  const handleRerun = async () => {
    if (!correction.trim()) {
      setError(t('correction.required'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const description = draftScanMeal
        ? t('correction.mealContext', {
          name: draftScanMeal.name,
          items: draftScanMeal.items.map((item) => `${item.name} (${formatNumber(item.grams)} ${t('common.gramsShort')})`).join(' · '),
        })
        : '';
      const { data, error: invokeError } = await getSupabaseClient().functions.invoke('analyze-meal', {
        body: {
          ...(pendingScanPhoto ? { imageDataUrl: pendingScanPhoto } : { text: description }),
          correction: correction.trim(),
          purpose: 'correction',
          language,
        },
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
        throw new Error(t('analysis.insufficient'));
      }
      setDraftScanMeal({
        name: result.meal_name,
        mealType: (result.meal_type || draftScanMeal?.mealType || 'lunch') as MealType,
        portions: draftScanMeal?.portions ?? 1,
        photoUrl: pendingScanPhoto ?? draftScanMeal?.photoUrl,
        source: draftScanMeal?.source ?? 'describe',
        isFavorite: draftScanMeal?.isFavorite,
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
      });
      navigate('/resultat');
    } catch (err) {
      setError(await getFunctionErrorMessage(err, t, 'correction.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <MobileShell className="relative justify-end bg-[#111214] overflow-hidden">
      {pendingScanPhoto && (
        <img
          src={pendingScanPhoto}
          alt={t('correction.imageAlt')}
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
      )}
      <div className="absolute inset-0 bg-black/55 pointer-events-none" />

      <section className="relative z-10 rounded-t-card bg-surface text-ink px-5 pt-4 pb-8 flex flex-col gap-5 shadow-[0_-12px_40px_rgba(17,17,17,0.22)]">
        <div className="w-10 h-1 rounded-full bg-outline-variant mx-auto" />

        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-surface-low flex items-center justify-center text-ink">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-headline-sm text-ink">{t('correction.title')}</h1>
              <p className="text-label-md text-ink-muted">{t('correction.description')}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/resultat')}
            aria-label={t('common.close')}
            className="w-[44px] h-[44px] rounded-full bg-surface-low flex items-center justify-center text-ink"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <label className="flex flex-col gap-1.5">
          <span className="text-label-md text-ink">{t('correction.explain')}</span>
          <textarea
            rows={4}
            value={correction}
            onChange={(e) => setCorrection(e.target.value)}
            placeholder={t('correction.placeholder')}
            className="w-full p-4 rounded-lg bg-surface-low border border-outline-variant text-body-md text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none resize-none"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          {QUICK_CHIP_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => appendChip(t(key))}
              className="min-h-[36px] px-4 rounded-full bg-surface-low text-ink text-label-md hover:bg-surface-med transition-colors"
            >
              {t(key)}
            </button>
          ))}
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-error-soft text-error px-4 py-2.5 text-label-md">
            {error}
          </p>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleRerun}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[52px] px-6 rounded-full bg-primary text-on-primary hover:opacity-90 text-label-lg"
        >
          <RefreshCw className="w-5 h-5" aria-hidden="true" />
          {loading ? t('correction.newAnalysis') : t('correction.retryAnalysis')}
        </button>
      </section>
    </MobileShell>
  );
}
