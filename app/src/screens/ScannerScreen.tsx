import {
  Barcode,
  Camera,
  FileEdit,
  Flashlight,
  FlashlightOff,
  Image as ImageIcon,
  ScanLine,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router';
import { AiConsentModal } from '../components/AiConsentModal';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/AppStateContext';
import { compressImageFile } from '../lib/image';

export function ScannerScreen() {
  const navigate = useNavigate();
  const { state, acceptAiConsent, setPendingScanPhoto } = useAppState();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [flashOn, setFlashOn] = useState(false);
  const [cameraDenied, setCameraDenied] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [consentOpen, setConsentOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const runWithConsent = (action: () => void) => {
    if (state.aiConsentAccepted) {
      action();
      return;
    }
    setPendingAction(() => action);
    setConsentOpen(true);
  };

  const handleAcceptConsent = () => {
    acceptAiConsent();
    setConsentOpen(false);
    const fn = pendingAction;
    setPendingAction(null);
    fn?.();
  };

  const handleShutter = () => {
    setFileError(null);
    runWithConsent(() => cameraInputRef.current?.click());
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFileError(null);
    try {
      const dataUrl = await compressImageFile(file);
      setPendingScanPhoto(dataUrl);
      navigate('/analyse');
    } catch (error) {
      setFileError(error instanceof Error ? error.message : 'Impossible de lire cette photo.');
    }
  };

  return (
    <MobileShell className="bg-[#111214] text-[#F4F4F2] justify-between relative overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Camera viewfinder background (native camera integrated in Phase 3) */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#1A1C1F] via-[#111214] to-black pointer-events-none" />

      {/* Top controls */}
      <header className="relative z-10 flex items-center justify-between px-5 pt-6">
        <button
          type="button"
          onClick={() => navigate('/accueil')}
          aria-label="Fermer le scanner"
          className="w-[44px] h-[44px] rounded-full bg-black/50 text-white flex items-center justify-center border border-white/20"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="px-4 py-1.5 rounded-full bg-black/50 border border-white/20">
          <span className="text-label-md text-white">Place ton repas dans le cadre</span>
        </div>

        <button
          type="button"
          disabled
          onClick={() => setFlashOn(false)}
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

      {/* Center viewfinder or permission refused state */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-8 py-6">
        {cameraDenied ? (
          <div className="w-full rounded-card bg-surface text-ink p-6 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-error-soft text-error flex items-center justify-center">
              <Camera className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-headline-sm text-ink">Accès à la caméra refusé</h2>
            <p className="text-body-md text-ink-muted">
              Autorise la caméra dans les réglages de ton appareil, ou importe une photo depuis ta galerie.
            </p>
            <div className="flex flex-col gap-2 w-full pt-1">
              <button
                type="button"
                onClick={() => setCameraDenied(false)}
                className="w-full min-h-[48px] rounded-full bg-primary text-on-primary text-label-lg"
              >
                Réessayer
              </button>
              <button
                type="button"
                onClick={() => runWithConsent(() => fileInputRef.current?.click())}
                className="w-full min-h-[44px] rounded-full border border-outline-variant text-ink text-label-lg"
              >
                Choisir depuis la galerie
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full aspect-square max-w-[280px] relative flex flex-col items-center justify-center">
            <div className="absolute top-0 left-0 w-10 h-10 border-t-[3px] border-l-[3px] border-accent rounded-tl-lg" />
            <div className="absolute top-0 right-0 w-10 h-10 border-t-[3px] border-r-[3px] border-accent rounded-tr-lg" />
            <div className="absolute bottom-0 left-0 w-10 h-10 border-b-[3px] border-l-[3px] border-accent rounded-bl-lg" />
            <div className="absolute bottom-0 right-0 w-10 h-10 border-b-[3px] border-r-[3px] border-accent rounded-br-lg" />

            <Camera className="w-10 h-10 text-white/40 mb-2" aria-hidden="true" />
            <p className="text-label-md text-white/60 text-center max-w-[200px]">
              Flux caméra connecté en Phase 3. Tu peux importer une photo ou décrire ton repas.
            </p>
          </div>
        )}
      </div>

      {/* Bottom mode selector & shutter */}
      <footer className="relative z-10 flex flex-col items-center gap-6 px-5 pb-8">
        {fileError && <p role="alert" className="w-full rounded-lg bg-white text-red-700 px-4 py-2 text-label-md">{fileError}</p>}
        <div className="grid grid-cols-4 gap-1 w-full p-1 rounded-card bg-black/60 border border-white/15">
          <button
            type="button"
            className="min-h-[48px] px-1 py-1.5 rounded-lg bg-white text-[#111111] flex flex-col items-center justify-center gap-0.5"
          >
            <ScanLine className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="text-label-sm leading-tight text-center">Scanner un plat</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/scanner/code-barres')}
            className="min-h-[48px] px-1 py-1.5 rounded-lg text-white hover:bg-white/10 flex flex-col items-center justify-center gap-0.5"
          >
            <Barcode className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="text-label-sm leading-tight text-center">Code-barres</span>
          </button>

          <button
            type="button"
            onClick={() => runWithConsent(() => fileInputRef.current?.click())}
            className="min-h-[48px] px-1 py-1.5 rounded-lg text-white hover:bg-white/10 flex flex-col items-center justify-center gap-0.5"
          >
            <ImageIcon className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="text-label-sm leading-tight text-center">Galerie</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/decrire')}
            className="min-h-[48px] px-1 py-1.5 rounded-lg text-white hover:bg-white/10 flex flex-col items-center justify-center gap-0.5"
          >
            <FileEdit className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="text-label-sm leading-tight text-center">Décrire</span>
          </button>
        </div>

        <div className="flex items-center justify-center w-full">
          <button
            type="button"
            onClick={handleShutter}
            aria-label="Prendre une photo"
            className="w-[76px] h-[76px] rounded-full border-4 border-white p-1 flex items-center justify-center active:scale-95 transition-transform duration-120"
          >
            <span className="w-full h-full rounded-full bg-white block" />
          </button>
        </div>
      </footer>

      <AiConsentModal
        open={consentOpen}
        onAccept={handleAcceptConsent}
        onDecline={() => {
          setConsentOpen(false);
          setPendingAction(null);
        }}
      />
    </MobileShell>
  );
}
