import { RefreshCw, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/AppStateContext';

const QUICK_CHIPS = ['+ Sauce ajoutée', 'Portion plus grande', 'Changer un ingrédient'] as const;

export function CorrectAnalysisScreen() {
  const navigate = useNavigate();
  const { pendingScanPhoto } = useAppState();
  const [correction, setCorrection] = useState('');
  const [error, setError] = useState<string | null>(null);

  const appendChip = (chip: string) => {
    setCorrection((prev) => (prev.trim() ? `${prev.trim()}, ${chip.toLowerCase()}` : chip));
  };

  const handleRerun = () => {
    if (!correction.trim()) {
      setError('Précise ce qui doit être corrigé avant de relancer.');
      return;
    }
    setError(null);
    navigate('/analyse');
  };

  return (
    <MobileShell className="relative justify-end bg-[#111214] overflow-hidden">
      {pendingScanPhoto && (
        <img
          src={pendingScanPhoto}
          alt="Repas à corriger"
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
              <h1 className="text-headline-sm text-ink">Corriger l&apos;analyse</h1>
              <p className="text-label-md text-ink-muted">Précise ce qui doit être ajusté</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/resultat')}
            aria-label="Fermer"
            className="w-[44px] h-[44px] rounded-full bg-surface-low flex items-center justify-center text-ink"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <label className="flex flex-col gap-1.5">
          <span className="text-label-md text-ink">Explique l&apos;erreur</span>
          <textarea
            rows={4}
            value={correction}
            onChange={(e) => setCorrection(e.target.value)}
            placeholder="Ex : C'est du saumon et non du poulet, avec environ 180 g de riz."
            className="w-full p-4 rounded-lg bg-surface-low border border-outline-variant text-body-md text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none resize-none"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => appendChip(chip)}
              className="min-h-[36px] px-4 rounded-full bg-surface-low text-ink text-label-md hover:bg-surface-med transition-colors"
            >
              {chip}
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
          onClick={handleRerun}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[52px] px-6 rounded-full bg-primary text-on-primary hover:opacity-90 text-label-lg"
        >
          <RefreshCw className="w-5 h-5" aria-hidden="true" />
          Relancer l&apos;analyse
        </button>
      </section>
    </MobileShell>
  );
}
