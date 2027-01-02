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

  const toggle = async () => {
    try {
      if (useNative) {
        await BarcodeScanner.toggleTorch();
      } else {
        await videoTrack(videoRef.current)?.applyConstraints({
          advanced: [{ torch: !on } as MediaTrackConstraintSet],
        });
      }
      setOn((value) => !value);
    } catch {
      setAvailable(false);
    }
  };

  const Icon = on ? Flashlight : FlashlightOff;
  return (
    <button
      type="button"
      onClick={() => void toggle()}
      disabled={!available}
      aria-pressed={on}
      aria-label={t(!available ? 'flash.unavailable' : on ? 'flash.off' : 'flash.on')}
      className={`w-[44px] h-[44px] rounded-full flex items-center justify-center border border-white/20 ${on ? 'bg-white text-black' : 'bg-black/50 text-white'} disabled:opacity-40`}
    >
      <Icon className="w-5 h-5" aria-hidden="true" />
    </button>
  );
}
