import { Plus, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { HeaderBar } from '../components/HeaderBar';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/AppStateContext';
import { formatDecimalFr, formatShortFrenchDate, toLocalDateKey } from '../lib/date';

export function WeightScreen() {
  const { state, addWeightEntry } = useAppState();
  const [modalOpen, setModalOpen] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [dateInput, setDateInput] = useState(toLocalDateKey());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const logs = state.weightLogs;
  const currentKg = logs[logs.length - 1]?.weightKg ?? state.profile?.currentWeightKg ?? null;
  const targetKg = state.profile?.targetWeightKg ?? null;
  const firstKg = logs[0]?.weightKg ?? currentKg;

  const progressPct = useMemo(() => {
    if (currentKg === null || targetKg === null || firstKg === null) return 0;
    const totalDistance = Math.abs(firstKg - targetKg);
    if (totalDistance < 0.1) return currentKg === targetKg ? 100 : 0;
    const covered = Math.abs(firstKg - currentKg);
    return Math.min(100, Math.max(0, Math.round((covered / totalDistance) * 100)));
  }, [currentKg, targetKg, firstKg]);

  const monthDelta =
    logs.length >= 2 && currentKg !== null && firstKg !== null ? currentKg - firstKg : null;

  const chartData = useMemo(
    () =>
      logs.slice(-30).map((entry) => ({
        dateLabel: formatShortFrenchDate(entry.date),
        weightKg: entry.weightKg,
      })),
    [logs],
  );

  const handleOpenModal = () => {
    setWeightInput(currentKg !== null ? String(currentKg) : '');
    setDateInput(toLocalDateKey());
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const val = Number(weightInput);
    if (!Number.isFinite(val) || val < 30 || val > 300) {
      setError('Indique un poids valide entre 30 et 300 kg.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await addWeightEntry(Math.round(val * 10) / 10, dateInput);
      setModalOpen(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Impossible d’enregistrer cette pesée.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <MobileShell className="px-5 py-6 justify-between">
      <div className="flex flex-col gap-4">
        <HeaderBar title="Suivi du poids" />

        {/* Current vs Target summary */}
        <section className="grid grid-cols-2 gap-2">
          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1">
            <span className="text-label-md text-ink-muted">Poids actuel</span>
            <span className="text-headline-lg-mobile text-ink tabular-nums">
              {currentKg !== null ? `${formatDecimalFr(currentKg)} kg` : '— kg'}
            </span>
            {monthDelta !== null && (
              <span className="text-label-sm px-2 py-0.5 rounded-full bg-accent-soft text-on-accent w-fit tabular-nums">
                {monthDelta > 0 ? `+${formatDecimalFr(monthDelta)}` : formatDecimalFr(monthDelta)} kg
              </span>
            )}
          </article>

          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1">
            <span className="text-label-md text-ink-muted">Poids cible</span>
            <span className="text-headline-lg-mobile text-ink tabular-nums">
              {targetKg !== null ? `${formatDecimalFr(targetKg)} kg` : '— kg'}
            </span>
            {currentKg !== null && targetKg !== null && (
              <span className="text-label-sm text-ink-muted tabular-nums">
                {Math.abs(currentKg - targetKg) < 0.1
                  ? 'Objectif atteint'
                  : `Encore ${formatDecimalFr(Math.abs(currentKg - targetKg))} kg`}
              </span>
            )}
          </article>
        </section>

        {/* Progress bar */}
        <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-ink">Progression vers l&apos;objectif</span>
            <span className="text-label-md text-ink tabular-nums">{progressPct} %</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-surface-med overflow-hidden">
            <div className="h-full rounded-full bg-accent transition-all duration-450" style={{ width: `${progressPct}%` }} />
          </div>
        </article>

        {/* Line Chart Card */}
        <section className="rounded-card bg-surface p-6 shadow-card flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-title-lg text-ink">Évolution (30 jours)</h2>
            {firstKg !== null && currentKg !== null && (
              <span className="text-label-md text-ink-muted tabular-nums">
                {formatDecimalFr(firstKg)} → {formatDecimalFr(currentKg)} kg
              </span>
            )}
          </div>

          {chartData.length === 0 ? (
            <div className="h-[150px] flex flex-col items-center justify-center text-center gap-1">
              <p className="text-title-md text-ink">Aucune pesée enregistrée</p>
              <p className="text-body-md text-ink-muted">
                Ajoute ton poids pour voir la courbe d&apos;évolution.
              </p>
            </div>
          ) : (
            <div className="h-[160px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="weightArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2FBF71" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#2FBF71" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v) => [`${v ?? 0} kg`, 'Poids']} />
                  {targetKg !== null && (
                    <ReferenceLine y={targetKg} stroke="#E5E7EB" strokeDasharray="4 4" />
                  )}
                  <Area
                    type="monotone"
                    dataKey="weightKg"
                    stroke="var(--cr-primary)"
                    strokeWidth={3}
                    fill="url(#weightArea)"
                    dot={{ r: 4, fill: '#2FBF71', strokeWidth: 2, stroke: '#FFFFFF' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <footer className="pt-6 pb-2">
        <button
          type="button"
          onClick={handleOpenModal}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[52px] px-6 rounded-full bg-primary text-on-primary hover:opacity-90 text-label-lg"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          Ajouter mon poids
        </button>
      </footer>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-weight-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-[390px] rounded-card bg-surface text-ink p-6 shadow-xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="add-weight-title" className="text-headline-sm text-ink">
                Nouvelle pesée
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fermer"
                className="w-[44px] h-[44px] rounded-full bg-surface-low flex items-center justify-center text-ink"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-label-md text-ink">Poids (kg)</span>
              <input
                type="number"
                step="0.1"
                min={30}
                max={300}
                required
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder="65.0"
                className="w-full min-h-[48px] px-4 rounded-lg bg-surface-low border border-outline-variant text-headline-sm text-ink tabular-nums focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-label-md text-ink">Date</span>
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-lg bg-surface-low border border-outline-variant text-body-md text-ink focus:outline-none"
              />
            </label>

            {error && <p className="text-label-md text-error">{error}</p>}

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[50px] rounded-full bg-primary text-on-primary text-label-lg"
            >
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </form>
        </div>
      )}
    </MobileShell>
  );
}
