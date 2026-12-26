import {
  Barcode,
  Camera,
  FileEdit,
  FlashlightOff,
  Image as ImageIcon,
  ScanLine,
  X,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Camera as NativeCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router';
import { AiConsentModal } from '../components/AiConsentModal';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { compressImageFile } from '../lib/image';

const MAX_CAPTURE_DIMENSION = 1280;

export function ScannerScreen() {
  const navigate = useNavigate();
  const { state, acceptAiConsent, setPendingScanPhoto } = useAppState();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraRequestIdRef = useRef(0);
  const metadataCleanupRef = useRef<(() => void) | null>(null);

  const [cameraDenied, setCameraDenied] = useState(false);
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const isNative = Capacitor.isNativePlatform();

  const stopWebCamera = useCallback(() => {
    cameraRequestIdRef.current += 1;
    metadataCleanupRef.current?.();
    metadataCleanupRef.current = null;
    const stream = streamRef.current;
    streamRef.current = null;
    stream?.getTracks().forEach((track) => track.stop());
    const video = videoRef.current;
    if (video && video.srcObject === stream) video.srcObject = null;
  }, []);

  const startWebCamera = useCallback(async () => {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraDenied(true);
      setCameraMessage('La caméra nécessite HTTPS ou localhost. Tu peux toujours choisir une photo depuis la galerie.');
      return;
    }

    const requestId = ++cameraRequestIdRef.current;
    let stream: MediaStream | null = null;

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' } },
      });

      // React StrictMode can clean up the first mount while getUserMedia is pending.
      // Never attach a stream that belongs to an obsolete effect/request.
      if (requestId !== cameraRequestIdRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const video = videoRef.current;
      if (!video) throw new Error('La prévisualisation de la caméra est indisponible.');

      streamRef.current = stream;
      // Attach this stream once. Reassigning srcObject can interrupt play().
      if (video.srcObject !== stream) video.srcObject = stream;

      if (video.readyState < HTMLMediaElement.HAVE_METADATA) {
        await new Promise<void>((resolve, reject) => {
          const cleanup = () => {
            video.removeEventListener('loadedmetadata', onLoadedMetadata);
            video.removeEventListener('error', onError);
            if (metadataCleanupRef.current === cancel) metadataCleanupRef.current = null;
          };
          const cancel = () => {
            cleanup();
            resolve();
          };
          const onLoadedMetadata = () => {
            cleanup();
            resolve();
          };
          const onError = () => {
            cleanup();
            reject(new Error('Impossible de charger l’aperçu de la caméra.'));
          };
          metadataCleanupRef.current = cancel;
          video.addEventListener('loadedmetadata', onLoadedMetadata, { once: true });
          video.addEventListener('error', onError, { once: true });
          if (requestId !== cameraRequestIdRef.current) cancel();
        });
      }

      if (requestId !== cameraRequestIdRef.current) return;

      try {
        await video.play();
      } catch (playError) {
        if (playError instanceof DOMException && playError.name === 'AbortError') {
          // Expected when browser media loading is interrupted during effect cleanup.
          if (requestId !== cameraRequestIdRef.current) return;
          console.warn('Camera preview play() was interrupted; the stream remains available.');
          return;
        }
        throw playError;
      }

      if (requestId === cameraRequestIdRef.current) {
        setCameraDenied(false);
        setCameraMessage(null);
      }
    } catch (error) {
      if (requestId !== cameraRequestIdRef.current) {
        stream?.getTracks().forEach((track) => track.stop());
        return;
      }
      metadataCleanupRef.current?.();
      metadataCleanupRef.current = null;
      stream?.getTracks().forEach((track) => track.stop());
      if (streamRef.current === stream) streamRef.current = null;
      const video = videoRef.current;
      if (video && video.srcObject === stream) video.srcObject = null;

      const name = error instanceof DOMException ? error.name : '';
      setCameraDenied(true);
      setCameraMessage(
        name === 'NotAllowedError' || name === 'SecurityError'
          ? 'Autorisation caméra refusée. Autorise la caméra dans les paramètres du navigateur, ou choisis une photo dans la galerie.'
          : error instanceof Error
            ? error.message
            : 'Impossible d’ouvrir la caméra. Vérifie les permissions ou choisis une photo depuis la galerie.',
      );
    }
  }, []);
  useEffect(() => {
    if (isNative) return;
    const timer = window.setTimeout(() => void startWebCamera(), 0);
    return () => {
      window.clearTimeout(timer);
      stopWebCamera();
    };
  }, [isNative, startWebCamera, stopWebCamera]);

  const runWithConsent = (action: () => void) => {
    if (state.aiConsentAccepted) {
      action();
      return;
    }
    setPendingAction(() => action);
    setConsentOpen(true);
  };

  const prepareImage = async (file: File) => {
    setFileError(null);
    setCapturing(true);
    try {
      const dataUrl = await compressImageFile(file, MAX_CAPTURE_DIMENSION);
      setPendingScanPhoto(dataUrl);
      stopWebCamera();
      navigate('/analyse');
    } catch (error) {
      setFileError(error instanceof Error ? error.message : 'Impossible de préparer cette photo.');
    } finally {
      setCapturing(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) await prepareImage(file);
  };

  const captureWebFrame = async () => {
    const video = videoRef.current;
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth || !video.videoHeight) {
      setFileError(cameraMessage ?? 'La caméra n’est pas prête. Réessaie ou choisis une photo depuis la galerie.');
      return;
    }

    const ratio = Math.min(1, MAX_CAPTURE_DIMENSION / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * ratio));
    canvas.height = Math.max(1, Math.round(video.videoHeight * ratio));
    const context = canvas.getContext('2d');
    if (!context) {
      setFileError('Le navigateur ne peut pas capturer cette image.');
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
    if (!blob) {
      setFileError('Impossible de créer la photo. Réessaie.');
      return;
    }
    await prepareImage(new File([blob], 'calrepas-' + Date.now() + '.jpg', { type: 'image/jpeg' }));
  };

  const captureNativePhoto = async (source: CameraSource) => {
    setCapturing(true);
    setFileError(null);
    try {
      const photo = await NativeCamera.getPhoto({
        source,
        resultType: CameraResultType.Uri,
        quality: 90,
        width: MAX_CAPTURE_DIMENSION,
        height: MAX_CAPTURE_DIMENSION,
        correctOrientation: true,
        allowEditing: false,
      });
      if (!photo.webPath) throw new Error('La caméra n’a pas retourné de photo. Réessaie.');
      const response = await fetch(photo.webPath);
      if (!response.ok) throw new Error('Impossible de lire la photo prise avec la caméra.');
      const blob = await response.blob();
      const file = new File([blob], 'calrepas-' + Date.now() + '.jpg', { type: blob.type || 'image/jpeg' });
      const dataUrl = await compressImageFile(file, MAX_CAPTURE_DIMENSION);
      setPendingScanPhoto(dataUrl);
      navigate('/analyse');
    } catch (error) {
      setFileError(error instanceof Error ? error.message : 'Impossible d’ouvrir la caméra.');
    } finally {
      setCapturing(false);
    }
  };

  const handleShutter = () => {
    setFileError(null);
    runWithConsent(() => {
      if (isNative) void captureNativePhoto(CameraSource.Camera);
      else void captureWebFrame();
    });
  };

  const handleGallery = () => {
    runWithConsent(() => {
      if (isNative) void captureNativePhoto(CameraSource.Photos);
      else fileInputRef.current?.click();
    });
  };

  const handleAcceptConsent = () => {
    acceptAiConsent();
    setConsentOpen(false);
    const action = pendingAction;
    setPendingAction(null);
    action?.();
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

      {!isNative && (
        <video
          ref={videoRef}
          muted
          playsInline
          aria-label="Aperçu en direct de la caméra"
          className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
        />
      )}

      <div className="absolute inset-0 bg-gradient-to-b from-[#1A1C1F]/55 via-[#111214]/65 to-black/85 pointer-events-none" />

      <header className="relative z-10 flex items-center justify-between px-5 pt-6">
        <button
          type="button"
          onClick={() => {
            stopWebCamera();
            navigate('/accueil');
          }}
          aria-label="Fermer le scanner"
          className="w-[44px] h-[44px] rounded-full bg-black/50 text-white flex items-center justify-center border border-white/20"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="px-4 py-1.5 rounded-full bg-black/50 border border-white/20">
          <span className="text-label-md text-white">Place ton repas dans le cadre</span>
        </div>

        <div className="w-[44px] h-[44px] rounded-full bg-black/50 text-white flex items-center justify-center border border-white/20" aria-hidden="true">
          <FlashlightOff className="w-5 h-5" />
        </div>
      </header>

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-8 py-6">
        {cameraDenied ? (
          <div className="w-full rounded-card bg-surface text-ink p-6 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-error-soft text-error flex items-center justify-center">
              <Camera className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-headline-sm text-ink">Accès à la caméra indisponible</h2>
            <p className="text-body-md text-ink-muted">
              {cameraMessage ?? 'Autorise la caméra dans les réglages de ton appareil, ou importe une photo depuis la galerie.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setCameraDenied(false);
                setCameraMessage(null);
                void startWebCamera();
              }}
              className="w-full min-h-[48px] rounded-full bg-primary text-on-primary text-label-lg"
            >
              Réessayer
            </button>
            <button
              type="button"
              onClick={handleGallery}
              className="w-full min-h-[44px] rounded-full border border-outline-variant text-ink text-label-lg"
            >
              Choisir depuis la galerie
            </button>
          </div>
        ) : (
          <div className="w-full aspect-square max-w-[280px] relative flex flex-col items-center justify-center">
            <div className="absolute top-0 left-0 w-10 h-10 border-t-[3px] border-l-[3px] border-accent rounded-tl-lg" />
            <div className="absolute top-0 right-0 w-10 h-10 border-t-[3px] border-r-[3px] border-accent rounded-tr-lg" />
            <div className="absolute bottom-0 left-0 w-10 h-10 border-b-[3px] border-l-[3px] border-accent rounded-bl-lg" />
            <div className="absolute bottom-0 right-0 w-10 h-10 border-b-[3px] border-r-[3px] border-accent rounded-br-lg" />
            {isNative && <Camera className="w-10 h-10 text-white/40 mb-2" aria-hidden="true" />}
            <p className="text-label-md text-white/80 text-center max-w-[220px]">
              {isNative
                ? 'Appuie sur le bouton pour ouvrir la caméra de ton appareil.'
                : 'Place ton repas dans le cadre, puis prends la photo.'}
            </p>
          </div>
        )}
      </div>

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
            onClick={handleGallery}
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
            disabled={capturing}
            onClick={handleShutter}
            aria-label="Prendre une photo"
            className="w-[76px] h-[76px] rounded-full border-4 border-white p-1 flex items-center justify-center active:scale-95 transition-transform duration-120 disabled:opacity-50"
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
