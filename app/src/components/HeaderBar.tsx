import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useI18n } from '../i18n/useI18n';

interface HeaderBarProps {
  title?: string;
  onBack?: () => void;
  right?: ReactNode;
  backLabel?: string;
}

export function HeaderBar({ title, onBack, right, backLabel }: HeaderBarProps) {
  const navigate = useNavigate();
  const { t } = useI18n();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  return (
    <header className="flex items-center justify-between pt-1">
      <button
        type="button"
        onClick={handleBack}
        aria-label={backLabel ?? t('common.back')}
        className="w-[44px] h-[44px] rounded-full bg-surface text-ink border border-outline-variant flex items-center justify-center active:scale-95 transition-transform duration-120 shrink-0"
      >
        <ArrowLeft className="directional-back w-5 h-5" aria-hidden="true" />
      </button>
      {title ? <h1 className="text-title-lg text-ink">{title}</h1> : <div />}
      {right ? right : <div className="w-[44px]" />}
    </header>
  );
}
