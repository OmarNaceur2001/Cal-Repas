import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { CalRepasLogo } from '../components/CalRepasLogo';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { useI18n } from '../i18n/useI18n';

export function SplashScreen() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { state, authReady } = useAppState();

  useEffect(() => {
    if (!authReady) return;
    const timer = window.setTimeout(() => {
      if (state.isAuthenticated) {
        navigate(state.profile ? '/accueil' : '/onboarding/profil', { replace: true });
      } else {
        navigate('/bienvenue', { replace: true });
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [navigate, state.isAuthenticated, state.profile, authReady]);

  return (
    <MobileShell className="px-6 py-8 justify-between items-center">
      <div className="h-10" />

      <section className="flex flex-col items-center text-center gap-6">
        <div className="w-[104px] h-[104px] rounded-card bg-primary text-on-primary flex items-center justify-center shadow-[0_12px_32px_rgba(17,17,17,0.14)]">
          <CalRepasLogo size={60} />
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="text-display-lg-mobile text-ink tracking-tight">CalRepas</h1>
          <p className="text-title-md text-ink-muted max-w-[260px]">
            {t('splash.description')}
          </p>
        </div>
      </section>

      <footer className="w-full flex flex-col items-center gap-4 pb-4">
        <div className="flex items-center gap-1.5" aria-label={t('common.loading')}>
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
          <span className="w-2 h-2 rounded-full bg-outline-variant animate-pulse" />
        </div>
        <span className="text-label-md text-ink-muted">{t('nutrition.smart')}</span>
      </footer>
    </MobileShell>
  );
}
