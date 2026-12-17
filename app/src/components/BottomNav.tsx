import { Camera, Home, TrendingUp, User, UtensilsCrossed } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router';

export function BottomNav() {
  const navigate = useNavigate();

  return (
    <nav
      aria-label="Navigation principale"
      className="sticky bottom-0 z-30 w-full bg-surface border-t border-outline-variant px-2 pt-2 pb-4 grid grid-cols-5 items-center"
    >
      <NavLink
        to="/accueil"
        className={({ isActive }) =>
          `min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors duration-120 ${
            isActive ? 'text-ink font-semibold' : 'text-ink-muted'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <Home className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.3 : 1.8} aria-hidden="true" />
            <span className="text-label-sm">Accueil</span>
          </>
        )}
      </NavLink>

      <NavLink
        to="/progres"
        className={({ isActive }) =>
          `min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors duration-120 ${
            isActive ? 'text-ink font-semibold' : 'text-ink-muted'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <TrendingUp className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.3 : 1.8} aria-hidden="true" />
            <span className="text-label-sm">Progrès</span>
          </>
        )}
      </NavLink>

      <div className="flex flex-col items-center justify-center">
        <button
          type="button"
          onClick={() => navigate('/scanner')}
          aria-label="Scanner un repas"
          className="w-[56px] h-[56px] -mt-6 rounded-full bg-primary text-on-primary shadow-[0_8px_20px_rgba(17,17,17,0.22)] flex items-center justify-center active:scale-95 transition-transform duration-120"
        >
          <Camera className="w-[26px] h-[26px]" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <NavLink
        to="/aliments"
        className={({ isActive }) =>
          `min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors duration-120 ${
            isActive ? 'text-ink font-semibold' : 'text-ink-muted'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <UtensilsCrossed className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.3 : 1.8} aria-hidden="true" />
            <span className="text-label-sm">Aliments</span>
          </>
        )}
      </NavLink>

      <NavLink
        to="/profil"
        className={({ isActive }) =>
          `min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors duration-120 ${
            isActive ? 'text-ink font-semibold' : 'text-ink-muted'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <User className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.3 : 1.8} aria-hidden="true" />
            <span className="text-label-sm">Profil</span>
          </>
        )}
      </NavLink>
    </nav>
  );
}
