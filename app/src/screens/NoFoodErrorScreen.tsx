import { Camera, UtensilsCrossed, X } from 'lucide-react';
import { useNavigate } from 'react-router';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/AppStateContext';

export function NoFoodErrorScreen() {
  const navigate = useNavigate();
  const { pendingScanPhoto } = useAppState();

  return (
    <MobileShell className="bg-[#111214] justify-between relative overflow-hidden">
      {pendingScanPhoto && (
        <img
          src={pendingScanPhoto}
          alt="Photo analysée sans nourriture détectée"
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-black/50 pointer-events-none" />

      <header className="relative z-10 flex items-center justify-between px-5 pt-6">
        <button
          type="button"
          onClick={() => navigate('/accueil')}
          aria-label="Fermer"
          className="w-[44px] h-[44px] rounded-full bg-black/50 text-white flex items-center justify-center border border-white/20"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      <footer className="relative z-10 px-5 pb-8">
        <div className="rounded-card bg-surface text-ink p-6 shadow-xl flex flex-col items-center text-center gap-4">
          <div className="w-14 h-14 rounded-full bg-error-soft text-error flex items-center justify-center">
            <UtensilsCrossed className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-headline-sm text-ink">Je ne vois pas de nourriture sur cette photo</h1>
            <p className="text-body-md text-ink-muted">
              Assure-toi que ton plat est bien éclairé et centré dans le cadre, ou décris-le manuellement.
            </p>
          </div>

          <div className="w-full flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={() => navigate('/scanner')}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[52px] px-6 rounded-full bg-primary text-on-primary hover:opacity-90 text-label-lg"
            >
              <Camera className="w-5 h-5" aria-hidden="true" />
              Reprendre une photo
            </button>
            <button
              type="button"
              onClick={() => navigate('/decrire')}
              className="w-full inline-flex items-center justify-center min-h-[48px] px-6 rounded-full bg-surface text-ink border border-outline-variant text-label-lg"
            >
              Décrire mon repas
            </button>
          </div>
        </div>
      </footer>
    </MobileShell>
  );
}
