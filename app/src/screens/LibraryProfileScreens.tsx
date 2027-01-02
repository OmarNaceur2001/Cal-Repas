import { UnitToggle } from '../components/UnitToggle';
import { useUnits } from '../lib/useUnits';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowLeft, ChevronRight, CircleUserRound, Heart, Plus, Search,
  Settings, SlidersHorizontal, Utensils, Trash2, X, Moon, Sun, Monitor,
  ShieldCheck, Scale, Droplets, LogOut, Crown,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router';
import { ConfirmModal } from '../components/ConfirmModal';
import { HeaderBar } from '../components/HeaderBar';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { useTheme } from '../context/useTheme';
import { calculateBmi, computeMealTotals, minKcalForSex } from '../lib/nutrition';
import { formatShortDate } from '../lib/date';
import { getLocalizedClientError } from '../lib/functionError';
import type { FoodItem, Meal, MealItem, MealType, ThemeMode } from '../types/calrepas';
import { useI18n } from '../i18n/useI18n';
import { LanguageSelector } from '../i18n/LanguageSelector';

const mealTypes: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const fieldClass = 'w-full min-h-[48px] px-4 rounded-xl bg-surface-low border border-outline-variant text-body-md text-ink focus:outline-none focus:ring-2 focus:ring-accent';
const cardClass = 'rounded-card bg-surface p-4 shadow-card';

function PageButton({ children, onClick, danger = false }: { children: ReactNode; onClick: () => void; danger?: boolean }) {
  return <button type="button" onClick={onClick} className={`w-full min-h-[50px] px-4 rounded-full border flex items-center justify-center gap-2 text-label-lg ${danger ? 'border-error text-error bg-surface' : 'border-outline-variant text-ink bg-surface'}`}>{children}</button>;
}

