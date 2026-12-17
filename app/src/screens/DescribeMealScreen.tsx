import { Mic, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { HeaderBar } from '../components/HeaderBar';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/AppStateContext';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function DescribeMealScreen() {
  const navigate = useNavigate();
  const { setDraftScanMeal } = useAppState();
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const SpeechRecognitionCtor = useMemo(() => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
  }, []);

  const handleDictate = () => {
    if (!SpeechRecognitionCtor) return;
    const rec = new SpeechRecognitionCtor();
    rec.lang = 'fr-FR';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setText((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleEstimate = () => {
    if (!text.trim()) {
      setError('Décris ce que tu as mangé pour lancer une estimation.');
      return;
    }
    setError(null);
    // Navigate to Result screen (09) per Section 4 ("Estimer" returns the same result screen as 09)
    setDraftScanMeal({
      name: text.trim().slice(0, 60),
      mealType: 'lunch',
      portions: 1,
      items: [],
      source: 'describe',
    });
    navigate('/resultat');
  };

  return (
    <MobileShell className="px-5 py-6 justify-between">
      <div className="flex flex-col gap-6">
        <HeaderBar title="Décrire un repas" />

        <section className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-label-md text-ink-muted">Qu&apos;as-tu mangé ?</span>
            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ex : 2 œufs pochés, une tranche de pain complet et un demi-avocat"
              className="w-full p-3 rounded-lg bg-surface-low border-0 text-body-md text-ink placeholder:text-ink-muted focus:outline-none resize-none"
            />
          </label>

          {error && (
            <p role="alert" className="text-label-md text-error">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            {SpeechRecognitionCtor ? (
              <button
                type="button"
                onClick={handleDictate}
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full text-label-lg ${
                  listening ? 'bg-accent-soft text-on-accent' : 'bg-surface-low text-ink'
                }`}
              >
                <Mic className="w-5 h-5 text-accent" aria-hidden="true" />
                <span>{listening ? 'Écoute…' : 'Dicter'}</span>
              </button>
            ) : (
              <div />
            )}

            <button
              type="button"
              onClick={handleEstimate}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full bg-primary text-on-primary text-label-lg hover:opacity-90"
            >
              <Sparkles className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Estimer</span>
            </button>
          </div>
        </section>

        <section className="rounded-card bg-surface p-5 shadow-card text-center flex flex-col gap-1.5">
          <p className="text-title-md text-ink">Estimation nutritionnelle par IA</p>
          <p className="text-body-md text-ink-muted">
            Tu pourras ajuster les grammes et les ingrédients sur l&apos;écran de résultat.
          </p>
        </section>
      </div>

      <div />
    </MobileShell>
  );
}
