import { Barcode, Flashlight, FlashlightOff, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MobileShell } from '../components/MobileShell';

export function BarcodeScannerScreen() {
  const navigate = useNavigate();
  const [flashOn, setFlashOn] = useState(false);

  return (
    <MobileShell className="bg-[#111214] text-white justify-between relative overflow-hidden">
      <section className="relative flex-1 min-h-[340px] flex flex-col justify-between">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A1C1F] via-[#111214] to-black pointer-events-none" />

        <header className="relative z-10 flex items-center justify-between px-5 pt-6">
          <button
            type="button"
            onClick={() => navigate('/scanner')}
            aria-label="Fermer"
            className="w-[44px] h-[44px] rounded-full bg-black/50 text-white flex items-center justify-center border border-white/20"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="px-4 py-1.5 rounded-full bg-black/55 border border-white/20 flex items-center gap-1.5">
            <Barcode className="w-4 h-4 text-accent" aria-hidden="true" />
            <span className="text-label-md text-white">Vise un code-barres</span>
          </div>

          <button
            type="button"
            onClick={() => setFlashOn((v) => !v)}
            aria-label={flashOn ? 'Désactiver le flash' : 'Activer le flash'}
            className="w-[44px] h-[44px] rounded-full bg-black/50 text-white flex items-center justify-center border border-white/20"
          >
            {flashOn ? (
              <Flashlight className="w-5 h-5 text-accent" aria-hidden="true" />
            ) : (
              <FlashlightOff className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </header>

        <div className="relative z-10 flex-1 flex items-center justify-center px-8 py-6">
          <div className="w-full max-w-[260px] h-[110px] relative flex items-center justify-center">
            <div className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-accent rounded-tl-md" />
            <div className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-accent rounded-tr-md" />
            <div className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-accent rounded-bl-md" />
            <div className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-accent rounded-br-md" />
            <div className="w-full h-0.5 bg-accent/80" />
          </div>
        </div>
      </section>

      {/* Bottom sheet empty/waiting state (wired to ML Kit + Open Food Facts in Phase 5) */}
      <section className="relative z-10 -mt-5 rounded-t-card bg-bg text-ink px-5 pt-4 pb-8 flex flex-col gap-4">
        <div className="w-10 h-1 rounded-full bg-outline-variant mx-auto" />

        <div className="flex flex-col gap-1 text-center py-2">
          <h1 className="text-headline-sm text-ink">En attente d&apos;un code-barres</h1>
          <p className="text-body-md text-ink-muted">
            Le lecteur ML Kit / Open Food Facts sera activé en Phase 5. Produit introuvable ou sans code-barres ?
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/decrire')}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-6 rounded-full bg-primary text-on-primary hover:opacity-90 text-label-lg"
        >
          Décrire mon repas
        </button>
      </section>
    </MobileShell>
  );
}
