import { useI18n } from './useI18n';
import type { LanguagePreference } from './language';

export function LanguageSelector({ className = '' }: { className?: string }) {
  const { preference, setLanguagePreference, t } = useI18n();
  const options: Array<{ value: LanguagePreference; label: string }> = [
    { value: 'auto', label: t('common.automaticLanguage') },
    { value: 'fr', label: t('common.languageFrench') },
    { value: 'ar', label: t('common.languageArabic') },
    { value: 'en', label: t('common.languageEnglish') },
  ];

  return (
    <label className={`inline-flex shrink-0 items-center gap-2 text-label-sm text-ink-muted ${className}`}>
      <span className="sr-only">{t('common.language')}</span>
      <select
        aria-label={t('common.language')}
        value={preference}
        onChange={(event) => setLanguagePreference(event.target.value as LanguagePreference)}
        className="min-h-[44px] min-w-[176px] w-[176px] shrink-0 cursor-pointer rounded-full border border-outline-variant bg-surface px-3 text-label-md text-ink focus:border-primary focus:outline-none"
      >
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}
