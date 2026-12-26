import { ArrowLeft, Check, Edit3, Heart, Minus, Plus, Trash2, Utensils } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ConfirmModal } from '../components/ConfirmModal';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { formatShortDate, toLocalDateKey } from '../lib/date';
import { computeItemNutrition, computeMealTotals } from '../lib/nutrition';
import { getLocalizedClientError } from '../lib/functionError';
import { useI18n } from '../i18n/useI18n';

export function MealDetailScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { state, updateMeal, deleteMeal, toggleMealFavorite } = useAppState();
  const { t, locale, formatNumber, formatTime } = useI18n();

  const meal = state.meals.find((m) => m.id === id);
  const [editing, setEditing] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!meal) {
    return (
      <MobileShell className="px-5 py-6 justify-between">
        <header className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => navigate('/accueil')}
            aria-label={t('common.back')}
            className="w-[44px] h-[44px] rounded-full bg-surface text-ink border border-outline-variant flex items-center justify-center"
          >
            <ArrowLeft className="directional-back w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="text-title-lg text-ink">{t('meal.detail')}</h1>
          <div className="w-[44px]" />
        </header>

        <section className="rounded-card bg-surface p-6 shadow-card text-center flex flex-col items-center gap-2">
          <Utensils className="w-8 h-8 text-ink-muted" aria-hidden="true" />
          <h2 className="text-headline-sm text-ink">{t('meal.notFound')}</h2>
          <p className="text-body-md text-ink-muted">
            {t('meal.notFoundBody')}
          </p>
        </section>

        <button
          type="button"
          onClick={() => navigate('/accueil')}
          className="w-full min-h-[52px] rounded-full bg-primary text-on-primary text-label-lg"
        >
          {t('meal.backHome')}
        </button>
      </MobileShell>
    );
  }

  const totals = computeMealTotals(meal.items);

  const persistMeal = async (updated: typeof meal) => {
    setActionError(null);
    try {
      await updateMeal(updated);
    } catch (error) {
      setActionError(getLocalizedClientError(error, t, 'meal.updateFailed'));
    }
  };

  const handleCountChange = (itemId: string, delta: number) => {
    void persistMeal({
      ...meal,
      items: meal.items.map((item) =>
        item.id === itemId ? { ...item, count: Math.max(1, Math.floor(item.count ?? 1) + delta) } : item,
      ),
    });
  };

  const handleGramsChange = (itemId: string, val: string) => {
    const grams = Math.max(1, Number(val) || 1);
    void persistMeal({
      ...meal,
      items: meal.items.map((it) => (it.id === itemId ? { ...it, grams } : it)),
    });
  };

  const handleConfirmDelete = async () => {
    if (saving) return;
    setSaving(true);
    setActionError(null);
    try {
      await deleteMeal(meal.id);
      setConfirmDeleteOpen(false);
      navigate('/accueil', { replace: true });
    } catch (error) {
      setActionError(getLocalizedClientError(error, t, 'meal.deleteFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <MobileShell className="pb-8">
      {actionError && <p role="alert" className="mx-5 mt-3 text-label-md text-error">{actionError}</p>}
      <section className="relative h-[240px w-full overflow-hidden shrink-0 bg-surface-med flex items-center justify-center">
        {meal.photoUrl ? (
          <img src={meal.photoUrl} alt={meal.name} className="w-full h-full object-cover" />
        ) : (
          <Utensils className="w-12 h-12 text-ink-muted" aria-hidden="true" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/25 pointer-events-none" />

        <header className="absolute top-0 left-0 right-0 flex items-center justify-between px-5 pt-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label={t('common.back')}
            className="w-[44px] h-[44px] rounded-full bg-black/45 text-white flex items-center justify-center border border-white/20"
          >
            <ArrowLeft className="directional-back w-5 h-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void toggleMealFavorite(meal.id).catch((error) => setActionError(getLocalizedClientError(error, t, 'meal.favoriteFailed')))}
              aria-label={meal.isFavorite ? t('meal.removeFavorite') : t('meal.addFavorite')}
              className="w-[44px] h-[44px] rounded-full bg-black/45 text-white flex items-center justify-center border border-white/20"
            >
              <Heart
                className={`w-5 h-5 ${meal.isFavorite ? 'fill-macro-protein text-macro-protein' : ''}`}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              aria-label={editing ? t('meal.finishEdit') : t('meal.edit')}
              className="w-[44px] h-[44px] rounded-full bg-black/45 text-white flex items-center justify-center border border-white/20"
            >
              {editing ? <Check className="w-5 h-5 text-accent" aria-hidden="true" /> : <Edit3 className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
        </header>
      </section>

      <div className="flex-1 -mt-6 relative z-10 rounded-t-card bg-bg px-5 pt-6 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-label-md text-ink-muted">
              {t(`common.${meal.mealType}`)} · <bdi dir="auto">{meal.date === toLocalDateKey() ? t('meal.todayAt', { time: formatTime(meal.time) }) : `${formatShortDate(meal.date, locale)} ${t('meal.at')} ${formatTime(meal.time)}`}</bdi>
            </span>
            <h1 className="text-headline-md text-ink">{meal.name}</h1>
          </div>

        </div>

        <article className="rounded-card bg-surface p-4 shadow-card flex items-center justify-between">
          <span className="text-title-lg text-ink">{t('common.energy')}</span>
          <span className="text-headline-lg-mobile text-ink tabular-nums">
            {formatNumber(totals.kcal)} kcal
          </span>
        </article>

        <div className="grid grid-cols-3 gap-2">
          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-macro-carbs" />
              <span className="text-label-md text-ink-muted">{t('common.carbs')}</span>
            </div>
            <span className="text-headline-sm text-ink tabular-nums">{formatNumber(totals.carbs, { maximumFractionDigits: 1 })} g</span>
          </article>
          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-macro-protein" />
              <span className="text-label-md text-ink-muted">{t('common.protein')}</span>
            </div>
            <span className="text-headline-sm text-ink tabular-nums">{formatNumber(totals.protein, { maximumFractionDigits: 1 })} g</span>
          </article>
          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-macro-fat" />
              <span className="text-label-md text-ink-muted">{t('common.fat')}</span>
            </div>
            <span className="text-headline-sm text-ink tabular-nums">{formatNumber(totals.fat, { maximumFractionDigits: 1 })} g</span>
          </article>
        </div>

        <section className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <h2 className="text-title-lg text-ink">{t('common.ingredients')}</h2>
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="min-h-[36px] px-2 text-ink text-label-md"
            >
              {editing ? t('common.done') : t('foods.edit')}
            </button>
          </div>
          <ul className="rounded-card bg-surface divide-y divide-outline-variant px-4 shadow-card">
            {meal.items.map((item) => {
              const count = Math.max(1, item.count ?? 1);
              const unitKcal = computeItemNutrition({ ...item, count: 1 }).kcal;
              const itemKcal = computeItemNutrition(item).kcal;
              return (
                <li key={item.id} className="min-h-[60px] py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-title-md text-ink">{item.name}</p>
                    <p className="text-label-sm text-ink-muted tabular-nums">
                      {formatNumber(unitKcal)} kcal × {formatNumber(count)} = {formatNumber(itemKcal)} kcal · {formatNumber(item.grams)} {t('common.gramsShort')}/{t('common.portion').toLocaleLowerCase(locale)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {editing && (
                      <>
                        <div className="flex items-center gap-0.5 rounded-full bg-surface-low px-1 py-1">
                          <button type="button" onClick={() => handleCountChange(item.id, -1)}
                            disabled={count <= 1} aria-label={t('meal.quantityDecrease', { name: item.name })}
                            className="w-7 h-7 flex items-center justify-center text-ink disabled:opacity-30">
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="min-w-4 text-center text-label-md text-ink tabular-nums">{count}</span>
                          <button type="button" onClick={() => handleCountChange(item.id, 1)}
                            aria-label={t('meal.quantityIncrease', { name: item.name })}
                            className="w-7 h-7 flex items-center justify-center text-ink">
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <label className="flex items-center gap-1 px-2 py-1 rounded-sm bg-surface-low">
                          <input type="number" min={1} value={item.grams}
                            onChange={(e) => handleGramsChange(item.id, e.target.value)}
                            aria-label={t('meal.gramsPerUnit', { name: item.name })}
                            className="w-10 p-0 border-0 bg-transparent text-right text-label-md text-ink tabular-nums focus:outline-none" />
                          <span className="text-label-sm text-ink">{t('common.gramsShort')}</span>
                        </label>
                      </>
                    )}
                    <span className="text-label-md text-ink tabular-nums">{itemKcal} kcal</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="flex flex-col gap-2 pt-2">
          <button
            type="button"
            onClick={() => void toggleMealFavorite(meal.id).catch((error) => setActionError(getLocalizedClientError(error, t, 'meal.favoriteFailed')))}
            className="w-full min-h-[48px] px-6 rounded-full bg-surface border border-outline-variant text-ink flex items-center justify-center gap-2 text-label-lg"
          >
            <Heart
              className={`w-5 h-5 ${meal.isFavorite ? 'fill-macro-protein text-macro-protein' : ''}`}
              aria-hidden="true"
            />
            {meal.isFavorite ? t('meal.removeFavorite') : t('meal.addFavorite')}
          </button>

          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="w-full min-h-[48px] px-6 rounded-full bg-surface border border-error text-error flex items-center justify-center gap-2 text-label-lg"
          >
            <Trash2 className="w-5 h-5" aria-hidden="true" />
            {t('meal.delete')}
          </button>
        </div>
      </div>

      <ConfirmModal
        open={confirmDeleteOpen}
        danger
        title={t('meal.deleteTitle')}
        description={t('meal.deleteDescription')}
        confirmLabel={t('meal.deleteForever')}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </MobileShell>
  );
}