export function FoodsScreen() {
  const navigate = useNavigate();
  const { t, locale, formatNumber } = useI18n();
  const { state, toggleFoodFavorite, toggleMealFavorite, logFoodToJournal, saveDraftMealToJournal } = useAppState();
  const [tab, setTab] = useState<'favorites' | 'recent' | 'mine'>('favorites');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<{ kind: 'food'; item: FoodItem } | { kind: 'meal'; item: Meal } | null>(null);
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [portions, setPortions] = useState('1');
  const [actionError, setActionError] = useState<string | null>(null);
  const [savingJournal, setSavingJournal] = useState(false);

  const filteredFoods = useMemo(() => state.foods.filter((food) => food.name.toLocaleLowerCase(locale).includes(search.toLocaleLowerCase(locale))), [state.foods, search, locale]);
  const filteredMeals = useMemo(() => state.meals.filter((meal) => meal.name.toLocaleLowerCase(locale).includes(search.toLocaleLowerCase(locale))), [state.meals, search, locale]);
  const foods = tab === 'favorites' ? filteredFoods.filter((food) => food.isFavorite) : tab === 'mine' ? filteredFoods : [];
  const meals = tab === 'favorites' ? filteredMeals.filter((meal) => meal.isFavorite) : tab === 'recent' ? [...filteredMeals].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time)).slice(0, 30) : [];

  return (
    <MobileShell showBottomNav>
      <main className="flex-1 px-5 pt-6 pb-8 flex flex-col gap-4">
        <header className="flex items-center justify-between">
          <div><h1 className="text-headline-lg-mobile text-ink">{t('foods.title')}</h1><p className="text-body-md text-ink-muted">{t('foods.description')}</p></div>
          <button type="button" onClick={() => navigate('/aliments/nouveau')} aria-label={t('foods.create')} className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center"><Plus /></button>
        </header>
        <label className="relative block">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('foods.search')} className={fieldClass + ' pl-11'} />
        </label>
        <div className="p-1 rounded-full bg-surface-low grid grid-cols-3 gap-1">
          {([{ id: 'favorites', label: 'foods.favorites' }, { id: 'recent', label: 'foods.recent' }, { id: 'mine', label: 'foods.mine' }] as const).map((item) => <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`min-h-10 rounded-full text-label-md ${tab === item.id ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'}`}>{t(item.label)}</button>)}
        </div>
        {actionError && <p role="alert" className="text-label-md text-error">{actionError}</p>}
        {foods.length === 0 && meals.length === 0 ? (
          <section className={cardClass + ' py-10 text-center flex flex-col items-center gap-2'}>
            <Utensils className="w-9 h-9 text-ink-muted" />
            <h2 className="text-title-lg text-ink">{t(tab === 'mine' ? 'foods.emptyMine' : tab === 'recent' ? 'foods.emptyRecent' : 'foods.emptyFavorites')}</h2>
            <p className="text-body-md text-ink-muted max-w-[260px]">{t(tab === 'mine' ? 'foods.emptyMineBody' : 'foods.emptyBody')}</p>
            {tab === 'mine' && <button type="button" onClick={() => navigate('/aliments/nouveau')} className="mt-2 px-5 py-3 rounded-full bg-primary text-on-primary text-label-lg">{t('foods.create')}</button>}
          </section>
        ) : (
          <div className="flex flex-col gap-2">
            {foods.map((food) => <article key={food.id} className={cardClass + ' flex items-center gap-3'}>
              <div className="w-12 h-12 rounded-xl bg-surface-low flex items-center justify-center overflow-hidden shrink-0">{food.photoUrl ? <img src={food.photoUrl} alt="" className="w-full h-full object-cover" /> : <Utensils className="w-5 h-5 text-ink-muted" />}</div>
              <button type="button" onClick={() => { setSelected({ kind: 'food', item: food }); setPortions('1'); }} className="min-w-0 flex-1 text-left"><p className="text-title-md text-ink truncate">{food.name}</p><p className="text-label-md text-ink-muted">{t(food.isRecipe ? 'foods.recipe' : 'foods.food')} · {formatNumber(food.kcal)} kcal / {t('common.portion').toLocaleLowerCase(locale)}</p></button>
              <button type="button" onClick={() => void toggleFoodFavorite(food.id).catch((error) => setActionError(getLocalizedClientError(error, t, 'foods.favoriteFailed')))} aria-label={t('foods.removeFavorite')} className="p-2 text-macro-protein"><Heart className="w-5 h-5" fill={food.isFavorite ? 'currentColor' : 'none'} /></button>
              {tab === 'mine' && <button type="button" onClick={() => navigate(`/aliments/nouveau?id=${encodeURIComponent(food.id)}`)} className="p-2 text-ink-muted" aria-label={t('foods.edit')}><SlidersHorizontal className="w-5 h-5" /></button>}
            </article>)}
            {meals.map((meal) => { const total = computeMealTotals(meal.items, meal.portions); return <article key={meal.id} className={cardClass + ' flex items-center gap-3'}>
              <div className="w-12 h-12 rounded-xl bg-surface-low flex items-center justify-center overflow-hidden shrink-0">{meal.photoUrl ? <img src={meal.photoUrl} alt="" className="w-full h-full object-cover" /> : <Utensils className="w-5 h-5 text-ink-muted" />}</div>
              <button type="button" onClick={() => navigate(`/repas/${meal.id}`)} className="min-w-0 flex-1 text-left"><p className="text-title-md text-ink truncate">{meal.name}</p><p className="text-label-md text-ink-muted">{formatShortDate(meal.date, locale)} · {formatNumber(total.kcal)} kcal</p></button>
              {tab === 'favorites' && <button type="button" onClick={() => void toggleMealFavorite(meal.id).catch((error) => setActionError(getLocalizedClientError(error, t, 'foods.favoriteFailed')))} aria-label={t('foods.removeFavorite')} className="p-2 text-macro-protein"><Heart className="w-5 h-5" fill="currentColor" /></button>}
            </article>; })}
          </div>
        )}
      </main>
      {selected && <div role="dialog" aria-modal="true" aria-labelledby="add-food-title" className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-4">
        <div className="w-full max-w-[390px] rounded-card bg-surface p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between"><h2 id="add-food-title" className="text-headline-sm text-ink">{t('foods.addJournal')}</h2><button type="button" onClick={() => setSelected(null)} aria-label={t('common.close')}><X /></button></div>
          <p className="text-title-md text-ink">{selected.item.name}</p>
          {selected.kind === 'food' && <label className="flex flex-col gap-1"><span className="text-label-md text-ink">{t('common.portions')}</span><input type="number" min="0.25" max="20" step="0.25" value={portions} onChange={(e) => setPortions(e.target.value)} className={fieldClass} /></label>}
          <label className="flex flex-col gap-1"><span className="text-label-md text-ink">{t('common.mealType')}</span><select value={mealType} onChange={(e) => setMealType(e.target.value as MealType)} className={fieldClass}>{mealTypes.map((type) => <option key={type} value={type}>{t(`common.${type}`)}</option>)}</select></label>
          <button type="button" disabled={savingJournal} onClick={async () => {
            if (savingJournal) return;
            if (selected.kind === 'food') {
              const count = Number(portions);
              if (!Number.isFinite(count) || count <= 0 || count > 20) {
                setActionError(t('foods.invalidPortions'));
                return;
              }
            }
            setSavingJournal(true);
            setActionError(null);
            try {
              if (selected.kind === 'food') {
                const count = Number(portions);
                await logFoodToJournal(selected.item, count, mealType);
              } else {
                await saveDraftMealToJournal({ name: selected.item.name, mealType, portions: selected.item.portions, photoUrl: selected.item.photoUrl, items: selected.item.items, source: 'food', isFavorite: selected.item.isFavorite });
              }
              setSelected(null);
            } catch (error) {
              setActionError(getLocalizedClientError(error, t, 'foods.addFailed'));
            } finally {
              setSavingJournal(false);
            }
          }} className="w-full min-h-12 rounded-full bg-primary text-on-primary text-label-lg">{savingJournal ? t('common.saving') : t('foods.addJournal')}</button>
          <button type="button" onClick={() => setSelected(null)} className="w-full min-h-12 rounded-full bg-surface-low text-ink">{t('common.cancel')}</button>
        </div>
      </div>}
    </MobileShell>
  );
}

