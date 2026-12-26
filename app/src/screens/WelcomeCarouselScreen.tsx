import { Camera, Sparkles, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MobileShell } from '../components/MobileShell';
import { useI18n } from '../i18n/useI18n';
import { LanguageSelector } from '../i18n/LanguageSelector';

const SLIDES = [
  {
    title: 'welcome.slidePhoto',
    desc: 'welcome.slidePhotoDesc',
    badge: 'welcome.badgePhoto',
    icon: Camera,
  },
  {
    title: 'welcome.slideCalories',
    desc: 'welcome.slideCaloriesDesc',
    badge: 'welcome.badgeMacros',
    icon: Sparkles,
  },
  {
    title: 'welcome.slideGoals',
    desc: 'welcome.slideGoalsDesc',
    badge: 'welcome.badgeProgress',
    icon: TrendingUp,
  },
] as const;

export function WelcomeCarouselScreen() {
  const navigate = useNavigate();
  const { t } = useI18n();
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
        <div className="flex items-center gap-2">
          <LanguageSelector />
          <button
            type="button"
            onClick={() => navigate('/onboarding/profil')}
            className="min-h-[44px] px-2 text-label-lg text-ink-muted hover:text-ink transition-colors"
          >
            {t('welcome.skip')}
          </button>
        </div>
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
                  <span className="w-2 h-2 rounded-full bg-macro-carbs" /> {t('common.carbs')}
                </span>
                <span className="px-3 py-1 rounded-full bg-surface text-label-md text-ink shadow-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-macro-protein" /> {t('common.protein')}
                </span>
                <span className="px-3 py-1 rounded-full bg-surface text-label-md text-ink shadow-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-macro-fat" /> {t('common.fat')}
                </span>
              </div>
            )}

            <div className="absolute bottom-3 left-3 right-3 rounded-lg bg-surface px-4 py-2.5 flex items-center justify-between shadow-card">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-accent" />
                <span className="text-label-lg text-ink">{t(slide.badge)}</span>
              </div>
              <span className="text-label-md text-ink-muted tabular-nums">
                {current + 1} / {SLIDES.length}
              </span>
            </div>
          </div>
        </div>

        <div className="text-center flex flex-col gap-2 px-2">
          <h1 className="text-headline-lg-mobile text-ink">{t(slide.title)}</h1>
          <p className="text-body-md text-ink-muted">{t(slide.desc)}</p>
        </div>

        <div className="flex items-center gap-2" role="tablist" aria-label={t('welcome.slidesLabel')}>
          {SLIDES.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              role="tab"
              aria-selected={idx === current}
              onClick={() => setCurrent(idx)}
              aria-label={t('welcome.slideLabel', { count: idx + 1 })}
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
          {current === SLIDES.length - 1 ? t('welcome.start') : t('common.continue')}
        </button>
        <p className="text-center text-label-md text-ink-muted py-1">
          {t('welcome.loginPrompt')}{' '}
          <button
            type="button"
            onClick={() => navigate('/connexion?mode=login')}
            className="font-semibold text-ink underline min-h-[32px]"
          >
            {t('auth.signIn')}
          </button>
        </p>
      </footer>
    </MobileShell>
  );
}
