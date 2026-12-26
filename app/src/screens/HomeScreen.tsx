import { ChevronRight, Droplets, Flame, Utensils } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { CalRepasLogo } from '../components/CalRepasLogo';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { getCurrentWeekDays, toLocalDateKey } from '../lib/date';
import { computeMealTotals } from '../lib/nutrition';
import { useLocalToday } from '../lib/useLocalToday';
import { useI18n } from '../i18n/useI18n';

export function HomeScreen() {
  const navigate = useNavigate();
  const { state } = useAppState();
  const { t, language, formatNumber, formatTime, plural } = useI18n();
  const today = useLocalToday();
  const todayKey = toLocalDateKey(today);
  const weekDays = useMemo(() => getCurrentWeekDays(today, language === 'fr' ? 'fr-FR' : language), [today, language]);
  const [selectedDateState, setSelectedDate] = useState<string | null>(null);
  const selectedDate = selectedDateState && weekDays.some((day) => day.dateKey === selectedDateState)
    ? selectedDateState
    : todayKey;

  const profile = state.profile;
  const targetKcal = profile?.dailyKcal ?? 2000;
  const targetCarbs = profile?.carbsG ?? 200;
  const targetProtein = profile?.proteinG ?? 150;
  const targetFat = profile?.fatG ?? 67;
  const waterGoal = profile?.waterGoalMl ?? 2000;

  const dayMeals = useMemo(
    () => state.meals.filter((m) => m.date === selectedDate),
    [state.meals, selectedDate],
  );

  const dayTotals = useMemo(
    () =>
      dayMeals.reduce(
        (acc, meal) => {
          const t = computeMealTotals(meal.items, meal.portions);
          return {
            kcal: acc.kcal + t.kcal,
            carbs: Math.round((acc.carbs + t.carbs) * 10) / 10,
            protein: Math.round((acc.protein + t.protein) * 10) / 10,
            fat: Math.round((acc.fat + t.fat) * 10) / 10,
          };
        },
        { kcal: 0, carbs: 0, protein: 0, fat: 0 },
      ),
    [dayMeals],
  );

  // Compute current logging streak from distinct meal dates
  const streakDays = useMemo(() => {
    const dates = new Set(state.meals.map((m) => m.date));
    if (dates.size === 0) return 0;
    let streak = 0;
    const cursor = new Date(today);
    if (!dates.has(todayKey)) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (dates.has(toLocalDateKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }, [state.meals, today, todayKey]);

  const remainingKcal = Math.max(0, targetKcal - dayTotals.kcal);
  const progressRatio = Math.min(1, dayTotals.kcal / Math.max(1, targetKcal));
  const ringCircumference = 251.3;
  const ringOffset = ringCircumference * (1 - progressRatio);
  const waterTodayMl = state.waterLogs[selectedDate] ?? 0;

  return (
    <MobileShell showBottomNav>
      <main className="flex-1 px-5 pt-6 pb-8 flex flex-col gap-4">
        {/* Top Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center shadow-sm">
              <CalRepasLogo size={24} />
            </div>
            <span className="text-headline-sm text-ink">CalRepas</span>
          </div>

          <button
            type="button"
            onClick={() => navigate('/progres')}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface shadow-card"
            aria-label={plural({ zero: 'home.streak.zero', one: 'home.streak.one', two: 'home.streak.two', few: 'home.streak.few', many: 'home.streak.many', other: 'home.streak.other' }, streakDays)}
          >
            <Flame className="w-[18px] h-[18px] text-macro-carbs fill-macro-carbs" aria-hidden="true" />
            <span className="text-label-lg text-ink tabular-nums">{plural({ zero: 'common.day.zero', one: 'common.day.one', two: 'common.day.two', few: 'common.day.few', many: 'common.day.many', other: 'common.day.other' }, streakDays)}</span>
          </button>
        </header>

        {/* Week Day Selector */}
        <nav aria-label={t('home.weekdays')} className="grid grid-cols-7 gap-1 pt-1">
          {weekDays.map((day) => {
            const active = day.dateKey === selectedDate;
            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => setSelectedDate(day.dateKey)}
                className={`min-h-[56px] rounded-lg flex flex-col items-center justify-center gap-1 transition-all duration-120 ${
                  active
                    ? 'bg-surface text-ink shadow-card border-2 border-primary'
                    : 'text-ink-muted hover:bg-surface-low'
                }`}
              >
                <span className="text-label-sm">{day.label}</span>
                <span className="text-label-lg tabular-nums">{day.dayNumber}</span>
              </button>
            );
          })}
        </nav>

        {/* Calorie Ring Card */}
        <section className="rounded-card bg-surface p-6 shadow-card flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-display-lg-mobile text-ink tabular-nums">
              {formatNumber(remainingKcal)}
            </span>
            <span className="text-body-md text-ink-muted">{t('home.remaining')}</span>
            <div className="flex items-center gap-2 pt-1">
              <span className="text-label-md text-ink tabular-nums">
                {formatNumber(dayTotals.kcal)} {t('home.consumed')}
              </span>
              <span className="text-outline-variant">·</span>
              <span className="text-label-md text-ink-muted tabular-nums">
                {formatNumber(targetKcal)} {t('home.targetShort')}
              </span>
            </div>
          </div>

          <div className="relative w-[104px] h-[104px] shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="40" fill="none" stroke="var(--cr-surface-med)" strokeWidth="10" />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#2FBF71"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-[stroke-dashoffset] duration-450"
              />
            </svg>
            <Flame className="w-6 h-6 text-ink" aria-hidden="true" />
          </div>
        </section>

        {/* Three Macro Progress Bars */}
        <section className="grid grid-cols-3 gap-2">
          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1">
            <span className="text-headline-sm text-ink tabular-nums">{Math.round(dayTotals.carbs)} g</span>
            <span className="text-label-md text-ink-muted">{t('common.carbs')}</span>
            <div className="w-full h-1.5 rounded-full bg-surface-med overflow-hidden mt-1">
              <div
                className="h-full rounded-full bg-macro-carbs transition-all duration-450"
                style={{ width: `${Math.min(100, (dayTotals.carbs / Math.max(1, targetCarbs)) * 100)}%` }}
              />
            </div>
            <span className="text-label-sm text-ink-muted tabular-nums">/ {targetCarbs} g</span>
          </article>

          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1">
            <span className="text-headline-sm text-ink tabular-nums">{Math.round(dayTotals.protein)} g</span>
            <span className="text-label-md text-ink-muted">{t('common.protein')}</span>
            <div className="w-full h-1.5 rounded-full bg-surface-med overflow-hidden mt-1">
              <div
                className="h-full rounded-full bg-macro-protein transition-all duration-450"
                style={{ width: `${Math.min(100, (dayTotals.protein / Math.max(1, targetProtein)) * 100)}%` }}
              />
            </div>
            <span className="text-label-sm text-ink-muted tabular-nums">/ {targetProtein} g</span>
          </article>

          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1">
            <span className="text-headline-sm text-ink tabular-nums">{Math.round(dayTotals.fat)} g</span>
            <span className="text-label-md text-ink-muted">{t('common.fat')}</span>
            <div className="w-full h-1.5 rounded-full bg-surface-med overflow-hidden mt-1">
              <div
                className="h-full rounded-full bg-macro-fat transition-all duration-450"
                style={{ width: `${Math.min(100, (dayTotals.fat / Math.max(1, targetFat)) * 100)}%` }}
              />
            </div>
            <span className="text-label-sm text-ink-muted tabular-nums">/ {targetFat} g</span>
          </article>
        </section>

        {/* Hydration Shortcut Card (Steps card hidden per spec) */}
        <button
          type="button"
          onClick={() => navigate('/hydratation')}
          className="w-full rounded-card bg-surface p-4 shadow-card flex items-center justify-between gap-4 text-left hover:bg-surface-low transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-lg bg-macro-fat-soft text-macro-fat flex items-center justify-center shrink-0">
              <Droplets className="w-[22px] h-[22px]" aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="text-title-md text-ink tabular-nums">
                {t('hydration.title')} · {formatNumber(waterTodayMl)} ml
              </span>
              <span className="text-label-md text-ink-muted tabular-nums">
                {t('home.waterGoal', { amount: formatNumber(waterGoal) })}
              </span>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-ink-muted shrink-0" aria-hidden="true" />
        </button>

        {/* Meals of the Day */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-title-lg text-ink">{t('home.mealsToday')}</h2>
            <span className="text-label-md text-ink-muted tabular-nums">
              {plural({ zero: 'home.meal.zero', one: 'home.meal.one', two: 'home.meal.two', few: 'home.meal.few', many: 'home.meal.many', other: 'home.meal.other' }, dayMeals.length)}
            </span>
          </div>

          {dayMeals.length === 0 ? (
            <div className="rounded-card bg-surface p-6 shadow-card flex flex-col items-center text-center gap-2">
              <div className="w-12 h-12 rounded-full bg-surface-low flex items-center justify-center text-ink-muted">
                <Utensils className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-title-lg text-ink">{t('home.noMeals')}</h3>
              <p className="text-body-md text-ink-muted">
                {t('home.firstMeal')}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {dayMeals.map((meal) => {
                const mealTotals = computeMealTotals(meal.items, meal.portions);
                return (
                  <button
                    key={meal.id}
                    type="button"
                    onClick={() => navigate(`/repas/${meal.id}`)}
                    className="w-full rounded-card bg-surface p-2 pr-4 shadow-card flex items-center gap-4 text-left hover:bg-surface-low transition-colors"
                  >
                    {meal.photoUrl ? (
                      <img
                        src={meal.photoUrl}
                        alt={meal.name}
                        className="w-16 h-16 rounded-lg object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-lg bg-surface-low flex items-center justify-center text-ink-muted shrink-0">
                        <Utensils className="w-6 h-6" aria-hidden="true" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <h3 className="text-title-md text-ink truncate">{meal.name}</h3>
                        <span className="text-label-md text-ink-muted tabular-nums" dir="auto">{formatTime(meal.time)}</span>
                      </div>
                      <span className="text-label-lg text-ink tabular-nums">
                        {formatNumber(mealTotals.kcal)} kcal
                      </span>
                      <span className="text-label-sm text-ink-muted tabular-nums">
                        {t('common.carbs')} {formatNumber(mealTotals.carbs, { maximumFractionDigits: 0 })} g · {t('common.protein')} {formatNumber(mealTotals.protein, { maximumFractionDigits: 0 })} g · {t('common.fat')} {formatNumber(mealTotals.fat, { maximumFractionDigits: 0 })} g
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </MobileShell>
  );
}
