import { Capacitor } from '@capacitor/core';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import { Flashlight, FlashlightOff } from 'lucide-react';
import { useEffect, useState, type RefObject } from 'react';
import { useI18n } from '../i18n/useI18n';

function videoTrack(video: HTMLVideoElement | null): MediaStreamTrack | null {
  const stream = video?.srcObject;
  return stream instanceof MediaStream ? stream.getVideoTracks()[0] ?? null : null;
}

// Web: torch constraint on the video track. Native barcode scanner: ML Kit torch.
export function FlashButton({ videoRef, native = false }: { videoRef: RefObject<HTMLVideoElement | null>; native?: boolean }) {
  const { t } = useI18n();
  const [available, setAvailable] = useState(false);
  const [on, setOn] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const useNative = native && Capacitor.isNativePlatform();

  useEffect(() => {
    let active = true;
    let lastTrack: MediaStreamTrack | null = null;
    // The camera starts asynchronously and can be restarted, so check it regularly.
    const check = async () => {
      if (useNative) {
        const result = await BarcodeScanner.isTorchAvailable().catch(() => ({ available: false }));
        if (active) setAvailable(result.available);
        return;
      }
      const track = videoTrack(videoRef.current);
      if (track !== lastTrack) {
        lastTrack = track;
        setOn(false);
      }
      const capabilities = track?.getCapabilities?.() as { torch?: boolean } | undefined;
      setAvailable(Boolean(capabilities?.torch));
    };
    const timer = window.setInterval(() => void check(), 700);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [useNative, videoRef]);

  // Shows why the flash cannot be used, with the camera name to help diagnose it.
  const explain = (detail?: string) => {
    const camera = videoTrack(videoRef.current)?.label;
    setMessage([t('flash.unavailable'), camera, detail].filter(Boolean).join(' · '));
    window.setTimeout(() => setMessage(null), 8000);
  };

  const toggle = async () => {
    if (!available) {
      explain(videoTrack(videoRef.current) || useNative ? 'torch: no' : 'camera: off');
      return;
    }
    try {
      if (useNative) {
        await BarcodeScanner.toggleTorch();
      } else {
        await videoTrack(videoRef.current)?.applyConstraints({
          advanced: [{ torch: !on } as MediaTrackConstraintSet],
        });
      }
      setOn((value) => !value);
    } catch (error) {
      explain(error instanceof Error ? error.name : 'error');
    }
  };

  const Icon = on ? Flashlight : FlashlightOff;
  return (
    <div className="relative">
    <button
      type="button"
      onClick={() => void toggle()}
      aria-pressed={on}
      aria-label={t(!available ? 'flash.unavailable' : on ? 'flash.off' : 'flash.on')}
      className={`w-[44px] h-[44px] rounded-full flex items-center justify-center border border-white/20 ${on ? 'bg-white text-black' : 'bg-black/50 text-white'} ${available ? '' : 'opacity-50'}`}
    >
      <Icon className="w-5 h-5" aria-hidden="true" />
    </button>
    {message && (
      <p role="status" dir="auto" className="absolute top-12 right-0 z-20 w-56 rounded-lg bg-black/85 px-3 py-2 text-label-md text-white">
        {message}
      </p>
    )}
    </div>
  );
}
