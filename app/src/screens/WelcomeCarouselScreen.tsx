import { Camera, Sparkles, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MobileShell } from '../components/MobileShell';

const SLIDES = [
  {
    title: 'Photographie ton repas',
    desc: "Pose ton assiette, ouvre l'appareil et laisse l'IA identifier chaque ingrédient instantanément.",
    badge: 'Détection photo IA',
    icon: Camera,
  },
  {
    title: 'Obtiens les calories en quelques secondes',
    desc: 'Découvre les calories, glucides, protéines et lipides détaillés sans peser chaque aliment.',
    badge: 'Macros détaillées',
    icon: Sparkles,
  },
  {
    title: 'Atteins tes objectifs',
    desc: 'Suis ta progression jour après jour avec des objectifs adaptés à ton rythme de vie.',
    badge: 'Suivi personnalisé',
    icon: TrendingUp,
  },
] as const;

export function WelcomeCarouselScreen() {
  const navigate = useNavigate();
  const [current, setCurrent] = useState(0);
  const slide = SLIDES[current];
  const SlideIcon = slide.icon;

  const handleContinue = () => {
    if (current < SLIDES.length - 1) {
      setCurrent((c) => c + 1);
    } else {
      navigate('/onboarding/profil');
    }
  };

  return (
    <MobileShell className="px-5 py-6 justify-between">
      <header className="flex items-center justify-between pt-2">
        <span className="text-title-lg text-ink">CalRepas</span>
        <button
          type="button"
          onClick={() => navigate('/onboarding/profil')}
          className="min-h-[44px] px-2 text-label-lg text-ink-muted hover:text-ink transition-colors"
        >
          Passer
        </button>
      </header>

      <section className="flex-1 flex flex-col items-center justify-center gap-6 py-4">
        <div className="w-full rounded-card bg-surface p-4 shadow-card relative overflow-hidden">
          <div className="relative rounded-lg overflow-hidden aspect-[3/4] max-h-[340px] w-full bg-surface-low flex flex-col items-center justify-center p-6">
            {/* Local vector viewfinder illustration */}
            <div className="absolute inset-6 pointer-events-none">
              <div className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-primary/60 rounded-tl-md" />
              <div className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-primary/60 rounded-tr-md" />
              <div className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-primary/60 rounded-bl-md" />
              <div className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-primary/60 rounded-br-md" />
            </div>

            <div className="w-24 h-24 rounded-full bg-surface shadow-card flex items-center justify-center text-accent mb-4">
              <SlideIcon className="w-11 h-11" strokeWidth={1.8} aria-hidden="true" />
            </div>

            {current === 1 && (
              <div className="flex items-center gap-2 mt-2">
                <span className="px-3 py-1 rounded-full bg-surface text-label-md text-ink shadow-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-macro-carbs" /> Glucides
                </span>
                <span className="px-3 py-1 rounded-full bg-surface text-label-md text-ink shadow-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-macro-protein" /> Protéines
                </span>
                <span className="px-3 py-1 rounded-full bg-surface text-label-md text-ink shadow-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-macro-fat" /> Lipides
                </span>
              </div>
            )}

            <div className="absolute bottom-3 left-3 right-3 rounded-lg bg-surface px-4 py-2.5 flex items-center justify-between shadow-card">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-accent" />
                <span className="text-label-lg text-ink">{slide.badge}</span>
              </div>
              <span className="text-label-md text-ink-muted tabular-nums">
                {current + 1} / {SLIDES.length}
              </span>
            </div>
          </div>
        </div>

        <div className="text-center flex flex-col gap-2 px-2">
          <h1 className="text-headline-lg-mobile text-ink">{slide.title}</h1>
          <p className="text-body-md text-ink-muted">{slide.desc}</p>
        </div>

        <div className="flex items-center gap-2" role="tablist" aria-label="Diapositives de bienvenue">
          {SLIDES.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              role="tab"
              aria-selected={idx === current}
              onClick={() => setCurrent(idx)}
              aria-label={`Diapositive ${idx + 1}`}
              className={`h-2 rounded-full transition-all duration-120 ${
                idx === current ? 'w-7 bg-primary' : 'w-2 bg-outline-variant'
              }`}
            />
          ))}
        </div>
      </section>

      <footer className="flex flex-col gap-2 pb-2">
        <button
          type="button"
          onClick={handleContinue}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-6 rounded-full bg-primary text-on-primary hover:opacity-90 active:scale-[0.98] transition-transform duration-120 text-label-lg"
        >
          {current === SLIDES.length - 1 ? 'Commencer' : 'Continuer'}
        </button>
        <p className="text-center text-label-md text-ink-muted py-1">
          Déjà un compte ?{' '}
          <button
            type="button"
            onClick={() => navigate('/connexion?mode=login')}
            className="font-semibold text-ink underline min-h-[32px]"
          >
            Se connecter
          </button>
        </p>
      </footer>
    </MobileShell>
  );
}