export function FoodEditorScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, saveFood, deleteFood } = useAppState();
  const { t, formatNumber, locale } = useI18n();
  const existing = state.foods.find((food) => food.id === params.get('id'));
  const [isRecipe, setIsRecipe] = useState(existing?.isRecipe ?? false);
  const [name, setName] = useState(existing?.name ?? '');
  const [servingLabel, setServingLabel] = useState(existing?.servingLabel ?? `1 ${t('common.portion').toLocaleLowerCase(locale)}`);
  const [servingGrams, setServingGrams] = useState(String(existing?.servingGrams ?? 100));
  const [kcal, setKcal] = useState(String(existing?.kcal ?? ''));
  const [carbs, setCarbs] = useState(String(existing?.carbsG ?? ''));
  const [protein, setProtein] = useState(String(existing?.proteinG ?? ''));
  const [fat, setFat] = useState(String(existing?.fatG ?? ''));
  const [ingredients, setIngredients] = useState<MealItem[]>(existing?.ingredients ?? []);
  const [ingredientName, setIngredientName] = useState('');
  const [ingredientGrams, setIngredientGrams] = useState('100');
  const [ingredientKcal, setIngredientKcal] = useState('');
  const [ingredientCarbs, setIngredientCarbs] = useState('');
  const [ingredientProtein, setIngredientProtein] = useState('');
  const [ingredientFat, setIngredientFat] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const recipeTotals = computeMealTotals(ingredients);
  const validNumber = (value: string) => value.trim() !== '' && Number.isFinite(Number(value)) && Number(value) >= 0;
  const addIngredient = () => {
    if (!ingredientName.trim() || ![ingredientGrams, ingredientKcal, ingredientCarbs, ingredientProtein, ingredientFat].every(validNumber) || Number(ingredientGrams) <= 0) { setError(t('foods.ingredientRequired')); return; }
    setIngredients((prev) => [...prev, { id: crypto.randomUUID(), name: ingredientName.trim(), grams: Number(ingredientGrams), per100g: { kcal: Number(ingredientKcal), carbs: Number(ingredientCarbs), protein: Number(ingredientProtein), fat: Number(ingredientFat) } }]);
    setIngredientName(''); setIngredientGrams('100'); setIngredientKcal(''); setIngredientCarbs(''); setIngredientProtein(''); setIngredientFat(''); setError('');
  };
  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const grams = Number(servingGrams);
    if (!name.trim() || !validNumber(servingGrams) || grams <= 0) { setError(t('foods.saveNamePortion')); return; }
    if (isRecipe && ingredients.length === 0) { setError(t('foods.recipeIngredientRequired')); return; }
    if (!isRecipe && ![kcal, carbs, protein, fat].every(validNumber)) { setError(t('foods.macrosRequired')); return; }
    const totals = isRecipe ? recipeTotals : { kcal: Number(kcal), carbs: Number(carbs), protein: Number(protein), fat: Number(fat) };
    setSaving(true);
    setError('');
    try {
      await saveFood({ ...(existing ? { id: existing.id, isFavorite: existing.isFavorite } : {}), name: name.trim(), isRecipe, servingLabel: servingLabel.trim() || `${grams} g`, servingGrams: grams, kcal: totals.kcal, carbsG: totals.carbs, proteinG: totals.protein, fatG: totals.fat, ...(isRecipe ? { ingredients } : {}) });
      navigate('/aliments', { replace: true });
    } catch (saveError) {
      setError(getLocalizedClientError(saveError, t, 'foods.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  return <MobileShell className="px-5 py-6 gap-4">
    <HeaderBar title={existing ? t('foods.edit') : t('foods.create')} />
    <form onSubmit={handleSave} className="flex flex-col gap-4">
      <div className="p-1 rounded-full bg-surface-low grid grid-cols-2 gap-1">{[{ value: false, label: 'foods.food' }, { value: true, label: 'foods.recipe' }].map((item) => <button key={String(item.value)} type="button" onClick={() => setIsRecipe(item.value)} className={`min-h-10 rounded-full text-label-md ${isRecipe === item.value ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'}`}>{t(item.label)}</button>)}</div>
      <label className="flex flex-col gap-1"><span className="text-label-md text-ink">{t('foods.name')}</span><input value={name} onChange={(e) => setName(e.target.value)} required placeholder={t('foods.nameExample')} className={fieldClass} /></label>
      <label className="flex flex-col gap-1"><span className="text-label-md text-ink">{t('foods.serving')}</span><input value={servingLabel} onChange={(e) => setServingLabel(e.target.value)} placeholder={t('foods.servingExample')} className={fieldClass} /></label>
      <label className="flex flex-col gap-1"><span className="text-label-md text-ink">{t('foods.servingWeight')}</span><input type="number" min="1" step="1" value={servingGrams} onChange={(e) => setServingGrams(e.target.value)} className={fieldClass} /></label>
      {!isRecipe ? (
        <section className={cardClass + ' flex flex-col gap-3'}>
          <h2 className="text-title-lg text-ink">{t('foods.perServing')}</h2>
          {[
            { label: `${t('common.calories')} (kcal)`, value: kcal, set: setKcal },
            { label: `${t('common.carbs')} (g)`, value: carbs, set: setCarbs },
            { label: `${t('common.protein')} (g)`, value: protein, set: setProtein },
            { label: `${t('common.fat')} (g)`, value: fat, set: setFat },
          ].map((item) => <label key={item.label} className="flex items-center justify-between gap-3"><span className="text-body-md text-ink">{item.label}</span><input type="number" min="0" step="0.1" value={item.value} onChange={(e) => item.set(e.target.value)} className={fieldClass + ' max-w-[130px] text-right'} /></label>)}
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          <article className={cardClass}>
            <h2 className="text-title-lg text-ink">{t('foods.recipeTotal')}</h2>
            <p className="text-headline-md text-ink mt-1">{formatNumber(recipeTotals.kcal)} kcal</p>
            <p className="text-label-md text-ink-muted">{t('common.carbs')} {formatNumber(recipeTotals.carbs)} g · {t('common.protein')} {formatNumber(recipeTotals.protein)} g · {t('common.fat')} {formatNumber(recipeTotals.fat)} g</p>
          </article>
          <div className={cardClass + ' flex flex-col gap-2'}>
            <h2 className="text-title-lg text-ink">{t('common.ingredients')}</h2>
            {ingredients.map((item) => <div key={item.id} className="flex items-center justify-between border-b border-outline-variant py-2"><div><p className="text-title-md text-ink">{item.name}</p><p className="text-label-md text-ink-muted">{formatNumber(item.grams)} g</p></div><button type="button" onClick={() => setIngredients((prev) => prev.filter((x) => x.id !== item.id))} aria-label={t('foods.deleteIngredient')} className="p-2 text-error"><Trash2 className="w-4 h-4" /></button></div>)}
            {ingredients.length === 0 && <p className="text-body-md text-ink-muted">{t('foods.noIngredient')}</p>}
          </div>
          <div className={cardClass + ' flex flex-col gap-2'}>
            <h3 className="text-title-md text-ink">{t('foods.addIngredient')}</h3>
            <input value={ingredientName} onChange={(e) => setIngredientName(e.target.value)} placeholder={t('meal.ingredientName')} className={fieldClass} />
            <div className="grid grid-cols-2 gap-2">{[
              { label: t('common.grams'), value: ingredientGrams, set: setIngredientGrams },
              { label: 'kcal / 100 g', value: ingredientKcal, set: setIngredientKcal },
              { label: `${t('common.carbs')} / 100 g`, value: ingredientCarbs, set: setIngredientCarbs },
              { label: `${t('common.protein')} / 100 g`, value: ingredientProtein, set: setIngredientProtein },
              { label: `${t('common.fat')} / 100 g`, value: ingredientFat, set: setIngredientFat },
            ].map((item) => <label key={item.label} className="text-label-md text-ink-muted">{item.label}<input type="number" min="0" step="0.1" value={item.value} onChange={(e) => item.set(e.target.value)} className={fieldClass + ' mt-1'} /></label>)}</div>
            <button type="button" onClick={addIngredient} className="min-h-11 rounded-full bg-surface-low text-ink text-label-lg"><Plus className="w-4 h-4 inline mr-1" />{t('common.add')}</button>
          </div>
        </section>
      )}
      {error && <p role="alert" className="text-label-md text-error">{error}</p>}
      <button type="submit" disabled={saving} className="w-full min-h-[52px] rounded-full bg-primary text-on-primary text-label-lg">{saving ? t('common.saving') : isRecipe ? t('foods.saveRecipe') : t('foods.saveFood')}</button>
    </form>
    {existing && <PageButton danger onClick={() => setConfirmDelete(true)}><Trash2 className="w-4 h-4" />{t('common.delete')}</PageButton>}
    <ConfirmModal open={confirmDelete} danger title={t('foods.deleteTitle')} description={t('foods.deleteDescription')} confirmLabel={t('common.delete')} onConfirm={async () => { try { await deleteFood(existing!.id); navigate('/aliments', { replace: true }); } catch (deleteError) { setError(getLocalizedClientError(deleteError, t, 'foods.deleteFailed')); setConfirmDelete(false); } }} onCancel={() => setConfirmDelete(false)} />
  </MobileShell>;
}

export function ProfileScreen() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { state, signOut } = useAppState();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const profile = state.profile;
  return <MobileShell showBottomNav><main className="flex-1 px-5 pt-6 pb-8 flex flex-col gap-4">
    <header className="flex items-center justify-between"><h1 className="text-headline-lg-mobile text-ink">{t('profile.title')}</h1><button type="button" onClick={() => navigate('/parametres')} aria-label={t('settings.title')} className="w-11 h-11 rounded-full bg-surface flex items-center justify-center"><Settings /></button></header>
    <section className={cardClass + ' flex items-center gap-3'}><div className="w-14 h-14 rounded-full bg-surface-low flex items-center justify-center"><CircleUserRound className="w-8 h-8 text-ink-muted" /></div><div className="min-w-0"><h2 className="text-title-lg text-ink">{profile?.firstName ?? t('profile.user')}</h2><p className="text-body-md text-ink-muted truncate" dir="auto">{profile?.email ?? t('profile.local')}</p></div></section>
    <section className={cardClass + ' flex flex-col gap-1'}><h2 className="text-title-lg text-ink mb-2">{t('profile.tracking')}</h2>
      {[{ icon: SlidersHorizontal, title: 'profile.editGoals', subtitle: 'profile.macrosWeight', path: '/objectifs' }, { icon: Scale, title: 'profile.weightTracking', subtitle: 'profile.history', path: '/poids' }, { icon: Droplets, title: 'profile.hydration', subtitle: 'profile.dailyIntake', path: '/hydratation' }].map((item) => <button key={item.path} type="button" onClick={() => navigate(item.path)} className="min-h-[62px] flex items-center gap-3 border-b border-outline-variant last:border-0 text-left"><item.icon className="w-5 h-5 text-ink-muted" /><span className="flex-1"><span className="block text-title-md text-ink">{t(item.title)}</span><span className="block text-label-md text-ink-muted">{t(item.subtitle)}</span></span><ChevronRight className="directional-forward w-4 h-4 text-ink-muted" /></button>)}
    </section>
    <section className={cardClass + ' flex flex-col gap-1'}><h2 className="text-title-lg text-ink mb-2">{t('profile.app')}</h2>
      <button type="button" onClick={() => navigate('/abonnement')} className="min-h-[62px] flex items-center gap-3 text-left"><Crown className="w-5 h-5 text-ink-muted" /><span className="flex-1"><span className="block text-title-md text-ink">{t('profile.subscription')}</span><span className="block text-label-md text-ink-muted">{t('profile.premium')}</span></span><ChevronRight className="directional-forward w-4 h-4 text-ink-muted" /></button>
      <button type="button" onClick={() => navigate('/parametres')} className="min-h-[56px] flex items-center gap-3 text-left"><Settings className="w-5 h-5 text-ink-muted" /><span className="flex-1 text-title-md text-ink">{t('profile.appSettings')}</span><ChevronRight className="directional-forward w-4 h-4 text-ink-muted" /></button>
    </section>
    {signOutError && <p role="alert" className="text-label-md text-error">{signOutError}</p>}
    <PageButton onClick={async () => { if (signingOut) return; setSigningOut(true); setSignOutError(null); try { await signOut(); navigate('/bienvenue', { replace: true }); } catch (error) { setSignOutError(getLocalizedClientError(error, t, 'profile.logoutFailed')); } finally { setSigningOut(false); } }}><LogOut className="w-4 h-4" />{signingOut ? t('profile.loggingOut') : t('settings.logout')}</PageButton>
  </main></MobileShell>;
}

export function GoalsScreen() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { state, updateProfileGoals } = useAppState();
  const profile = state.profile;
  const [kcal, setKcal] = useState(String(profile?.dailyKcal ?? 2000));
  const [carbs, setCarbs] = useState(String(profile?.carbsG ?? 200));
  const [protein, setProtein] = useState(String(profile?.proteinG ?? 150));
  const [fat, setFat] = useState(String(profile?.fatG ?? 67));
  const { weightUnit, toWeight, fromWeight, minWeight, maxWeight } = useUnits();
  const [target, setTarget] = useState(String(toWeight(profile?.targetWeightKg ?? 65)));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const minKcal = minKcalForSex(profile?.sex ?? 'female');
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const values = [kcal, carbs, protein, fat, target].map(Number);
    values[4] = fromWeight(values[4]);
    if (values.some((v) => !Number.isFinite(v)) || values[0] < minKcal || values[0] > 5000 || values[1] < 50 || values[1] > 400 || values[2] < 50 || values[2] > 250 || values[3] < 20 || values[3] > 150 || values[4] < 30 || values[4] > 300) { setError(t('settings.goalsError')); return; }
    if (profile && calculateBmi(values[4], profile.heightCm) < 18.5) { setError(t('goals.bmiError')); return; }
    setSaving(true);
    setError('');
    try {
      await updateProfileGoals({ dailyKcal: Math.round(values[0]), carbsG: Math.round(values[1]), proteinG: Math.round(values[2]), fatG: Math.round(values[3]), targetWeightKg: values[4] });
      navigate('/profil');
    } catch (saveError) {
      setError(getLocalizedClientError(saveError, t, 'goals.saveFailed'));
    } finally {
      setSaving(false);
    }
  };
  return <MobileShell className="px-5 py-6 gap-4"><HeaderBar title={t('profile.editGoals')} /><form onSubmit={save} className="flex flex-col gap-4">
    {[
      { label: 'goals.calories', unit: 'kcal', value: kcal, set: setKcal, min: minKcal, max: 5000, step: 50 },
      { label: 'common.carbs', unit: 'g', value: carbs, set: setCarbs, min: 50, max: 400, step: 5 },
      { label: 'common.protein', unit: 'g', value: protein, set: setProtein, min: 50, max: 250, step: 5 },
      { label: 'common.fat', unit: 'g', value: fat, set: setFat, min: 20, max: 150, step: 5 },
    ].map((item) => <section key={item.label} className={cardClass + ' flex flex-col gap-3'}><div className="flex items-center justify-between"><label htmlFor={item.label} className="text-title-md text-ink">{t(item.label)}</label><span className="text-label-md text-ink-muted">{item.unit}</span></div><input id={item.label} type="number" min={item.min} max={item.max} step={item.step} value={item.value} onChange={(e) => item.set(e.target.value)} className={fieldClass} /><input aria-label={`${t(item.label)} slider`} type="range" min={item.min} max={item.max} step={item.step} value={Math.min(item.max, Math.max(item.min, Number(item.value) || item.min))} onChange={(e) => item.set(e.target.value)} className="w-full accent-[#2FBF71]" /></section>)}
    <section className={cardClass}><label className="text-title-md text-ink">{t('settings.targetWeight', { wu: weightUnit })}</label><input type="number" min={minWeight} max={maxWeight} step="0.1" value={target} onChange={(e) => setTarget(e.target.value)} className={fieldClass + ' mt-2'} /></section>
    {error && <p role="alert" className="text-label-md text-error">{error}</p>}
    <button type="submit" disabled={saving} className="w-full min-h-[52px] rounded-full bg-primary text-on-primary text-label-lg">{saving ? t('common.saving') : t('foods.saveGoals')}</button>
  </form></MobileShell>;
}

