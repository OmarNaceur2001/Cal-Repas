import { ShieldCheck, X } from 'lucide-react';
import { useI18n } from '../i18n/useI18n';

interface AiConsentModalProps {
  open: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export function AiConsentModal({ open, onAccept, onDecline }: AiConsentModalProps) {
  const { t } = useI18n();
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
            aria-label={t('common.close')}
            className="w-[44px] h-[44px] rounded-full bg-surface-low text-ink flex items-center justify-center"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <h2 id="ai-consent-title" className="text-headline-sm text-ink">
            {t('aiConsent.title')}
          </h2>
          <p className="text-body-md text-ink-muted">
            {t('aiConsent.body')}
          </p>
          <p className="text-label-md text-ink-muted">
            {t('aiConsent.notice')}
          </p>
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <button
            type="button"
            onClick={onAccept}
            className="w-full min-h-[52px] px-6 rounded-full bg-primary text-on-primary text-label-lg hover:opacity-90 active:scale-[0.98] transition-transform duration-120"
          >
            {t('aiConsent.accept')}
          </button>
          <button
            type="button"
            onClick={onDecline}
            className="w-full min-h-[48px] px-6 rounded-full bg-surface text-ink border border-outline-variant text-label-lg"
          >
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
