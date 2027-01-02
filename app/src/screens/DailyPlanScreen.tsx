import { useUnits } from '../lib/useUnits';
import { ArrowLeft, BadgeCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { calculateDailyPlan } from '../lib/nutrition';
import { getLocalizedClientError } from '../lib/functionError';
import { useI18n } from '../i18n/useI18n';
import { LanguageSelector } from '../i18n/LanguageSelector';

export function DailyPlanScreen() {
  const navigate = useNavigate();
  const { t, formatNumber, plural } = useI18n();
  const { weightUnit, weightNumber } = useUnits();
  const { state, saveOnboardingProfile } = useAppState();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const d = state.onboardingDraft;

  const isComplete =
    typeof d.age === 'number' &&
    typeof d.heightCm === 'number' &&
    typeof d.currentWeightKg === 'number' &&
    typeof d.targetWeightKg === 'number';

  if (!isComplete) {
    return (
      <MobileShell className="px-5 py-6 justify-between">
        <header className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => navigate('/onboarding/objectif')}
            aria-label={t('common.back')}
            className="w-[44px] h-[44px] rounded-full bg-surface text-ink border border-outline-variant flex items-center justify-center"
          >
            <ArrowLeft className="directional-back w-5 h-5" aria-hidden="true" />
          </button>
          <LanguageSelector />
          <span className="text-label-md text-ink-muted tabular-nums">5/6</span>
        </header>

        <section className="rounded-card bg-surface p-6 shadow-card text-center flex flex-col gap-3">
          <h1 className="text-headline-sm text-ink">{t('onboarding.incomplete')}</h1>
          <p className="text-body-md text-ink-muted">
            {t('onboarding.completeProfile')}
          </p>
        </section>

        <footer className="pb-2">
          <button
            type="button"
            onClick={() => navigate('/onboarding/profil')}
            className="w-full min-h-[52px] px-6 rounded-full bg-primary text-on-primary text-label-lg"
          >
            {t('onboarding.completeProfileButton')}
          </button>
        </footer>
      </MobileShell>
    );
  }

  const plan = calculateDailyPlan({
    sex: d.sex,
    age: d.age as number,
    heightCm: d.heightCm as number,
    currentWeightKg: d.currentWeightKg as number,
    targetWeightKg: d.targetWeightKg as number,
    activityLevel: d.activityLevel,
    goal: d.goal,
  });

  const circumference = 2 * Math.PI * 66; // ~414.69

  return (
    <MobileShell className="px-5 py-6 justify-between">
      <div className="flex flex-col gap-6">
        <header className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/onboarding/objectif')}
              aria-label={t('common.back')}
              className="w-[44px] h-[44px] rounded-full bg-surface text-ink border border-outline-variant flex items-center justify-center"
            >
              <ArrowLeft className="directional-back w-5 h-5" aria-hidden="true" />
            </button>
            <LanguageSelector />
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent-soft text-on-accent">
              <BadgeCheck className="w-4 h-4" aria-hidden="true" />
              <span className="text-label-md">{t('plan.ready')}</span>
            </div>
          </div>
          <span className="text-label-md text-ink-muted tabular-nums">5/6</span>
        </header>

        <div className="flex flex-col gap-1">
          <h1 className="text-headline-lg-mobile text-ink">{t('plan.title')}</h1>
          <p className="text-body-md text-ink-muted">
            {plan.estimatedWeeks ? (
              <>
                {t('plan.reachTarget', {
                  weight: weightNumber(d.targetWeightKg as number),
                  wu: weightUnit,
                  count: formatNumber(plan.estimatedWeeks),
                  unit: plural({ zero: 'common.week.zero', one: 'common.week.one', two: 'common.week.two', few: 'common.week.few', many: 'common.week.many', other: 'common.week.other' }, plan.estimatedWeeks),
                })}
              </>
            ) : (
              <>
                {t('plan.maintain', { weight: weightNumber(d.targetWeightKg as number), wu: weightUnit })}
              </>
            )}
          </p>
        </div>

        <section className="rounded-card bg-surface p-6 shadow-card flex flex-col items-center gap-4">
          <div className="relative w-[176px] h-[176px] flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
              <circle cx="80" cy="80" r="66" fill="none" stroke="var(--cr-surface-med)" strokeWidth="14" />
              <circle
                cx="80"
                cy="80"
                r="66"
                fill="none"
                stroke="var(--cr-primary)"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * 0.18}
              />
              <circle
                cx="80"
                cy="80"
                r="66"
                fill="none"
                stroke="#2FBF71"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * 0.72}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-display-lg-mobile text-ink tabular-nums">{formatNumber(plan.dailyKcal)}</span>
              <span className="text-label-md text-ink-muted">{t('common.kcalDay')}</span>
            </div>
          </div>
          <p className="text-label-md text-ink-muted text-center">
            {plan.clampedBySafetyFloor
              ? t('plan.safety')
              : t('plan.recommended')}
          </p>
        </section>

        <section className="grid grid-cols-3 gap-2 items-stretch">
          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col items-center text-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-macro-carbs" aria-hidden="true" />
            <span className="text-headline-md text-ink tabular-nums">{plan.carbsG} g</span>
            <span className="text-label-md text-ink-muted">{t('common.carbs')}</span>
            <span className="text-label-sm text-ink-muted tabular-nums">{plan.carbsPct} %</span>
          </article>

          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col items-center text-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-macro-protein" aria-hidden="true" />
            <span className="text-headline-md text-ink tabular-nums">{plan.proteinG} g</span>
            <span className="text-label-md text-ink-muted">{t('common.protein')}</span>
            <span className="text-label-sm text-ink-muted tabular-nums">{plan.proteinPct} %</span>
          </article>

          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col items-center text-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-macro-fat" aria-hidden="true" />
            <span className="text-headline-md text-ink tabular-nums">{plan.fatG} g</span>
            <span className="text-label-md text-ink-muted">{t('common.fat')}</span>
            <span className="text-label-sm text-ink-muted tabular-nums">{plan.fatPct} %</span>
          </article>
        </section>
      </div>

      <footer className="pt-6 pb-2">
        {error && <p role="alert" className="text-label-md text-error">{error}</p>}
        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            if (saving) return;
            if (!state.isAuthenticated) {
              navigate('/connexion');
              return;
            }
            setSaving(true);
            setError(null);
            try {
              await saveOnboardingProfile();
              navigate('/accueil', { replace: true });
            } catch (err) {
              setError(getLocalizedClientError(err, t, 'plan.saveError'));
            } finally {
              setSaving(false);
            }
          }}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-6 rounded-full bg-primary text-on-primary hover:opacity-90 active:scale-[0.98] transition-transform duration-120 text-label-lg"
        >
          {saving ? t('common.saving') : t('plan.start')}
        </button>
      </footer>
    </MobileShell>
  );
}
