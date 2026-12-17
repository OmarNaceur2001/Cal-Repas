import { ShieldCheck, X } from 'lucide-react';

interface AiConsentModalProps {
  open: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export function AiConsentModal({ open, onAccept, onDecline }: AiConsentModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-consent-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4"
    >
      <div className="w-full max-w-[390px] rounded-card bg-surface text-ink p-6 shadow-xl flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="w-12 h-12 rounded-full bg-accent-soft text-on-accent flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={onDecline}
            aria-label="Fermer"
            className="w-[44px] h-[44px] rounded-full bg-surface-low text-ink flex items-center justify-center"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <h2 id="ai-consent-title" className="text-headline-sm text-ink">
            Analyse par intelligence artificielle
          </h2>
          <p className="text-body-md text-ink-muted">
            Pour estimer les calories et macronutriments, ta photo est envoyée de manière sécurisée à notre serveur
            puis analysée par un modèle d&apos;IA.
          </p>
          <p className="text-label-md text-ink-muted">
            Les résultats sont des estimations nutritionnelles et ne constituent pas un avis médical.
          </p>
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <button
            type="button"
            onClick={onAccept}
            className="w-full min-h-[52px] px-6 rounded-full bg-primary text-on-primary text-label-lg hover:opacity-90 active:scale-[0.98] transition-transform duration-120"
          >
            Accepter et analyser
          </button>
          <button
            type="button"
            onClick={onDecline}
            className="w-full min-h-[48px] px-6 rounded-full bg-surface text-ink border border-outline-variant text-label-lg"
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}
