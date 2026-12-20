import { AlertCircle, RefreshCw, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/AppStateContext';
import { getSupabaseClient } from '../lib/supabase';
import { getFunctionErrorMessage } from '../lib/functionError';
import type { MealType } from '../types/calrepas';

export function AnalysingScreen() {
  const navigate = useNavigate();
  const { pendingScanPhoto, setDraftScanMeal } = useAppState();
  const [status, setStatus] = useState<'loading' | 'network_error'>('loading');
  const [message, setMessage] = useState(''); 
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const analyse = async () => {
      setStatus('loading');
      setMessage('');
      if (!pendingScanPhoto) {
        setMessage('Aucune photo reçue. Reprends une photo ou choisis-la dans ta galerie.');
        setStatus('network_error');
        return;
      }
      try {
        const { data, error } = await getSupabaseClient().functions.invoke('analyze-meal', {
          body: { imageDataUrl: pendingScanPhoto, purpose: 'photo' },
        });
        if (error) throw error;
        if (!data || typeof data !== 'object') throw new Error('Réponse IA invalide.');
        const result = data as {
          is_food?: boolean;
          meal_name?: string;
          meal_type?: string;
          items?: Array<{ name: string; grams: number; count?: number; per_100g: { kcal: number; protein: number; carbs: number; fat: number } }>;
          error?: string;
        };
        if (result.error) throw new Error(result.error);
        if (!result.is_food) {
          if (!cancelled) navigate('/erreur-scan', { replace: true });
          return;
        }
        if (!result.meal_name || !Array.isArray(result.items) || result.items.length === 0) {
          throw new Error('Gemini n’a pas identifié suffisamment d’ingrédients. Essaie une photo plus claire.');
        }
        if (cancelled) return;
        setDraftScanMeal({
          name: result.meal_name,
          mealType: (result.meal_type || 'lunch') as MealType,
          portions: 1,
          photoUrl: pendingScanPhoto,
          source: 'photo',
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
        navigate('/resultat', { replace: true });
      } catch (error) {
        if (cancelled) return;
        setMessage(await getFunctionErrorMessage(error, 'Le service IA est indisponible. Réessaie.'));
        setStatus('network_error');
      }
    };
    void analyse();
    return () => { cancelled = true; };
  }, [pendingScanPhoto, attempt, navigate, setDraftScanMeal]);

  return (
    <MobileShell className="bg-[#111214] text-white justify-between relative overflow-hidden">
      {pendingScanPhoto && (
        <img
          src={pendingScanPhoto}
          alt="Repas en cours d'analyse"
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-black/55 pointer-events-none" />

      <header className="relative z-10 flex items-center justify-between px-5 pt-6">
        <button
          type="button"
          onClick={() => navigate('/scanner')}
          aria-label="Annuler l'analyse"
          className="w-[44px] h-[44px] rounded-full bg-black/50 text-white flex items-center justify-center border border-white/20"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
        <div className="px-4 py-1.5 rounded-full bg-black/55 border border-white/20 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-accent" />
          <span className="text-label-md text-white">IA Nutrition</span>
        </div>
        <div className="w-[44px]" />
      </header>

      <section className="relative z-10 flex-1 flex flex-col items-center justify-center px-8">
        <div className="w-full max-w-[280px] aspect-square relative flex items-center justify-center rounded-card border-2 border-accent/60 overflow-hidden bg-accent/5">
          {status === 'loading' && (
            <div className="animate-scan-line w-full h-1 bg-accent shadow-[0_0_24px_4px_rgba(47,191,113,0.75)]" />
          )}
          <div className="absolute top-3 left-3 w-7 h-7 border-t-[3px] border-l-[3px] border-accent rounded-tl-sm" />
          <div className="absolute top-3 right-3 w-7 h-7 border-t-[3px] border-r-[3px] border-accent rounded-tr-sm" />
          <div className="absolute bottom-3 left-3 w-7 h-7 border-b-[3px] border-l-[3px] border-accent rounded-bl-sm" />
          <div className="absolute bottom-3 right-3 w-7 h-7 border-b-[3px] border-r-[3px] border-accent rounded-br-sm" />
        </div>
      </section>

      <footer className="relative z-10 px-5 pb-8">
        {status === 'loading' ? (
          <div className="rounded-card bg-surface text-ink p-6 shadow-xl flex flex-col items-center text-center gap-2">
            <div className="w-10 h-10 rounded-full bg-accent-soft text-on-accent flex items-center justify-center">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="text-headline-sm text-ink">Analyse de ton repas…</h1>
            <p className="text-body-md text-ink-muted">
              Identification des ingrédients et estimation des portions en cours
            </p>
            <div className="w-full h-1.5 rounded-full bg-surface-med overflow-hidden mt-1">
              <div className="h-full w-2/3 rounded-full bg-accent animate-pulse" />
            </div>
          </div>
        ) : (
          <div className="rounded-card bg-surface text-ink p-6 shadow-xl flex flex-col items-center text-center gap-3">
            <div className="w-12 h-12 rounded-full bg-error-soft text-error flex items-center justify-center">
              <AlertCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-headline-sm text-ink">Analyse IA indisponible pour le moment</h1>
            <p className="text-body-md text-ink-muted">
              {message || 'Le service d’analyse IA est indisponible. Vérifie ta connexion et réessaie.'}
            </p>
            <div className="w-full flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAttempt((value) => value + 1)}
                className="w-full min-h-[48px] px-6 rounded-full bg-primary text-on-primary inline-flex items-center justify-center gap-2 text-label-lg"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                Réessayer
              </button>
              <button
                type="button"
                onClick={() => navigate('/decrire')}
                className="w-full min-h-[46px] px-6 rounded-full bg-surface text-ink border border-outline-variant text-label-lg"
              >
                Décrire mon repas
              </button>
            </div>
          </div>
        )}
      </footer>
    </MobileShell>
  );
}
