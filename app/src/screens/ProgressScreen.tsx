import { BarChart2, ChevronRight, Flame, Scale } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { formatDecimalFr, formatNumberFr, formatShortFrenchDate, toLocalDateKey } from '../lib/date';
import { computeMealTotals } from '../lib/nutrition';
import { useLocalToday } from '../lib/useLocalToday';

export function ProgressScreen() {
  const navigate = useNavigate();
  const { state } = useAppState();
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const today = useLocalToday();

  const targetKcal = state.profile?.dailyKcal ?? 2000;
  const daysCount = period === 'week' ? 7 : 30;

  const { chartData, avgKcal, macroPct, streakDays, hasAnyData } = useMemo(() => {
    const mealsByDate = new Map<string, { kcal: number; carbs: number; protein: number; fat: number }>();

    for (const meal of state.meals) {
      const t = computeMealTotals(meal.items, meal.portions);
      const curr = mealsByDate.get(meal.date) ?? { kcal: 0, carbs: 0, protein: 0, fat: 0 };
      mealsByDate.set(meal.date, {
        kcal: curr.kcal + t.kcal,
        carbs: curr.carbs + t.carbs,
        protein: curr.protein + t.protein,
        fat: curr.fat + t.fat,
      });
    }

    const data: { label: string; kcal: number; dateKey: string }[] = [];
    let sumKcal = 0;
    let activeDays = 0;
    let sumCarbs = 0;
    let sumProt = 0;
    let sumFat = 0;

    for (let i = daysCount - 1; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = toLocalDateKey(d);
      const dayStats = mealsByDate.get(key);
      const label =
        period === 'week'
          ? d.toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 3)
          : String(d.getDate());
      const kcal = dayStats?.kcal ?? 0;
      data.push({ label, kcal, dateKey: key });
      if (dayStats && dayStats.kcal > 0) {
        sumKcal += dayStats.kcal;
        activeDays += 1;
        sumCarbs += dayStats.carbs;
        sumProt += dayStats.protein;
        sumFat += dayStats.fat;
      }
    }

    const totalMacroCal = sumCarbs * 4 + sumProt * 4 + sumFat * 9;
    const carbsPct = totalMacroCal > 0 ? Math.round(((sumCarbs * 4) / totalMacroCal) * 100) : 0;
    const proteinPct = totalMacroCal > 0 ? Math.round(((sumProt * 4) / totalMacroCal) * 100) : 0;
    const fatPct = totalMacroCal > 0 ? Math.max(0, 100 - carbsPct - proteinPct) : 0;

    // Streak
    let streak = 0;
    const cursor = new Date(today);
    if (!mealsByDate.has(toLocalDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    while (mealsByDate.has(toLocalDateKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    return {
      chartData: data,
      avgKcal: activeDays > 0 ? Math.round(sumKcal / activeDays) : 0,
      macroPct: { carbs: carbsPct, protein: proteinPct, fat: fatPct },
      streakDays: streak,
      hasAnyData: activeDays > 0,
    };
  }, [state.meals, daysCount, period, today]);

  const delta = avgKcal > 0 ? avgKcal - targetKcal : 0;
  const latestWeight = state.weightLogs[state.weightLogs.length - 1]?.weightKg ?? state.profile?.currentWeightKg;

  return (
    <MobileShell showBottomNav>
      <main className="flex-1 px-5 pt-6 pb-8 flex flex-col gap-4">
        <header className="flex items-center justify-between">
          <h1 className="text-headline-lg-mobile text-ink">Progrès</h1>
          <div className="p-1 rounded-full bg-surface-low flex items-center">
            <button
              type="button"
              onClick={() => setPeriod('week')}
              className={`min-h-[36px] px-4 rounded-full text-label-md transition-colors ${
                period === 'week' ? 'bg-surface text-ink shadow-sm' : 'text-ink opacity-75'
              }`}
            >
              Semaine
            </button>
            <button
              type="button"
              onClick={() => setPeriod('month')}
              className={`min-h-[36px] px-4 rounded-full text-label-md transition-colors ${
                period === 'month' ? 'bg-surface text-ink shadow-sm' : 'text-ink opacity-75'
              }`}
            >
              Mois
            </button>
          </div>
        </header>

        {/* Streak & Average */}
        <section className="grid grid-cols-2 gap-2">
          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1">
            <div className="flex items-center gap-1">
              <Flame className="w-5 h-5 text-macro-carbs fill-macro-carbs" aria-hidden="true" />
              <span className="text-label-md text-ink-muted">Série en cours</span>
            </div>
            <span className="text-headline-md text-ink tabular-nums">
              {streakDays} {streakDays > 1 ? 'jours' : 'jour'}
            </span>
          </article>

          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1">
            <div className="flex items-center gap-1">
              <BarChart2 className="w-5 h-5 text-accent" aria-hidden="true" />
              <span className="text-label-md text-ink-muted">Moyenne / jour</span>
            </div>
            <span className="text-headline-md text-ink tabular-nums">
              {formatNumberFr(avgKcal)} kcal
            </span>
          </article>
        </section>

        {/* Calories Chart */}
        <section className="rounded-card bg-surface p-6 shadow-card flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-title-lg text-ink">Calories quotidiennes</h2>
              <p className="text-label-md text-ink-muted">
                Objectif : {formatNumberFr(targetKcal)} kcal
              </p>
            </div>
            {hasAnyData && (
              <span className="text-label-md px-2.5 py-0.5 rounded-full bg-accent-soft text-on-accent tabular-nums">
                {delta > 0 ? `+${delta}` : delta} kcal
              </span>
            )}
          </div>

          {!hasAnyData ? (
            <div className="h-[160px] flex flex-col items-center justify-center text-center gap-1">
              <p className="text-title-md text-ink">Pas encore de données</p>
              <p className="text-body-md text-ink-muted">
                Enregistre tes repas pour suivre tes calories sur la période.
              </p>
            </div>
          ) : (
            <div className="h-[170px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 4, left: 4, bottom: 0 }}>
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#9CA3AF' }} />
                  <Tooltip
                    formatter={(val) => [`${val ?? 0} kcal`, 'Calories']}
                    labelFormatter={(_, payload) => {
                      const key = payload?.[0]?.payload?.dateKey as string | undefined;
                      return key ? formatShortFrenchDate(key) : '';
                    }}
                  />
                  <ReferenceLine y={targetKcal} stroke="#2FBF71" strokeDasharray="4 4" strokeWidth={2} />
                  <Bar dataKey="kcal" radius={[6, 6, 0, 0]} maxBarSize={24}>
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.dateKey}
                        fill={entry.kcal > targetKcal * 1.1 ? '#F59E0B' : entry.kcal > 0 ? '#2FBF71' : '#E5E7EB'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Macro Distribution */}
        <section className="rounded-card bg-surface p-6 shadow-card flex flex-col gap-4">
          <h2 className="text-title-lg text-ink">Répartition des macros</h2>
          <div className="w-full h-3 rounded-full overflow-hidden flex gap-0.5 bg-surface-med">
            {hasAnyData && (
              <>
                <div className="h-full bg-macro-carbs" style={{ width: `${macroPct.carbs}%` }} />
                <div className="h-full bg-macro-protein" style={{ width: `${macroPct.protein}%` }} />
                <div className="h-full bg-macro-fat" style={{ width: `${macroPct.fat}%` }} />
              </>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-macro-carbs shrink-0" />
              <span className="text-label-md text-ink tabular-nums">{macroPct.carbs} % Gluc.</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-macro-protein shrink-0" />
              <span className="text-label-md text-ink tabular-nums">{macroPct.protein} % Prot.</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-macro-fat shrink-0" />
              <span className="text-label-md text-ink tabular-nums">{macroPct.fat} % Lip.</span>
            </div>
          </div>
        </section>

        {/* Link to Weight Tracking (18) */}
        <button
          type="button"
          onClick={() => navigate('/poids')}
          className="w-full rounded-card bg-surface p-4 shadow-card flex items-center justify-between gap-4 text-left hover:bg-surface-low transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-lg bg-accent-soft text-on-accent flex items-center justify-center shrink-0">
              <Scale className="w-[22px] h-[22px]" aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="text-title-md text-ink">Suivi du poids</span>
              <span className="text-label-md text-ink-muted tabular-nums">
                {latestWeight ? `Poids actuel : ${formatDecimalFr(latestWeight)} kg` : 'Ajouter ta première pesée'}
              </span>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-ink-muted shrink-0" aria-hidden="true" />
        </button>
      </main>
    </MobileShell>
  );
}
