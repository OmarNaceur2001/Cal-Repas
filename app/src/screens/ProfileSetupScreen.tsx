import { UnitToggle } from '../components/UnitToggle';
import { cmToFeetInches, feetInchesToCm, fromDisplayWeight, toDisplayWeight, type UnitSystem } from '../lib/units';
import { useUnits } from '../lib/useUnits';
import { ArrowLeft, CheckCircle2, Mars, Venus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { calculateBmi } from '../lib/nutrition';
import type { ActivityLevel, Sex } from '../types/calrepas';
import { useI18n } from '../i18n/useI18n';
import { LanguageSelector } from '../i18n/LanguageSelector';

const ACTIVITY_ORDER: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'very_active'];

export function ProfileSetupScreen() {
  const navigate = useNavigate();
  const { t, formatNumber } = useI18n();
  const { state, updateOnboarding } = useAppState();
  const draft = state.onboardingDraft;

  const [firstName, setFirstName] = useState(draft.firstName);
  const [sex, setSex] = useState<Sex>(draft.sex);
  const [age, setAge] = useState<string>(draft.age === '' ? '' : String(draft.age));
  const [heightCm, setHeightCm] = useState<string>(draft.heightCm === '' ? '' : String(draft.heightCm));
  const { system, weightUnit, weightNumber, toWeight, fromWeight, minWeight, maxWeight } = useUnits();
  const initialHeight = draft.heightCm === '' ? null : cmToFeetInches(draft.heightCm);
  const [feet, setFeet] = useState(initialHeight ? String(initialHeight.feet) : '');
  const [inches, setInches] = useState(initialHeight ? String(initialHeight.inches) : '');
  // Weight inputs hold the value in the unit shown on screen.
  const [currentWeight, setCurrentWeight] = useState<string>(
    draft.currentWeightKg === '' ? '' : String(toWeight(draft.currentWeightKg)),
  );
  const [targetWeight, setTargetWeight] = useState<string>(
    draft.targetWeightKg === '' ? '' : String(toWeight(draft.targetWeightKg)),
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(draft.activityLevel);
  const [error, setError] = useState<string | null>(null);

  const convertInputs = (next: UnitSystem) => {
    const convert = (value: string) =>
      value === '' ? '' : String(toDisplayWeight(fromDisplayWeight(Number(value), system), next));
    setCurrentWeight(convert(currentWeight));
    setTargetWeight(convert(targetWeight));
    if (next === 'imperial' && heightCm !== '') {
      const height = cmToFeetInches(Number(heightCm));
      setFeet(String(height.feet));
      setInches(String(height.inches));
    }
    if (next === 'metric' && feet !== '') setHeightCm(String(feetInchesToCm(Number(feet), Number(inches))));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const ageNum = Number(age);
    const heightNum = system === 'imperial' ? feetInchesToCm(Number(feet), Number(inches)) : Number(heightCm);
    const currNum = fromWeight(Number(currentWeight));
    const targetNum = fromWeight(Number(targetWeight));

    if (!Number.isInteger(ageNum) || ageNum < 18 || ageNum > 120) {
      setError(t('profileSetup.ageError'));
      return;
    }
    if (!Number.isFinite(heightNum) || heightNum < 100 || heightNum > 250) {
      setError(t('profileSetup.heightError', system === 'imperial' ? { min: "3'4\"", max: "8'2\"" } : { min: '100 cm', max: '250 cm' }));
      return;
    }
    if (!Number.isFinite(currNum) || currNum < 30 || currNum > 300) {
      setError(t('profileSetup.currentWeightError', { min: minWeight, max: maxWeight, wu: weightUnit }));
      return;
    }
    if (!Number.isFinite(targetNum) || targetNum < 30 || targetNum > 300) {
      setError(t('profileSetup.targetWeightError', { min: minWeight, max: maxWeight, wu: weightUnit }));
      return;
    }
    const targetBmi = calculateBmi(targetNum, heightNum);
    if (targetBmi < 18.5) {
      const minHealthyKg = Math.ceil(18.5 * Math.pow(heightNum / 100, 2) * 10) / 10;
      setError(t('profileSetup.bmiError', {
        bmi: formatNumber(targetBmi, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
        weight: weightNumber(minHealthyKg),
        wu: weightUnit,
      }));
      return;
    }

    setError(null);
    updateOnboarding({
      firstName: firstName.trim(),
      sex,
      age: ageNum,
      heightCm: heightNum,
      currentWeightKg: currNum,
      targetWeightKg: targetNum,
      activityLevel,
    });
    navigate('/onboarding/objectif');
  };

  return (
    <MobileShell className="px-5 py-6">
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between gap-6">
        <div className="flex flex-col gap-5">
          <header className="flex items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => navigate('/bienvenue')}
              aria-label={t('common.back')}
              className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-full bg-surface text-ink border border-outline-variant shrink-0"
            >
              <ArrowLeft className="directional-back w-5 h-5" aria-hidden="true" />
            </button>
            <LanguageSelector />
            <div
              className="flex-1 h-2 rounded-full bg-surface-med overflow-hidden"
              role="progressbar"
              aria-valuenow={50}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t('profileSetup.title')}
            >
              <div className="h-full w-1/2 rounded-full bg-primary" />
            </div>
            <span className="text-label-md text-ink-muted tabular-nums">3/6</span>
          </header>

          <div className="flex flex-col gap-1">
            <h1 className="text-headline-lg-mobile text-ink">{t('profileSetup.title')}</h1>
            <p className="text-body-md text-ink-muted">
              {t('profileSetup.description')}
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-label-md text-ink">{t('profileSetup.firstName')}</span>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder={t('profileSetup.firstNamePlaceholder')}
                className="w-full min-h-[48px] px-4 rounded-lg bg-surface border border-outline-variant text-body-md text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-label-md text-ink">{t('profileSetup.sex')}</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSex('female')}
                  className={`min-h-[48px] rounded-lg text-label-lg flex items-center justify-center gap-1.5 transition-colors duration-120 ${
                    sex === 'female'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface text-ink border border-outline-variant'
                  }`}
                >
                  <Venus className="w-[18px] h-[18px]" aria-hidden="true" />
                  <span>{t('profileSetup.female')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSex('male')}
                  className={`min-h-[48px] rounded-lg text-label-lg flex items-center justify-center gap-1.5 transition-colors duration-120 ${
                    sex === 'male'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface text-ink border border-outline-variant'
                  }`}
                >
                  <Mars className="w-[18px] h-[18px]" aria-hidden="true" />
                  <span>{t('profileSetup.male')}</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end"><UnitToggle onChange={convertInputs} /></div>

            <div className="grid grid-cols-2 gap-2">
              <label className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1 border border-transparent focus-within:border-outline-variant">
                <span className="text-label-md text-ink-muted">{t('profileSetup.age')}</span>
                <div className="flex items-baseline gap-1">
                  <input
                    type="number"
                    min={18}
                    max={120}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="28"
                    className="w-16 p-0 border-0 bg-transparent text-headline-md text-ink tabular-nums focus:outline-none"
                  />
                  <span className="text-label-md text-ink-muted">{t('profileSetup.years')}</span>
                </div>
              </label>

              <label className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1 border border-transparent focus-within:border-outline-variant">
                <span className="text-label-md text-ink-muted">{t('profileSetup.height')}</span>
                {system === 'imperial' ? (
                  <div dir="ltr" className="flex items-baseline gap-1">
                    <input type="number" min={3} max={8} required aria-label="ft" value={feet} onChange={(e) => setFeet(e.target.value)} placeholder="5" className="w-8 p-0 border-0 bg-transparent text-headline-md text-ink tabular-nums focus:outline-none" />
                    <span className="text-label-md text-ink-muted">ft</span>
                    <input type="number" min={0} max={11} required aria-label="in" value={inches} onChange={(e) => setInches(e.target.value)} placeholder="7" className="w-10 p-0 border-0 bg-transparent text-headline-md text-ink tabular-nums focus:outline-none" />
                    <span className="text-label-md text-ink-muted">in</span>
                  </div>
                ) : (
                <div className="flex items-baseline gap-1">
                  <input
                    type="number"
                    min={100}
                    max={250}
                    step="0.1"
                    required
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    placeholder="170"
                    className="w-16 p-0 border-0 bg-transparent text-headline-md text-ink tabular-nums focus:outline-none"
                  />
                  <span className="text-label-md text-ink-muted">cm</span>
                </div>
                )}
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1 border border-transparent focus-within:border-outline-variant">
                <span className="text-label-md text-ink-muted">{t('profileSetup.currentWeight')}</span>
                <div className="flex items-baseline gap-1">
                  <input
                    type="number"
                    step="0.1"
                    min={minWeight}
                    max={maxWeight}
                    required
                    value={currentWeight}
                    onChange={(e) => setCurrentWeight(e.target.value)}
                    placeholder={String(toWeight(65))}
                    className="w-16 p-0 border-0 bg-transparent text-headline-md text-ink tabular-nums focus:outline-none"
                  />
                  <span className="text-label-md text-ink-muted">{weightUnit}</span>
                </div>
              </label>

              <label className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1 border border-transparent focus-within:border-outline-variant">
                <span className="text-label-md text-ink-muted">{t('profileSetup.targetWeight')}</span>
                <div className="flex items-baseline gap-1">
                  <input
                    type="number"
                    step="0.1"
                    min={minWeight}
                    max={maxWeight}
                    required
                    value={targetWeight}
                    onChange={(e) => setTargetWeight(e.target.value)}
                    placeholder={String(toWeight(60))}
                    className="w-16 p-0 border-0 bg-transparent text-headline-md text-accent tabular-nums focus:outline-none"
                  />
                  <span className="text-label-md text-ink-muted">{weightUnit}</span>
                </div>
              </label>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-label-md text-ink">{t('profileSetup.activity')}</span>
              <div className="flex flex-col gap-2">
                {ACTIVITY_ORDER.map((lvl) => {
                  const selected = activityLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setActivityLevel(lvl)}
                      className={`min-h-[56px] px-4 py-2 rounded-lg bg-surface flex items-center justify-between text-left transition-colors duration-120 ${
                        selected ? 'border-2 border-primary' : 'border border-outline-variant'
                      }`}
                    >
                      <div>
                        <p className="text-title-md text-ink">{t(`activity.${lvl === 'very_active' ? 'veryActive' : lvl}`)}</p>
                        <p className="text-label-md text-ink-muted">{t(`activity.${lvl === 'very_active' ? 'veryActiveDesc' : `${lvl}Desc`}`)}</p>
                      </div>
                      {selected ? (
                        <CheckCircle2 className="w-[22px] h-[22px] text-primary shrink-0" aria-hidden="true" />
                      ) : (
                        <span className="w-5 h-5 rounded-full border-2 border-outline-variant shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-error-soft text-error px-4 py-3 text-label-md">
                {error}
              </p>
            )}
          </div>
        </div>

        <footer className="pb-2">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center min-h-[52px] px-6 rounded-full bg-primary text-on-primary hover:opacity-90 active:scale-[0.98] transition-transform duration-120 text-label-lg"
          >
            {t('common.continue')}
          </button>
        </footer>
      </form>
    </MobileShell>
  );
}
