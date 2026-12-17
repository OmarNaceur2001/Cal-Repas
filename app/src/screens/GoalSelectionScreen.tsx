import { ArrowLeft, CheckCircle2, Dumbbell, Scale, TrendingDown } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/AppStateContext';
import type { GoalType } from '../types/calrepas';

const GOALS: {
  id: GoalType;
  title: string;
  desc: string;
  icon: typeof TrendingDown;
}[] = [
  {
    id: 'lose',
    title: 'Perdre du poids',
    desc: 'Déficit calorique progressif et durable',
    icon: TrendingDown,
  },
  {
    id: 'maintain',
    title: 'Maintenir',
    desc: 'Stabiliser ton poids et équilibrer tes macros',
    icon: Scale,
  },
  {
    id: 'gain',
    title: 'Prendre de la masse',
    desc: 'Surplus maîtrisé riche en protéines',
    icon: Dumbbell,
  },
];

export function GoalSelectionScreen() {
  const navigate = useNavigate();
  const { state, updateOnboarding } = useAppState();
  const [goal, setGoal] = useState<GoalType>(state.onboardingDraft.goal);

  const curr = Number(state.onboardingDraft.currentWeightKg);
  const target = Number(state.onboardingDraft.targetWeightKg);
  const hasMismatch =
    Number.isFinite(curr) &&
    Number.isFinite(target) &&
    curr > 0 &&
    target > 0 &&
    ((goal === 'lose' && target > curr) || (goal === 'gain' && target < curr));

  const handleCalculate = () => {
    updateOnboarding({ goal });
    navigate('/onboarding/plan');
  };

  return (
    <MobileShell className="px-5 py-6 justify-between">
      <div className="flex flex-col gap-6">
        <header className="flex items-center gap-4 pt-1">
          <button
            type="button"
            onClick={() => navigate('/onboarding/profil')}
            aria-label="Retour"
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-full bg-surface text-ink border border-outline-variant shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div
            className="flex-1 h-2 rounded-full bg-surface-med overflow-hidden"
            role="progressbar"
            aria-valuenow={66}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progression"
          >
            <div className="h-full w-2/3 rounded-full bg-primary" />
          </div>
          <span className="text-label-md text-ink-muted tabular-nums">4/6</span>
        </header>

        <div className="flex flex-col gap-1">
          <h1 className="text-headline-lg-mobile text-ink">Quel est ton objectif principal ?</h1>
          <p className="text-body-md text-ink-muted">
            Tu pourras ajuster cet objectif à tout moment depuis ton profil.
          </p>
        </div>

        <section className="flex flex-col gap-4 pt-2">
          {GOALS.map((g) => {
            const selected = goal === g.id;
            const Icon = g.icon;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setGoal(g.id)}
                className={`w-full rounded-card bg-surface p-6 shadow-card flex items-center justify-between gap-4 text-left transition-colors duration-120 ${
                  selected ? 'border-2 border-primary' : 'border border-outline-variant'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${
                      selected ? 'bg-accent-soft text-on-accent' : 'bg-surface-low text-ink'
                    }`}
                  >
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <h2 className="text-headline-sm text-ink">{g.title}</h2>
                    <p className="text-body-md text-ink-muted">{g.desc}</p>
                  </div>
                </div>
                {selected ? (
                  <CheckCircle2 className="w-6 h-6 text-primary shrink-0" aria-hidden="true" />
                ) : (
                  <span className="w-6 h-6 rounded-full border-2 border-outline-variant shrink-0" />
                )}
              </button>
            );
          })}
        </section>

        {hasMismatch && (
          <p className="rounded-lg bg-macro-carbs-soft text-amber-900 px-4 py-3 text-label-md">
            Ton objectif sélectionné diffère de ton poids cible ({target} kg vs {curr} kg). Tu pourras le modifier plus tard si besoin.
          </p>
        )}
      </div>

      <footer className="pt-6 pb-2">
        <button
          type="button"
          onClick={handleCalculate}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-6 rounded-full bg-primary text-on-primary hover:opacity-90 active:scale-[0.98] transition-transform duration-120 text-label-lg"
        >
          Calculer mon plan
        </button>
      </footer>
    </MobileShell>
  );
}
