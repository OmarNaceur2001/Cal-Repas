import { Droplet, GlassWater, RotateCcw } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { HeaderBar } from '../components/HeaderBar';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { toLocalDateKey } from '../lib/date';
import { useLocalToday } from '../lib/useLocalToday';
import { getLocalizedClientError } from '../lib/functionError';
import { useI18n } from '../i18n/useI18n';

const QUICK_AMOUNTS = [
  { ml: 250, label: 'hydration.glass' },
  { ml: 500, label: 'hydration.smallBottle' },
  { ml: 750, label: 'hydration.bottle' },
] as const;

export function HydrationScreen() {
  const navigate = useNavigate();
  const { t, formatNumber } = useI18n();
  const { state, saveWaterForDate } = useAppState();
  const today = useLocalToday();
  const todayKey = toLocalDateKey(today);
  const goalMl = state.profile?.waterGoalMl ?? 2000;

  const [waterState, setWaterState] = useState<{ dateKey: string; waterMl: number; history: number[] }>({
    dateKey: '', waterMl: 0, history: [],
  });
  const waterMl = waterState.dateKey === todayKey ? waterState.waterMl : state.waterLogs[todayKey] ?? 0;
  const history = waterState.dateKey === todayKey ? waterState.history : [];
  const [customMl, setCustomMl] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const addWater = (amount: number) => {
    if (amount <= 0) return;
    setWaterState((prev) => ({
      dateKey: todayKey,
      waterMl: Math.min(10000, (prev.dateKey === todayKey ? prev.waterMl : state.waterLogs[todayKey] ?? 0) + amount),
      history: [
        ...(prev.dateKey === todayKey ? prev.history : []),
        prev.dateKey === todayKey ? prev.waterMl : state.waterLogs[todayKey] ?? 0,
      ],
    }));
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prevVal = history[history.length - 1];
    setWaterState({ dateKey: todayKey, waterMl: prevVal, history: history.slice(0, -1) });
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const val = Math.round(Number(customMl));
    if (!Number.isFinite(val) || val <= 0) return;
    addWater(val);
    setCustomMl('');
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await saveWaterForDate(todayKey, waterMl);
      navigate(-1);
    } catch (error) {
      setSaveError(getLocalizedClientError(error, t, 'hydration.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const circumference = 414.69;
  const pct = Math.min(1, waterMl / Math.max(1, goalMl));
  const offset = circumference * (1 - pct);
  const totalGlasses = Math.max(1, Math.round(goalMl / 250));
  const filledGlasses = Math.min(totalGlasses, Math.floor(waterMl / 250));

  return (
    <MobileShell className="px-5 py-6 justify-between">
      <div className="flex flex-col gap-6">
        <HeaderBar
          title={t('hydration.title')}
          right={
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              aria-label={t('hydration.undo')}
              className="w-[44px] h-[44px] rounded-full bg-surface text-ink border border-outline-variant flex items-center justify-center disabled:opacity-40"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
            </button>
          }
        />

        {/* Water Ring Card */}
        <section className="rounded-card bg-surface p-6 shadow-card flex flex-col items-center gap-4">
          <div className="relative w-[176px] h-[176px] flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
              <circle cx="80" cy="80" r="66" fill="none" stroke="var(--cr-surface-med)" strokeWidth="14" />
              <circle
                cx="80"
                cy="80"
                r="66"
                fill="none"
                stroke="#3B82F6"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className="transition-[stroke-dashoffset] duration-450"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <Droplet className="w-6 h-6 text-macro-fat mb-1" aria-hidden="true" />
              <span className="text-headline-lg-mobile text-ink tabular-nums">
                {formatNumber(waterMl)} ml
              </span>
              <span className="text-label-md text-ink-muted tabular-nums">
                {t('home.waterGoal', { amount: formatNumber(goalMl) })}
              </span>
            </div>
          </div>

          <div
            className="flex items-center justify-center gap-2 flex-wrap"
            aria-label={t('hydration.progress', { filled: formatNumber(filledGlasses), total: formatNumber(totalGlasses) })}
          >
            {Array.from({ length: totalGlasses }).map((_, i) => (
              <GlassWater
                key={i}
                className={`w-6 h-6 ${i < filledGlasses ? 'text-macro-fat' : 'text-outline-variant'}`}
                aria-hidden="true"
              />
            ))}
          </div>
        </section>

        {/* Quick-add buttons */}
        <section className="flex flex-col gap-2">
          <h2 className="text-title-lg text-ink">{t('hydration.quickAdd')}</h2>
          <div className="grid grid-cols-3 gap-2">
            {QUICK_AMOUNTS.map((item) => (
              <button
                key={item.ml}
                type="button"
                onClick={() => addWater(item.ml)}
                className="min-h-[72px] rounded-card bg-surface p-3 shadow-card flex flex-col items-center justify-center gap-1 hover:bg-surface-low active:scale-95 transition-transform"
              >
                <span className="text-title-lg text-ink tabular-nums">+ {item.ml} ml</span>
                <span className="text-label-sm text-ink-muted">{t(item.label)}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Custom amount */}
        <form
          onSubmit={handleCustomSubmit}
          className="rounded-card bg-surface p-4 shadow-card flex items-center gap-2"
        >
          <input
            type="number"
            min={10}
            max={5000}
            value={customMl}
            onChange={(e) => setCustomMl(e.target.value)}
            placeholder={t('hydration.custom')}
            aria-label={t('hydration.customLabel')}
            className="flex-1 min-h-[44px] px-3 rounded-lg bg-surface-low text-body-md text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-full bg-surface-low text-ink text-label-lg hover:bg-surface-med"
          >
            {t('common.add')}
          </button>
        </form>
      </div>

      <footer className="pt-6 pb-2">
        {saveError && <p role="alert" className="mb-3 text-label-md text-error">{saveError}</p>}
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="w-full min-h-[52px] px-6 rounded-full bg-primary text-on-primary text-label-lg hover:opacity-90"
        >
          {saving ? t('common.saving') : t('hydration.save')}
        </button>
      </footer>
    </MobileShell>
  );
}