export function SettingsScreen() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { mode, setMode } = useTheme();
  const { deleteAccount } = useAppState();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  return <MobileShell className="px-5 py-6 gap-4"><HeaderBar title={t('settings.title')} />
    <section className={cardClass + ' flex flex-col gap-3'}><h2 className="text-title-lg text-ink">{t('settings.preferences')}</h2><div className="flex items-center justify-between"><div><p className="text-title-md text-ink">{t('settings.units')}</p><p className="text-label-md text-ink-muted">{t('settings.unitsValue')}</p></div><UnitToggle /></div><div className="flex items-center justify-between gap-2"><div><p className="text-title-md text-ink">{t('settings.language')}</p><p className="text-label-md text-ink-muted">{t('settings.languageApp')}</p></div><LanguageSelector /></div><div className="flex flex-col gap-2"><p className="text-title-md text-ink">{t('settings.appearance')}</p><div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-surface-low">{([{ value: 'light', label: 'settings.light', icon: Sun }, { value: 'dark', label: 'settings.dark', icon: Moon }, { value: 'auto', label: 'settings.auto', icon: Monitor }] as const).map((item) => <button key={item.value} type="button" onClick={() => setMode(item.value as ThemeMode)} className={`min-h-12 rounded-full flex flex-col items-center justify-center gap-0.5 text-label-sm ${mode === item.value ? 'bg-surface shadow-sm text-ink' : 'text-ink-muted'}`}><item.icon className="w-4 h-4" />{t(item.label)}</button>)}</div></div></section>
    <section className={cardClass + ' flex flex-col gap-1'}><h2 className="text-title-lg text-ink mb-1">{t('settings.infoPrivacy')}</h2><button type="button" onClick={() => navigate('/confidentialite')} className="min-h-12 flex items-center justify-between text-left"><span className="text-title-md text-ink">{t('settings.privacy')}</span><ChevronRight className="directional-forward w-4 h-4 text-ink-muted" /></button><button type="button" onClick={() => setAboutOpen(true)} className="min-h-12 flex items-center justify-between text-left"><span className="text-title-md text-ink">{t('settings.about')}</span><ChevronRight className="directional-forward w-4 h-4 text-ink-muted" /></button><button type="button" onClick={() => navigate('/abonnement')} className="min-h-12 flex items-center justify-between text-left"><span className="text-title-md text-ink">{t('settings.manageSubscription')}</span><ChevronRight className="directional-forward w-4 h-4 text-ink-muted" /></button></section>
    <section className={cardClass}><button type="button" onClick={() => navigate('/suppression-compte')} className="min-h-11 text-left text-title-md text-ink underline">{t('settings.deletePublic')}</button></section>
    <section className={cardClass + ' flex flex-col gap-2'}><h2 className="text-title-lg text-error">{t('settings.sensitive')}</h2><p className="text-body-md text-ink-muted">{t('settings.deleteWarning')}</p>{deleteError && <p role="alert" className="text-label-md text-error">{deleteError}</p>}<PageButton danger onClick={() => { setDeleteError(null); setDeleteOpen(true); }}><Trash2 className="w-4 h-4" />{t('settings.deleteAccount')}</PageButton></section>
    <ConfirmModal open={deleteOpen} danger title={t('settings.deleteConfirmTitle')} description={t('settings.deleteConfirmBody')} confirmLabel={deleting ? t('common.saving') : t('settings.deleteAccount')} onConfirm={async () => { if (deleting) return; setDeleting(true); setDeleteError(null); try { await deleteAccount(); navigate('/bienvenue', { replace: true }); } catch (error) { setDeleteError(getLocalizedClientError(error, t, 'settings.deleteFailed')); setDeleteOpen(false); } finally { setDeleting(false); } }} onCancel={() => { if (!deleting) setDeleteOpen(false); }} />
    {aboutOpen && <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"><div className={cardClass + ' w-full max-w-[390px] flex flex-col gap-3'}><div className="flex items-center justify-between"><h2 className="text-headline-sm text-ink">{t('settings.about')}</h2><button type="button" onClick={() => setAboutOpen(false)} aria-label={t('common.close')}><X /></button></div><p className="text-body-md text-ink-muted">{t('settings.aboutBody')}</p><p className="text-label-md text-ink-muted">{t('settings.aboutNotice')}</p><button type="button" onClick={() => setAboutOpen(false)} className="min-h-11 rounded-full bg-primary text-on-primary">{t('common.close')}</button></div></div>}
  </MobileShell>;
}

