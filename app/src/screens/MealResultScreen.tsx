import {
  ArrowLeft,
  Flame,
  Heart,
  Minus,
  MoreHorizontal,
  Plus,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { computeItemNutrition, computeMealTotals } from '../lib/nutrition';
import { getLocalizedClientError } from '../lib/functionError';
import type { MealItem, MealType } from '../types/calrepas';
import { useI18n } from '../i18n/useI18n';

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export function MealResultScreen() {
  const navigate = useNavigate();
  const { draftScanMeal, setDraftScanMeal, saveDraftMealToJournal } = useAppState();
  const { t, formatNumber } = useI18n();

  const [menuOpen, setMenuOpen] = useState(false);
  const [addIngredientOpen, setAddIngredientOpen] = useState(false);
  const [ingName, setIngName] = useState('');
  const [ingGrams, setIngGrams] = useState('100');
  const [ingKcal100, setIngKcal100] = useState('');
  const [ingCarbs100, setIngCarbs100] = useState('');
  const [ingProt100, setIngProt100] = useState('');
  const [ingFat100, setIngFat100] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const meal = draftScanMeal ?? {
    name: t('meal.defaultName'),
    mealType: 'lunch' as MealType,
    portions: 1,
    items: [],
    source: 'describe' as const,
    isFavorite: false,
  };

  const updateDraft = (patch: Partial<typeof meal>) => {
    setDraftScanMeal({ ...meal, ...patch });
  };

  const totals = computeMealTotals(meal.items);

  const handleItemCountChange = (id: string, delta: number) => {
    updateDraft({
      items: meal.items.map((item) =>
        item.id === id ? { ...item, count: Math.max(1, Math.floor(item.count ?? 1) + delta) } : item,
      ),
    });
  };

  const handleItemGramsChange = (id: string, value: string) => {
    const grams = Math.max(1, Number(value) || 1);
    updateDraft({
      items: meal.items.map((item) => (item.id === id ? { ...item, grams } : item)),
    });
  };

  const handleRemoveItem = (id: string) => {
    updateDraft({ items: meal.items.filter((item) => item.id !== id) });
  };

  const handleAddIngredient = (e: FormEvent) => {
    e.preventDefault();
    const grams = Number(ingGrams);
    const kcal = Number(ingKcal100);
    const carbs = Number(ingCarbs100);
    const protein = Number(ingProt100);
    const fat = Number(ingFat100);
    if (
      !ingName.trim() || !ingGrams.trim() || !ingKcal100.trim() || !ingCarbs100.trim() || !ingProt100.trim() || !ingFat100.trim() ||
      ![grams, kcal, carbs, protein, fat].every(Number.isFinite) ||
      grams <= 0 || grams > 100000 || kcal < 0 || carbs < 0 || protein < 0 || fat < 0
    ) {
      setSaveError(t('meal.invalidIngredient'));
      return;
    }
    const newItem: MealItem = {
      id: crypto.randomUUID(),
      name: ingName.trim(),
      grams,
      count: 1,
      per100g: {
        kcal,
        carbs,
        protein,
        fat,
      },
    };
    setSaveError(null);
    updateDraft({ items: [...meal.items, newItem] });
    setIngName('');
    setIngGrams('100');
    setIngKcal100('');
    setIngCarbs100('');
    setIngProt100('');
    setIngFat100('');
    setAddIngredientOpen(false);
  };

  const handleSave = async () => {
    if (saving || meal.items.length === 0) return;
    setSaving(true);
    setSaveError(null);
    try {
      await saveDraftMealToJournal(meal);
      setDraftScanMeal(null);
      navigate('/accueil', { replace: true });
    } catch (error) {
      setSaveError(getLocalizedClientError(error, t, 'foods.addFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <MobileShell className="relative">
      {/* Top Meal Photo / Neutral Header Banner */}
      <section className="relative h-[220px] w-full shrink-0 overflow-hidden bg-surface-med flex items-center justify-center">
        {meal.photoUrl ? (
          <img src={meal.photoUrl} alt={meal.name} className="w-full h-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-ink-muted">
            <Utensils className="w-10 h-10" aria-hidden="true" />
            <span className="text-label-md">{t('meal.estimated')}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/25 pointer-events-none" />

        <header className="absolute top-0 left-0 right-0 flex items-center justify-between px-5 pt-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label={t('common.back')}
            className="w-[44px] h-[44px] rounded-full bg-black/45 text-white flex items-center justify-center border border-white/20"
          >
            <ArrowLeft className="directional-back w-5 h-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2 relative">
            <button
              type="button"
              onClick={() => updateDraft({ isFavorite: !meal.isFavorite })}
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
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={t('meal.moreOptions')}
              className="w-[44px] h-[44px] rounded-full bg-black/45 text-white flex items-center justify-center border border-white/20"
            >
              <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-12 w-56 rounded-card bg-surface text-ink p-2 shadow-xl border border-outline-variant z-30">
                <p className="px-3 py-1.5 text-label-sm text-ink-muted">{t('common.mealType')}</p>
                {MEAL_TYPES.map((mt) => (
                  <button
                    key={mt}
                    type="button"
                    onClick={() => {
                      updateDraft({ mealType: mt });
                      setMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-label-lg ${
                      meal.mealType === mt ? 'bg-accent-soft text-on-accent' : 'hover:bg-surface-low'
                    }`}
                  >
                    {t(`common.${mt}`)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* Dynamic floating ingredient chips (up to 3) */}
        {meal.items.slice(0, 3).map((item, idx) => {
          const itemKcal = computeItemNutrition(item, meal.portions).kcal;
          const posClasses =
            idx === 0 ? 'top-16 left-4' : idx === 1 ? 'top-24 right-4' : 'bottom-9 left-5';
          const dotColor =
            idx === 0 ? 'bg-macro-protein' : idx === 1 ? 'bg-macro-fat' : 'bg-macro-carbs';
          return (
            <div
              key={item.id}
              className={`absolute ${posClasses} px-3 py-1 rounded-full bg-surface shadow-md flex items-center gap-1.5`}
            >
              <span className={`w-2 h-2 rounded-full ${dotColor}`} />
              <span className="text-label-md text-ink tabular-nums">
                <bdi dir="auto">{item.name}</bdi> · {formatNumber(itemKcal)} kcal
              </span>
            </div>
          );
        })}
      </section>

      {/* Bottom Sheet */}
      <section className="flex-1 -mt-6 relative z-10 rounded-t-card bg-bg px-5 pt-6 pb-6 flex flex-col gap-4">
        <div className="w-10 h-1 rounded-full bg-outline-variant mx-auto -mt-2" />

        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1 min-w-0 flex-1">
            <span className="inline-flex w-fit px-3 py-0.5 rounded-full bg-surface-low text-label-md text-ink">
              {t(`common.${meal.mealType}`)}
            </span>
            <input
              type="text"
              value={meal.name}
              onChange={(e) => updateDraft({ name: e.target.value })}
              aria-label={t('meal.name')}
              className="text-headline-md text-ink bg-transparent border-0 p-0 focus:outline-none truncate"
            />
          </div>


        </div>

        {/* Calories Card */}
        <article className="rounded-card bg-surface p-4 shadow-card flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-surface-low flex items-center justify-center text-primary">
              <Flame className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="text-label-md text-ink-muted">{t('meal.estimatedCalories')}</span>
              <span className="text-display-lg-mobile text-ink tabular-nums">
                {formatNumber(totals.kcal)}
              </span>
            </div>
          </div>
          <span className="text-label-sm px-3 py-1 rounded-full bg-surface-low text-ink-muted">
            {t('meal.estimate')}
          </span>
        </article>

        {/* Three Macro Cards */}
        <div className="grid grid-cols-3 gap-2">
          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-macro-carbs" />
              <span className="text-label-md text-ink-muted">{t('common.carbs')}</span>
            </div>
            <span className="text-headline-sm text-ink tabular-nums">
              {formatNumber(totals.carbs, { maximumFractionDigits: 1 })} g
            </span>
          </article>
          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-macro-protein" />
              <span className="text-label-md text-ink-muted">{t('common.protein')}</span>
            </div>
            <span className="text-headline-sm text-ink tabular-nums">
              {formatNumber(totals.protein, { maximumFractionDigits: 1 })} g
            </span>
          </article>
          <article className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-macro-fat" />
              <span className="text-label-md text-ink-muted">{t('common.fat')}</span>
            </div>
            <span className="text-headline-sm text-ink tabular-nums">
              {formatNumber(totals.fat, { maximumFractionDigits: 1 })} g
            </span>
          </article>
        </div>

        {/* Ingredients List */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-title-lg text-ink">{t('common.ingredients')}</h2>
            <button
              type="button"
              onClick={() => setAddIngredientOpen((v) => !v)}
              className="min-h-[36px] px-2 text-label-md text-ink hover:underline"
            >
              + {t('meal.addIngredient')}
            </button>
          </div>

          {addIngredientOpen && (
            <form
              onSubmit={handleAddIngredient}
              className="rounded-card bg-surface p-4 shadow-card flex flex-col gap-2 border border-outline-variant"
            >
              <input
                type="text"
                required
                value={ingName}
                onChange={(e) => setIngName(e.target.value)}
                placeholder={t('meal.ingredientName')}
                className="w-full min-h-[42px] px-3 rounded-lg bg-surface-low text-body-md text-ink focus:outline-none"
              />
              <div className="grid grid-cols-5 gap-1.5">
                <input
                  type="number"
                  min={1}
                  value={ingGrams}
                  onChange={(e) => setIngGrams(e.target.value)}
                  placeholder={t('common.gramsShort')}
                  aria-label={t('common.grams')}
                  className="min-h-[40px] px-2 rounded-lg bg-surface-low text-label-md text-ink tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={ingKcal100}
                  onChange={(e) => setIngKcal100(e.target.value)}
                  placeholder="kcal/100g"
                  aria-label={t('meal.caloriesPer100')}
                  className="min-h-[40px] px-2 rounded-lg bg-surface-low text-label-md text-ink tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={ingCarbs100}
                  onChange={(e) => setIngCarbs100(e.target.value)}
                  placeholder={`${t('common.carbs')} / 100 g`}
                  aria-label={`${t('common.carbs')} / 100 g`}
                  className="min-h-[40px] px-2 rounded-lg bg-surface-low text-label-md text-ink tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={ingProt100}
                  onChange={(e) => setIngProt100(e.target.value)}
                  placeholder={`${t('common.protein')} / 100 g`}
                  aria-label={t('meal.proteinPer100')}
                  className="min-h-[40px] px-2 rounded-lg bg-surface-low text-label-md text-ink tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={ingFat100}
                  onChange={(e) => setIngFat100(e.target.value)}
                  placeholder={`${t('common.fat')} / 100 g`}
                  aria-label={`${t('common.fat')} / 100 g`}
                  className="min-h-[40px] px-2 rounded-lg bg-surface-low text-label-md text-ink tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[42px] rounded-full bg-primary text-on-primary text-label-md"
              >
                {t('common.add')}
              </button>
            </form>
          )}

          {meal.items.length === 0 ? (
            <div className="rounded-card bg-surface p-5 shadow-card text-center flex flex-col gap-1">
              <p className="text-title-md text-ink">{t('meal.emptyIngredients')}</p>
              <p className="text-body-md text-ink-muted">
                {t('meal.emptyIngredientsBody')}
              </p>
            </div>
          ) : (
            <ul className="rounded-card bg-surface divide-y divide-outline-variant px-4 shadow-card">
              {meal.items.map((item) => {
                const count = Math.max(1, item.count ?? 1);
                const unitKcal = computeItemNutrition({ ...item, count: 1 }).kcal;
                const itemKcal = computeItemNutrition(item).kcal;
                return (
                  <li key={item.id} className="min-h-[68px] py-2 flex items-center gap-2">
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="text-title-md text-ink truncate" dir="auto">{item.name}</span>
                      <span className="text-label-sm text-ink-muted tabular-nums">
                        {formatNumber(unitKcal)} kcal × {formatNumber(count)} = {formatNumber(itemKcal)} kcal
                      </span>
                    </div>
                    <div className="flex items-center gap-1 rounded-full bg-surface-low px-1 py-1 shrink-0">
                      <button type="button" onClick={() => handleItemCountChange(item.id, -1)}
                        disabled={count <= 1} aria-label={t('meal.quantityDecrease', { name: item.name })}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-ink disabled:opacity-30">
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="min-w-4 text-center text-label-md text-ink tabular-nums">{count}</span>
                      <button type="button" onClick={() => handleItemCountChange(item.id, 1)}
                        aria-label={t('meal.quantityIncrease', { name: item.name })}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-ink">
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <label className="flex items-center gap-1 px-2 py-1 rounded-sm bg-surface-low shrink-0">
                      <input
                        type="number"
                        min={1}
                        value={item.grams}
                        onChange={(e) => handleItemGramsChange(item.id, e.target.value)}
                        aria-label={t('meal.gramsPerUnit', { name: item.name })}
                        className="w-11 p-0 border-0 bg-transparent text-right text-label-md text-ink tabular-nums focus:outline-none"
                      />
                      <span className="text-label-sm text-ink">{t('common.gramsShort')}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label={t('meal.removeIngredient', { name: item.name })}
                      className="w-[36px] h-[36px] rounded-full flex items-center justify-center text-ink-muted hover:text-error"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <p className="text-label-sm text-ink-muted text-center">
          {t('meal.medicalNotice')}
        </p>

        {saveError && <p role="alert" className="text-label-md text-error">{saveError}</p>}

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => navigate('/corriger')}
            className="inline-flex items-center justify-center gap-2 min-h-[52px] px-4 rounded-full bg-surface text-ink border border-outline-variant hover:bg-surface-low text-label-lg"
          >
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            {t('meal.editAnalysis')}
          </button>
          <button
            type="button"
            disabled={saving || meal.items.length === 0}
            onClick={handleSave}
            className="inline-flex items-center justify-center min-h-[52px] px-4 rounded-full bg-primary text-on-primary hover:opacity-90 disabled:opacity-40 text-label-lg"
          >
            {saving ? t('common.saving') : t('common.done')}
          </button>
        </div>
      </section>
    </MobileShell>
  );
}
