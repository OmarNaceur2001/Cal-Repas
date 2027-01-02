import { Barcode as BarcodeIcon, FlashlightOff, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import {
  BarcodeFormat,
  BarcodeScanner,
  LensFacing,
} from '@capacitor-mlkit/barcode-scanning';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { PluginListenerHandle } from '@capacitor/core';
import { useNavigate } from 'react-router';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { useI18n } from '../i18n/useI18n';
import { getLocalizedClientError } from '../lib/functionError';

interface DetectedBarcode {
  rawValue: string;
}

interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<DetectedBarcode[]>;
}

type BarcodeDetectorConstructor = {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
};

interface OpenFoodFactsProduct {
  product_name?: string;
  brands?: string;
  serving_size?: string;
  nutriments?: Record<string, number | string | undefined>;
}

interface OpenFoodFactsResponse {
  status?: number;
  product?: OpenFoodFactsProduct;
}

export function BarcodeScannerScreen() {
  const navigate = useNavigate();
  const { setDraftScanMeal } = useAppState();
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const zxingControlsRef = useRef<{ stop: () => void } | null>(null);
  const nativeListenerRef = useRef<PluginListenerHandle | null>(null);
  const handledRef = useRef(false);
  const [manualCode, setManualCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [cameraMessage, setCameraMessage] = useState(() => t('barcode.searching'));

  const stopCamera = useCallback(async () => {
    zxingControlsRef.current?.stop();
    zxingControlsRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;

    if (Capacitor.isNativePlatform()) {
      document.body.classList.remove('barcode-scanner-active');
      const listener = nativeListenerRef.current;
      nativeListenerRef.current = null;
      await listener?.remove().catch(() => undefined);
      await BarcodeScanner.stopScan().catch(() => undefined);
    }
  }, []);

  const lookupProduct = useCallback(async (rawCode: string) => {
    const code = rawCode.replace(/\s+/g, '');
    if (!/^\d{8,14}$/.test(code)) {
      setError(t('barcode.invalid'));
      return;
    }

    setLoading(true);
    setError(null);
    await stopCamera();
    try {
      const response = await fetch(
        'https://world.openfoodfacts.org/api/v2/product/' + encodeURIComponent(code) + '.json?fields=product_name,brands,serving_size,nutriments',
        { headers: { Accept: 'application/json' } },
      );
      // Open Food Facts answers 404 for unknown products.
      if (response.status === 404) throw new Error(t('barcode.notFound'));
      if (!response.ok) throw new Error(t('barcode.lookupFailed'));

      const payload = (await response.json()) as OpenFoodFactsResponse;
      if (payload.status !== 1 || !payload.product) {
        throw new Error(t('barcode.notFound'));
      }

      const product = payload.product;
      const nutrition = product.nutriments ?? {};
      const readNumber = (key: string) => {
        const value = Number(nutrition[key]);
        return Number.isFinite(value) && value >= 0 ? value : null;
      };
      const kcal = readNumber('energy-kcal_100g') ?? (() => {
        const kj = readNumber('energy_100g');
        return kj === null ? null : kj / 4.184;
      })();
      const protein = readNumber('proteins_100g');
      const carbs = readNumber('carbohydrates_100g');
      const fat = readNumber('fat_100g');

      if (kcal === null || protein === null || carbs === null || fat === null) {
        throw new Error(t('barcode.incomplete'));
      }

      const servingMatch = product.serving_size?.match(/([0-9]+(?:[.,][0-9]+)?)\s*g\b/i);
      const grams = servingMatch ? Number(servingMatch[1].replace(',', '.')) : 100;
      const productName = product.product_name?.trim();
      if (!productName) throw new Error(t('barcode.productNameMissing'));

      const name = product.brands?.trim()
        ? productName + ' — ' + product.brands.trim()
        : productName;

      setDraftScanMeal({
        name: productName,
        mealType: 'snack',
        portions: 1,
        items: [{
          id: crypto.randomUUID(),
          name,
          grams: Number.isFinite(grams) && grams > 0 ? grams : 100,
          per100g: {
            kcal: Math.round(kcal * 10) / 10,
            protein: Math.round(protein * 10) / 10,
            carbs: Math.round(carbs * 10) / 10,
            fat: Math.round(fat * 10) / 10,
          },
        }],
        source: 'barcode',
      });
      navigate('/resultat');
    } catch (lookupError) {
      setError(getLocalizedClientError(lookupError, t, 'barcode.errorSearching'));
      setCameraMessage(t('barcode.stopped'));
    } finally {
      setLoading(false);
    }
  }, [navigate, setDraftScanMeal, stopCamera, t]);

  const handleManualSubmit = (event: FormEvent) => {
    event.preventDefault();
    void lookupProduct(manualCode);
  };

  useEffect(() => {
    let active = true;
    let timeoutId = 0;
    handledRef.current = false;

    const onDetectedCode = (rawValue: string) => {
      const code = rawValue.trim().replace(/\s+/g, '');
      if (!active || handledRef.current || !/^\d{8,14}$/.test(code)) return;
      handledRef.current = true;
      setManualCode(code);
      void lookupProduct(code);
    };

    const startNativeScanner = async () => {
      const current = await BarcodeScanner.checkPermissions();
      const permission = current.camera === 'granted'
        ? current
        : await BarcodeScanner.requestPermissions();
      if (!active) return;
      if (permission.camera !== 'granted') {
        throw new Error(t('barcode.permission'));
      }

      document.body.classList.add('barcode-scanner-active');
      nativeListenerRef.current = await BarcodeScanner.addListener('barcodesScanned', ({ barcodes }) => {
        const code = barcodes.find((item) => item.rawValue && /^\d{8,14}$/.test(item.rawValue))?.rawValue;
        if (code) onDetectedCode(code);
      });
      await BarcodeScanner.startScan({
        formats: [
          BarcodeFormat.Ean13,
          BarcodeFormat.Ean8,
          BarcodeFormat.UpcA,
          BarcodeFormat.UpcE,
          BarcodeFormat.Code128,
        ],
        lensFacing: LensFacing.Back,
      });
      setCameraMessage(t('barcode.place'));
    };

    const startWebScanner = async () => {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        throw new Error(t('barcode.https'));
      }

      const detectorConstructor = (window as unknown as {
        BarcodeDetector?: BarcodeDetectorConstructor;
      }).BarcodeDetector;

      // Some browsers expose BarcodeDetector but cannot read product barcodes.
      const supported = await detectorConstructor?.getSupportedFormats?.().catch((): string[] => []);
      if (!active) return;

      if (detectorConstructor && supported?.includes('ean_13')) {
        const detector = new detectorConstructor({
          formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
        });
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' } },
        });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (!videoRef.current) throw new Error(t('barcode.previewUnavailable'));
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraMessage(t('barcode.place'));

        const scan = async () => {
          if (!active || handledRef.current || !videoRef.current) return;
          try {
            if (videoRef.current.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
              const results = await detector.detect(videoRef.current);
              const code = results.find((result) => /^\d{8,14}$/.test(result.rawValue))?.rawValue;
              if (code) {
                onDetectedCode(code);
                return;
              }
            }
          } catch {
            // Ignore a single blurred or incomplete frame and continue scanning.
          }
          if (active && !handledRef.current) timeoutId = window.setTimeout(scan, 250);
        };

        timeoutId = window.setTimeout(scan, 250);
        return;
      }

      // BarcodeDetector is not available in every browser. ZXing provides the web fallback.
      const reader = new BrowserMultiFormatReader();
      if (!videoRef.current) throw new Error(t('barcode.previewUnavailable'));
      const controls = await reader.decodeFromConstraints(
        { audio: false, video: { facingMode: { ideal: 'environment' } } },
        videoRef.current,
        (result) => {
          if (result) onDetectedCode(result.getText());
        },
      );
      if (!active) {
        controls.stop();
        return;
      }
      zxingControlsRef.current = controls;
      setCameraMessage(t('barcode.automatic'));
    };

    const startScanner = async () => {
      try {
        if (Capacitor.isNativePlatform()) await startNativeScanner();
        else await startWebScanner();
      } catch (startError) {
        if (!active) return;
        await stopCamera();
        const message = getLocalizedClientError(startError, t, 'barcode.startFailed');
        setCameraMessage(message);
        setError(message);
      }
    };

    void startScanner();
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      void stopCamera();
    };
  }, [attempt, lookupProduct, stopCamera, t]);

  return (
    <MobileShell className="barcode-native-camera-shell bg-[#111214] text-white justify-between relative overflow-hidden">
      <section className="barcode-native-camera-stage relative flex-1 min-h-[340px] flex flex-col justify-between">
        {!Capacitor.isNativePlatform() && (
          <video
            ref={videoRef}
            muted
            playsInline
            autoPlay
            aria-label={t('barcode.camera')}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="barcode-native-camera-shade absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/30 pointer-events-none" />

        <header className="relative z-10 flex items-center justify-between px-5 pt-6">
          <button
            type="button"
            onClick={() => {
              void stopCamera();
              navigate('/scanner');
            }}
            aria-label={t('common.close')}
            className="w-[44px] h-[44px] rounded-full bg-black/50 text-white flex items-center justify-center border border-white/20"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="px-4 py-1.5 rounded-full bg-black/55 border border-white/20 flex items-center gap-1.5">
            <BarcodeIcon className="w-4 h-4 text-accent" aria-hidden="true" />
            <span className="text-label-md text-white">{t('barcode.aim')}</span>
          </div>

          <button
            type="button"
            disabled
            aria-label={t('barcode.flashUnavailable')}
            className="w-[44px] h-[44px] rounded-full bg-black/50 text-white/40 flex items-center justify-center border border-white/20"
          >
            <FlashlightOff className="w-5 h-5" aria-hidden="true" />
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

      <section className="relative z-10 -mt-5 rounded-t-card bg-bg text-ink px-5 pt-4 pb-8 flex flex-col gap-4">
        <div className="w-10 h-1 rounded-full bg-outline-variant mx-auto" />

        <div className="flex flex-col gap-1 text-center py-2">
          <h1 className="text-headline-sm text-ink">{t('barcode.waiting')}</h1>
          <p className="text-body-md text-ink-muted">{cameraMessage}</p>
        </div>

        <form onSubmit={handleManualSubmit} className="flex flex-col gap-2">
          <label className="text-label-md text-ink" htmlFor="barcode-manual-input">{t('barcode.enter')}</label>
          <div className="flex items-center gap-2">
            <input
              id="barcode-manual-input"
              inputMode="numeric"
              autoComplete="off"
              value={manualCode}
              onChange={(event) => setManualCode(event.target.value.replace(/\D/g, '').slice(0, 14))}
              placeholder="3017624010701"
              dir="ltr"
              className="min-w-0 flex-1 min-h-[48px] px-4 rounded-lg bg-surface-low border border-outline-variant text-body-md text-ink placeholder:text-ink-muted focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={loading || manualCode.length < 8}
              className="min-h-[48px] px-5 rounded-full bg-primary text-on-primary text-label-lg disabled:opacity-50"
            >
              {loading ? t('barcode.searching') : t('barcode.search')}
            </button>
          </div>
        </form>

        {error && <p role="alert" className="rounded-lg bg-error-soft text-error px-4 py-3 text-label-md">{error}</p>}

        {error && !loading && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setManualCode('');
              setCameraMessage(t('barcode.searching'));
              setAttempt((value) => value + 1);
            }}
            className="w-full min-h-[48px] rounded-full border border-outline-variant text-label-lg text-ink"
          >
            {t('barcode.retry')}
          </button>
        )}

        <button
          type="button"
          onClick={() => navigate('/decrire')}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-6 rounded-full bg-primary text-on-primary hover:opacity-90 text-label-lg"
        >
          {t('barcode.manual')}
        </button>
      </section>
    </MobileShell>
  );
}