export function PrivacyScreen() {
  const { t } = useI18n();
  return <MobileShell className="px-5 py-6 gap-4"><HeaderBar title={t('settings.privacy')} />
    <section className={cardClass + ' flex flex-col gap-3'}>
      <p className="text-label-md text-ink-muted">{t('privacy.subtitle')}</p>
      <h2 className="text-title-lg text-ink">{t('privacy.accountData')}</h2>
      <p className="text-body-md text-ink-muted">{t('privacy.accountBody')}</p>
      <h2 className="text-title-lg text-ink">{t('privacy.ai')}</h2>
      <p className="text-body-md text-ink-muted">{t('privacy.aiBody')}</p>
      <h2 className="text-title-lg text-ink">{t('privacy.photos')}</h2>
      <p className="text-body-md text-ink-muted">{t('privacy.photosBody')}</p>
      <h2 className="text-title-lg text-ink">{t('privacy.services')}</h2>
      <p className="text-body-md text-ink-muted">{t('privacy.servicesBody')}</p>
      <h2 className="text-title-lg text-ink">{t('privacy.deletion')}</h2>
      <p className="text-body-md text-ink-muted">{t('privacy.deletionBody')}</p>
    </section>
  </MobileShell>;
}

export function PaywallScreen() {
  const navigate = useNavigate();
  const { t } = useI18n();
  return <MobileShell className="px-5 py-6 gap-4"><HeaderBar title="CalRepas+" />
    <section className={cardClass + ' flex flex-col items-center text-center gap-3 py-8'}><div className="w-16 h-16 rounded-full bg-accent-soft text-on-accent flex items-center justify-center"><Crown className="w-8 h-8" /></div><h2 className="text-headline-md text-ink">{t('paywall.title')}</h2><p className="text-body-md text-ink-muted">{t('paywall.description')}</p><div className="w-full rounded-xl bg-surface-low p-4 text-left"><p className="text-title-md text-ink">{t('paywall.unavailable')}</p><p className="text-label-md text-ink-muted mt-1">{t('paywall.unavailableBody')}</p></div><div className="flex flex-wrap justify-center gap-4"><button type="button" onClick={() => navigate('/conditions')} className="text-label-md text-ink underline">{t('paywall.terms')}</button><button type="button" onClick={() => navigate('/confidentialite')} className="text-label-md text-ink underline">{t('settings.privacy')}</button></div></section>
    <PageButton onClick={() => navigate(-1)}><ArrowLeft className="directional-back w-4 h-4" />{t('common.back')}</PageButton>
  </MobileShell>;
}

export function AccountDeletionPage() {
  const { t } = useI18n();
  return <MobileShell className="px-5 py-8 gap-4"><div className="flex items-center gap-2"><ShieldCheck className="w-7 h-7 text-ink" /><span className="text-headline-sm text-ink">CalRepas</span></div><h1 className="text-headline-lg-mobile text-ink">{t('accountDeletion.title')}</h1><section className={cardClass + ' flex flex-col gap-3'}><p className="text-body-md text-ink-muted">{t('accountDeletion.body')}</p><h2 className="text-title-lg text-ink">{t('accountDeletion.fromApp')}</h2><p className="text-body-md text-ink-muted">{t('accountDeletion.fromAppBody')}</p><h2 className="text-title-lg text-ink">{t('accountDeletion.affected')}</h2><p className="text-body-md text-ink-muted">{t('accountDeletion.affectedBody')}</p><h2 className="text-title-lg text-ink">{t('accountDeletion.subscriptions')}</h2><p className="text-body-md text-ink-muted">{t('accountDeletion.subscriptionsBody')}</p></section></MobileShell>;
}


export function TermsScreen() {
  const { t } = useI18n();
  return <MobileShell className="px-5 py-6 gap-4"><HeaderBar title={t('paywall.terms')} />
    <section className={cardClass + ' flex flex-col gap-3'}>
      <p className="text-label-md text-ink-muted">{t('terms.draft')}</p>
      <h2 className="text-title-lg text-ink">{t('terms.usage')}</h2>
      <p className="text-body-md text-ink-muted">{t('terms.usageBody')}</p>
      <h2 className="text-title-lg text-ink">{t('terms.nutrition')}</h2>
      <p className="text-body-md text-ink-muted">{t('terms.nutritionBody')}</p>
      <h2 className="text-title-lg text-ink">{t('terms.features')}</h2>
      <p className="text-body-md text-ink-muted">{t('terms.featuresBody')}</p>
      <h2 className="text-title-lg text-ink">{t('terms.personalData')}</h2>
      <p className="text-body-md text-ink-muted">{t('terms.personalDataBody')}</p>
    </section>
  </MobileShell>;
}
