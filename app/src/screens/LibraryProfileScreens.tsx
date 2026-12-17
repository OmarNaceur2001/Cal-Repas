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
import { useAppState } from '../context/AppStateContext';
import { useTheme } from '../context/ThemeContext';
import { calculateBmi, computeMealTotals, minKcalForSex, MEAL_TYPE_LABELS } from '../lib/nutrition';
import { formatNumberFr, formatShortFrenchDate } from '../lib/date';
import type { FoodItem, Meal, MealItem, MealType, ThemeMode } from '../types/calrepas';

const mealTypes: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const fieldClass = 'w-full min-h-[48px] px-4 rounded-xl bg-surface-low border border-outline-variant text-body-md text-ink focus:outline-none focus:ring-2 focus:ring-accent';
const cardClass = 'rounded-card bg-surface p-4 shadow-card';

function PageButton({ children, onClick, danger = false }: { children: ReactNode; onClick: () => void; danger?: boolean }) {
  return <button type="button" onClick={onClick} className={`w-full min-h-[50px] px-4 rounded-full border flex items-center justify-center gap-2 text-label-lg ${danger ? 'border-error text-error bg-surface' : 'border-outline-variant text-ink bg-surface'}`}>{children}</button>;
}

export function FoodsScreen() {
  const navigate = useNavigate();
  const { state, toggleFoodFavorite, toggleMealFavorite, logFoodToJournal, saveDraftMealToJournal } = useAppState();
  const [tab, setTab] = useState<'favorites' | 'recent' | 'mine'>('favorites');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<{ kind: 'food'; item: FoodItem } | { kind: 'meal'; item: Meal } | null>(null);
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [portions, setPortions] = useState('1');
  const [actionError, setActionError] = useState<string | null>(null);
  const [savingJournal, setSavingJournal] = useState(false);

  const filteredFoods = useMemo(() => state.foods.filter((food) => food.name.toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr'))), [state.foods, search]);
  const filteredMeals = useMemo(() => state.meals.filter((meal) => meal.name.toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr'))), [state.meals, search]);
  const foods = tab === 'favorites' ? filteredFoods.filter((food) => food.isFavorite) : tab === 'mine' ? filteredFoods : [];
  const meals = tab === 'favorites' ? filteredMeals.filter((meal) => meal.isFavorite) : tab === 'recent' ? [...filteredMeals].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time)).slice(0, 30) : [];

  return (
    <MobileShell showBottomNav>
      <main className="flex-1 px-5 pt-6 pb-8 flex flex-col gap-4">
        <header className="flex items-center justify-between">
          <div><h1 className="text-headline-lg-mobile text-ink">Aliments</h1><p className="text-body-md text-ink-muted">Tes favoris, repas récents et créations.</p></div>
          <button type="button" onClick={() => navigate('/aliments/nouveau')} aria-label="Créer un aliment" className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center"><Plus /></button>
        </header>
        <label className="relative block">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un aliment ou une recette…" className={fieldClass + ' pl-11'} />
        </label>
        <div className="p-1 rounded-full bg-surface-low grid grid-cols-3 gap-1">
          {([{ id: 'favorites', label: 'Favoris' }, { id: 'recent', label: 'Récents' }, { id: 'mine', label: 'Mes aliments' }] as const).map((item) => <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`min-h-10 rounded-full text-label-md ${tab === item.id ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'}`}>{item.label}</button>)}
        </div>
        {actionError && <p role="alert" className="text-label-md text-error">{actionError}</p>}
        {foods.length === 0 && meals.length === 0 ? (
          <section className={cardClass + ' py-10 text-center flex flex-col items-center gap-2'}>
            <Utensils className="w-9 h-9 text-ink-muted" />
            <h2 className="text-title-lg text-ink">{tab === 'mine' ? 'Aucun aliment créé' : tab === 'recent' ? 'Aucun repas récent' : 'Aucun favori pour le moment'}</h2>
            <p className="text-body-md text-ink-muted max-w-[260px]">{tab === 'mine' ? 'Crée ton premier aliment ou une recette personnalisée.' : 'Les aliments et repas enregistrés apparaîtront ici.'}</p>
            {tab === 'mine' && <button type="button" onClick={() => navigate('/aliments/nouveau')} className="mt-2 px-5 py-3 rounded-full bg-primary text-on-primary text-label-lg">Créer un aliment</button>}
          </section>
        ) : (
          <div className="flex flex-col gap-2">
            {foods.map((food) => <article key={food.id} className={cardClass + ' flex items-center gap-3'}>
              <div className="w-12 h-12 rounded-xl bg-surface-low flex items-center justify-center overflow-hidden shrink-0">{food.photoUrl ? <img src={food.photoUrl} alt="" className="w-full h-full object-cover" /> : <Utensils className="w-5 h-5 text-ink-muted" />}</div>
              <button type="button" onClick={() => { setSelected({ kind: 'food', item: food }); setPortions('1'); }} className="min-w-0 flex-1 text-left"><p className="text-title-md text-ink truncate">{food.name}</p><p className="text-label-md text-ink-muted">{food.isRecipe ? 'Recette' : 'Aliment'} · {formatNumberFr(food.kcal)} kcal / portion</p></button>
              <button type="button" onClick={() => void toggleFoodFavorite(food.id).catch((error) => setActionError(error instanceof Error ? error.message : 'Impossible de modifier le favori.'))} aria-label="Retirer des favoris" className="p-2 text-macro-protein"><Heart className="w-5 h-5" fill={food.isFavorite ? 'currentColor' : 'none'} /></button>
              {tab === 'mine' && <button type="button" onClick={() => navigate(`/aliments/nouveau?id=${encodeURIComponent(food.id)}`)} className="p-2 text-ink-muted" aria-label="Modifier"><SlidersHorizontal className="w-5 h-5" /></button>}
            </article>)}
            {meals.map((meal) => { const total = computeMealTotals(meal.items, meal.portions); return <article key={meal.id} className={cardClass + ' flex items-center gap-3'}>
              <div className="w-12 h-12 rounded-xl bg-surface-low flex items-center justify-center overflow-hidden shrink-0">{meal.photoUrl ? <img src={meal.photoUrl} alt="" className="w-full h-full object-cover" /> : <Utensils className="w-5 h-5 text-ink-muted" />}</div>
              <button type="button" onClick={() => navigate(`/repas/${meal.id}`)} className="min-w-0 flex-1 text-left"><p className="text-title-md text-ink truncate">{meal.name}</p><p className="text-label-md text-ink-muted">{formatShortFrenchDate(meal.date)} · {formatNumberFr(total.kcal)} kcal</p></button>
              {tab === 'favorites' && <button type="button" onClick={() => void toggleMealFavorite(meal.id).catch((error) => setActionError(error instanceof Error ? error.message : 'Impossible de modifier le favori.'))} aria-label="Retirer des favoris" className="p-2 text-macro-protein"><Heart className="w-5 h-5" fill="currentColor" /></button>}
            </article>; })}
          </div>
        )}
      </main>
      {selected && <div role="dialog" aria-modal="true" aria-labelledby="add-food-title" className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-4">
        <div className="w-full max-w-[390px] rounded-card bg-surface p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between"><h2 id="add-food-title" className="text-headline-sm text-ink">Ajouter au journal</h2><button type="button" onClick={() => setSelected(null)} aria-label="Fermer"><X /></button></div>
          <p className="text-title-md text-ink">{selected.item.name}</p>
          {selected.kind === 'food' && <label className="flex flex-col gap-1"><span className="text-label-md text-ink">Nombre de portions</span><input type="number" min="0.25" max="20" step="0.25" value={portions} onChange={(e) => setPortions(e.target.value)} className={fieldClass} /></label>}
          <label className="flex flex-col gap-1"><span className="text-label-md text-ink">Type de repas</span><select value={mealType} onChange={(e) => setMealType(e.target.value as MealType)} className={fieldClass}>{mealTypes.map((type) => <option key={type} value={type}>{MEAL_TYPE_LABELS[type]}</option>)}</select></label>
          <button type="button" disabled={savingJournal} onClick={async () => {
            if (savingJournal) return;
            if (selected.kind === 'food') {
              const count = Number(portions);
              if (!Number.isFinite(count) || count <= 0 || count > 20) {
                setActionError('Indique un nombre de portions valide.');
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
              setActionError(error instanceof Error ? error.message : 'Impossible d’ajouter ce repas.');
            } finally {
              setSavingJournal(false);
            }
          }} className="w-full min-h-12 rounded-full bg-primary text-on-primary text-label-lg">{savingJournal ? 'Enregistrement…' : 'Ajouter au journal'}</button>
          <button type="button" onClick={() => setSelected(null)} className="w-full min-h-12 rounded-full bg-surface-low text-ink">Annuler</button>
        </div>
      </div>}
    </MobileShell>
  );
}

export function FoodEditorScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { state, saveFood, deleteFood } = useAppState();
  const existing = state.foods.find((food) => food.id === params.get('id'));
  const [isRecipe, setIsRecipe] = useState(existing?.isRecipe ?? false);
  const [name, setName] = useState(existing?.name ?? '');
  const [servingLabel, setServingLabel] = useState(existing?.servingLabel ?? '1 portion');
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
    if (!ingredientName.trim() || ![ingredientGrams, ingredientKcal, ingredientCarbs, ingredientProtein, ingredientFat].every(validNumber) || Number(ingredientGrams) <= 0) { setError('Renseigne le nom, les grammes et les valeurs nutritionnelles de l’ingrédient.'); return; }
    setIngredients((prev) => [...prev, { id: crypto.randomUUID(), name: ingredientName.trim(), grams: Number(ingredientGrams), per100g: { kcal: Number(ingredientKcal), carbs: Number(ingredientCarbs), protein: Number(ingredientProtein), fat: Number(ingredientFat) } }]);
    setIngredientName(''); setIngredientGrams('100'); setIngredientKcal(''); setIngredientCarbs(''); setIngredientProtein(''); setIngredientFat(''); setError('');
  };
  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const grams = Number(servingGrams);
    if (!name.trim() || !validNumber(servingGrams) || grams <= 0) { setError('Indique un nom et une portion valide.'); return; }
    if (isRecipe && ingredients.length === 0) { setError('Ajoute au moins un ingrédient à la recette.'); return; }
    if (!isRecipe && ![kcal, carbs, protein, fat].every(validNumber)) { setError('Renseigne les calories et les trois macronutriments.'); return; }
    const totals = isRecipe ? recipeTotals : { kcal: Number(kcal), carbs: Number(carbs), protein: Number(protein), fat: Number(fat) };
    setSaving(true);
    setError('');
    try {
      await saveFood({ ...(existing ? { id: existing.id, isFavorite: existing.isFavorite } : {}), name: name.trim(), isRecipe, servingLabel: servingLabel.trim() || `${grams} g`, servingGrams: grams, kcal: totals.kcal, carbsG: totals.carbs, proteinG: totals.protein, fatG: totals.fat, ...(isRecipe ? { ingredients } : {}) });
      navigate('/aliments', { replace: true });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Impossible d’enregistrer cet aliment.');
    } finally {
      setSaving(false);
    }
  };

  return <MobileShell className="px-5 py-6 gap-4">
    <HeaderBar title={existing ? 'Modifier' : 'Créer un aliment'} />
    <form onSubmit={handleSave} className="flex flex-col gap-4">
      <div className="p-1 rounded-full bg-surface-low grid grid-cols-2 gap-1">{[{ value: false, label: 'Aliment' }, { value: true, label: 'Recette' }].map((item) => <button key={String(item.value)} type="button" onClick={() => setIsRecipe(item.value)} className={`min-h-10 rounded-full text-label-md ${isRecipe === item.value ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'}`}>{item.label}</button>)}</div>
      <label className="flex flex-col gap-1"><span className="text-label-md text-ink">Nom</span><input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Ex. Salade de thon" className={fieldClass} /></label>
      <label className="flex flex-col gap-1"><span className="text-label-md text-ink">Portion</span><input value={servingLabel} onChange={(e) => setServingLabel(e.target.value)} placeholder="1 bol (250 g)" className={fieldClass} /></label>
      <label className="flex flex-col gap-1"><span className="text-label-md text-ink">Poids de la portion (g)</span><input type="number" min="1" step="1" value={servingGrams} onChange={(e) => setServingGrams(e.target.value)} className={fieldClass} /></label>
      {!isRecipe ? <section className={cardClass + ' flex flex-col gap-3'}><h2 className="text-title-lg text-ink">Valeurs nutritionnelles par portion</h2>{[{ label: 'Calories (kcal)', value: kcal, set: setKcal }, { label: 'Glucides (g)', value: carbs, set: setCarbs }, { label: 'Protéines (g)', value: protein, set: setProtein }, { label: 'Lipides (g)', value: fat, set: setFat }].map((item) => <label key={item.label} className="flex items-center justify-between gap-3"><span className="text-body-md text-ink">{item.label}</span><input type="number" min="0" step="0.1" value={item.value} onChange={(e) => item.set(e.target.value)} className={fieldClass + ' max-w-[130px] text-right'} /></label>)}</section> : <section className="flex flex-col gap-3"><article className={cardClass}><h2 className="text-title-lg text-ink">Total de la recette</h2><p className="text-headline-md text-ink mt-1">{formatNumberFr(recipeTotals.kcal)} kcal</p><p className="text-label-md text-ink-muted">G {recipeTotals.carbs} g · P {recipeTotals.protein} g · L {recipeTotals.fat} g</p></article><div className={cardClass + ' flex flex-col gap-2'}><h2 className="text-title-lg text-ink">Ingrédients</h2>{ingredients.map((item) => <div key={item.id} className="flex items-center justify-between border-b border-outline-variant py-2"><div><p className="text-title-md text-ink">{item.name}</p><p className="text-label-md text-ink-muted">{item.grams} g</p></div><button type="button" onClick={() => setIngredients((prev) => prev.filter((x) => x.id !== item.id))} aria-label="Supprimer l'ingrédient" className="p-2 text-error"><Trash2 className="w-4 h-4" /></button></div>)}{ingredients.length === 0 && <p className="text-body-md text-ink-muted">Aucun ingrédient ajouté.</p>}</div><div className={cardClass + ' flex flex-col gap-2'}><h3 className="text-title-md text-ink">Ajouter un ingrédient</h3><input value={ingredientName} onChange={(e) => setIngredientName(e.target.value)} placeholder="Nom de l'ingrédient" className={fieldClass} /><div className="grid grid-cols-2 gap-2">{[{ label: 'Grammes', value: ingredientGrams, set: setIngredientGrams }, { label: 'kcal / 100 g', value: ingredientKcal, set: setIngredientKcal }, { label: 'Glucides / 100 g', value: ingredientCarbs, set: setIngredientCarbs }, { label: 'Protéines / 100 g', value: ingredientProtein, set: setIngredientProtein }, { label: 'Lipides / 100 g', value: ingredientFat, set: setIngredientFat }].map((item) => <label key={item.label} className="text-label-md text-ink-muted">{item.label}<input type="number" min="0" step="0.1" value={item.value} onChange={(e) => item.set(e.target.value)} className={fieldClass + ' mt-1'} /></label>)}</div><button type="button" onClick={addIngredient} className="min-h-11 rounded-full bg-surface-low text-ink text-label-lg"><Plus className="w-4 h-4 inline mr-1" />Ajouter</button></div></section>}
      {error && <p role="alert" className="text-label-md text-error">{error}</p>}
      <button type="submit" disabled={saving} className="w-full min-h-[52px] rounded-full bg-primary text-on-primary text-label-lg">{saving ? 'Enregistrement…' : `Enregistrer ${isRecipe ? 'la recette' : "l'aliment"}`}</button>
    </form>
    {existing && <PageButton danger onClick={() => setConfirmDelete(true)}><Trash2 className="w-4 h-4" />Supprimer</PageButton>}
    <ConfirmModal open={confirmDelete} danger title="Supprimer cet aliment ?" description="Cette action supprimera cet élément de ta bibliothèque." confirmLabel="Supprimer" onConfirm={async () => { try { await deleteFood(existing!.id); navigate('/aliments', { replace: true }); } catch (deleteError) { setError(deleteError instanceof Error ? deleteError.message : 'Impossible de supprimer cet aliment.'); setConfirmDelete(false); } }} onCancel={() => setConfirmDelete(false)} />
  </MobileShell>;
}

export function ProfileScreen() {
  const navigate = useNavigate();
  const { state, signOut } = useAppState();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const profile = state.profile;
  return <MobileShell showBottomNav><main className="flex-1 px-5 pt-6 pb-8 flex flex-col gap-4">
    <header className="flex items-center justify-between"><h1 className="text-headline-lg-mobile text-ink">Profil</h1><button type="button" onClick={() => navigate('/parametres')} aria-label="Paramètres" className="w-11 h-11 rounded-full bg-surface flex items-center justify-center"><Settings /></button></header>
    <section className={cardClass + ' flex items-center gap-3'}><div className="w-14 h-14 rounded-full bg-surface-low flex items-center justify-center"><CircleUserRound className="w-8 h-8 text-ink-muted" /></div><div className="min-w-0"><h2 className="text-title-lg text-ink">{profile?.firstName ?? 'Utilisateur'}</h2><p className="text-body-md text-ink-muted truncate">{profile?.email ?? 'Profil local'}</p></div></section>
    <section className={cardClass + ' flex flex-col gap-1'}><h2 className="text-title-lg text-ink mb-2">Mon suivi</h2>
      {[{ icon: SlidersHorizontal, title: 'Modifier les objectifs', subtitle: 'Calories, macros et poids cible', path: '/objectifs' }, { icon: Scale, title: 'Suivi du poids', subtitle: 'Historique et évolution', path: '/poids' }, { icon: Droplets, title: 'Suivi de l’hydratation', subtitle: 'Consommation quotidienne', path: '/hydratation' }].map((item) => <button key={item.path} type="button" onClick={() => navigate(item.path)} className="min-h-[62px] flex items-center gap-3 border-b border-outline-variant last:border-0 text-left"><item.icon className="w-5 h-5 text-ink-muted" /><span className="flex-1"><span className="block text-title-md text-ink">{item.title}</span><span className="block text-label-md text-ink-muted">{item.subtitle}</span></span><ChevronRight className="w-4 h-4 text-ink-muted" /></button>)}
    </section>
    <section className={cardClass + ' flex flex-col gap-1'}><h2 className="text-title-lg text-ink mb-2">Application</h2>
      <button type="button" onClick={() => navigate('/abonnement')} className="min-h-[62px] flex items-center gap-3 text-left"><Crown className="w-5 h-5 text-ink-muted" /><span className="flex-1"><span className="block text-title-md text-ink">Abonnement CalRepas+</span><span className="block text-label-md text-ink-muted">Offres et fonctionnalités premium</span></span><ChevronRight className="w-4 h-4 text-ink-muted" /></button>
      <button type="button" onClick={() => navigate('/parametres')} className="min-h-[56px] flex items-center gap-3 text-left"><Settings className="w-5 h-5 text-ink-muted" /><span className="flex-1 text-title-md text-ink">Paramètres de l’application</span><ChevronRight className="w-4 h-4 text-ink-muted" /></button>
    </section>
    {signOutError && <p role="alert" className="text-label-md text-error">{signOutError}</p>}
    <PageButton onClick={async () => { if (signingOut) return; setSigningOut(true); setSignOutError(null); try { await signOut(); navigate('/bienvenue', { replace: true }); } catch (error) { setSignOutError(error instanceof Error ? error.message : 'Impossible de se déconnecter.'); } finally { setSigningOut(false); } }}><LogOut className="w-4 h-4" />{signingOut ? 'Déconnexion…' : 'Se déconnecter'}</PageButton>
  </main></MobileShell>;
}

export function GoalsScreen() {
  const navigate = useNavigate();
  const { state, updateProfileGoals } = useAppState();
  const profile = state.profile;
  const [kcal, setKcal] = useState(String(profile?.dailyKcal ?? 2000));
  const [carbs, setCarbs] = useState(String(profile?.carbsG ?? 200));
  const [protein, setProtein] = useState(String(profile?.proteinG ?? 150));
  const [fat, setFat] = useState(String(profile?.fatG ?? 67));
  const [target, setTarget] = useState(String(profile?.targetWeightKg ?? 65));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const minKcal = minKcalForSex(profile?.sex ?? 'female');
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const values = [kcal, carbs, protein, fat, target].map(Number);
    if (values.some((v) => !Number.isFinite(v)) || values[0] < minKcal || values[0] > 5000 || values[1] < 50 || values[1] > 400 || values[2] < 50 || values[2] > 250 || values[3] < 20 || values[3] > 150 || values[4] < 30 || values[4] > 300) { setError('Vérifie les valeurs saisies et les limites autorisées.'); return; }
    if (profile && calculateBmi(values[4], profile.heightCm) < 18.5) { setError('Le poids cible donnerait un IMC inférieur à 18,5. Choisis une valeur plus élevée.'); return; }
    setSaving(true);
    setError('');
    try {
      await updateProfileGoals({ dailyKcal: Math.round(values[0]), carbsG: Math.round(values[1]), proteinG: Math.round(values[2]), fatG: Math.round(values[3]), targetWeightKg: Math.round(values[4] * 10) / 10 });
      navigate('/profil');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Impossible d’enregistrer les objectifs.');
    } finally {
      setSaving(false);
    }
  };
  return <MobileShell className="px-5 py-6 gap-4"><HeaderBar title="Modifier les objectifs" /><form onSubmit={save} className="flex flex-col gap-4">
    {[{ label: 'Objectif calorique', unit: 'kcal', value: kcal, set: setKcal, min: minKcal, max: 5000, step: 50 }, { label: 'Glucides', unit: 'g', value: carbs, set: setCarbs, min: 50, max: 400, step: 5 }, { label: 'Protéines', unit: 'g', value: protein, set: setProtein, min: 50, max: 250, step: 5 }, { label: 'Lipides', unit: 'g', value: fat, set: setFat, min: 20, max: 150, step: 5 }].map((item) => <section key={item.label} className={cardClass + ' flex flex-col gap-3'}><div className="flex items-center justify-between"><label htmlFor={item.label} className="text-title-md text-ink">{item.label}</label><span className="text-label-md text-ink-muted">{item.unit}</span></div><input id={item.label} type="number" min={item.min} max={item.max} step={item.step} value={item.value} onChange={(e) => item.set(e.target.value)} className={fieldClass} /><input aria-label={item.label + ' slider'} type="range" min={item.min} max={item.max} step={item.step} value={Math.min(item.max, Math.max(item.min, Number(item.value) || item.min))} onChange={(e) => item.set(e.target.value)} className="w-full accent-[#2FBF71]" /></section>)}
    <section className={cardClass}><label className="text-title-md text-ink">Poids cible (kg)</label><input type="number" min="30" max="300" step="0.1" value={target} onChange={(e) => setTarget(e.target.value)} className={fieldClass + ' mt-2'} /></section>
    {error && <p role="alert" className="text-label-md text-error">{error}</p>}
    <button type="submit" disabled={saving} className="w-full min-h-[52px] rounded-full bg-primary text-on-primary text-label-lg">{saving ? 'Enregistrement…' : 'Enregistrer les objectifs'}</button>
  </form></MobileShell>;
}

export function SettingsScreen() {
  const navigate = useNavigate();
  const { mode, setMode } = useTheme();
  const { deleteAccount } = useAppState();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  return <MobileShell className="px-5 py-6 gap-4"><HeaderBar title="Paramètres" />
    <section className={cardClass + ' flex flex-col gap-3'}><h2 className="text-title-lg text-ink">Préférences</h2><div className="flex items-center justify-between"><div><p className="text-title-md text-ink">Unités</p><p className="text-label-md text-ink-muted">Kilogrammes (kg) et centimètres (cm)</p></div><span className="text-label-md text-ink-muted">kg / cm</span></div><div className="flex items-center justify-between"><div><p className="text-title-md text-ink">Langue</p><p className="text-label-md text-ink-muted">Langue de l’application</p></div><span className="text-label-md text-ink-muted">Français</span></div><div className="flex flex-col gap-2"><p className="text-title-md text-ink">Apparence</p><div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-surface-low">{([{ value: 'light', label: 'Clair', icon: Sun }, { value: 'dark', label: 'Sombre', icon: Moon }, { value: 'auto', label: 'Auto', icon: Monitor }] as const).map((item) => <button key={item.value} type="button" onClick={() => setMode(item.value as ThemeMode)} className={`min-h-12 rounded-full flex flex-col items-center justify-center gap-0.5 text-label-sm ${mode === item.value ? 'bg-surface shadow-sm text-ink' : 'text-ink-muted'}`}><item.icon className="w-4 h-4" />{item.label}</button>)}</div></div></section>
    <section className={cardClass + ' flex flex-col gap-1'}><h2 className="text-title-lg text-ink mb-1">Informations et confidentialité</h2><button type="button" onClick={() => navigate('/confidentialite')} className="min-h-12 flex items-center justify-between text-left"><span className="text-title-md text-ink">Confidentialité</span><ChevronRight className="w-4 h-4 text-ink-muted" /></button><button type="button" onClick={() => setAboutOpen(true)} className="min-h-12 flex items-center justify-between text-left"><span className="text-title-md text-ink">À propos de CalRepas</span><ChevronRight className="w-4 h-4 text-ink-muted" /></button><button type="button" onClick={() => navigate('/abonnement')} className="min-h-12 flex items-center justify-between text-left"><span className="text-title-md text-ink">Gérer mon abonnement</span><ChevronRight className="w-4 h-4 text-ink-muted" /></button></section>
    <section className={cardClass}><button type="button" onClick={() => navigate('/suppression-compte')} className="min-h-11 text-left text-title-md text-ink underline">Procédure publique de suppression du compte</button></section>
    <section className={cardClass + ' flex flex-col gap-2'}><h2 className="text-title-lg text-error">Zone sensible</h2><p className="text-body-md text-ink-muted">La suppression efface ton compte et les données associées dans CalRepas. Elle ne résilie pas un abonnement Google Play actif.</p>{deleteError && <p role="alert" className="text-label-md text-error">{deleteError}</p>}<PageButton danger onClick={() => { setDeleteError(null); setDeleteOpen(true); }}><Trash2 className="w-4 h-4" />Supprimer mon compte</PageButton></section>
    <ConfirmModal open={deleteOpen} danger title="Supprimer définitivement ton compte ?" description="Cette action supprime ton profil, tes repas, tes photos, tes aliments et tes suivis. Elle est irréversible et ne résilie pas un abonnement Google Play." confirmLabel={deleting ? "Suppression…" : "Supprimer mon compte"} onConfirm={async () => { if (deleting) return; setDeleting(true); setDeleteError(null); try { await deleteAccount(); navigate('/bienvenue', { replace: true }); } catch (error) { setDeleteError(error instanceof Error ? error.message : 'Impossible de supprimer le compte.'); setDeleteOpen(false); } finally { setDeleting(false); } }} onCancel={() => { if (!deleting) setDeleteOpen(false); }} />
    {aboutOpen && <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"><div className={cardClass + ' w-full max-w-[390px] flex flex-col gap-3'}><div className="flex items-center justify-between"><h2 className="text-headline-sm text-ink">À propos de CalRepas</h2><button type="button" onClick={() => setAboutOpen(false)} aria-label="Fermer"><X /></button></div><p className="text-body-md text-ink-muted">CalRepas aide à suivre les repas, les calories et les macronutriments.</p><p className="text-label-md text-ink-muted">Les valeurs nutritionnelles sont des estimations et ne remplacent pas un avis médical.</p><button type="button" onClick={() => setAboutOpen(false)} className="min-h-11 rounded-full bg-primary text-on-primary">Fermer</button></div></div>}
  </MobileShell>;
}

export function PrivacyScreen() {
  return <MobileShell className="px-5 py-6 gap-4"><HeaderBar title="Confidentialité" />
    <section className={cardClass + ' flex flex-col gap-3'}>
      <p className="text-label-md text-ink-muted">Informations sur les données — CalRepas</p>
      <h2 className="text-title-lg text-ink">Données du compte</h2>
      <p className="text-body-md text-ink-muted">Lorsque tu utilises un compte connecté, ton profil, tes repas, tes ingrédients, tes aliments, ton hydratation et ton historique de poids sont enregistrés dans Supabase et associés à ton identifiant utilisateur. Les règles de sécurité de la base limitent l’accès aux données de chaque compte.</p>
      <h2 className="text-title-lg text-ink">Photos et intelligence artificielle</h2>
      <p className="text-body-md text-ink-muted">Après ton consentement, la photo ou la description d’un repas est envoyée à la fonction serveur CalRepas, puis à Google Gemini pour produire une estimation. La clé Gemini reste sur le serveur et n’est pas intégrée au navigateur. Les portions et valeurs nutritionnelles sont des estimations que tu dois vérifier et corriger.</p>
      <h2 className="text-title-lg text-ink">Stockage des photos</h2>
      <p className="text-body-md text-ink-muted">Les photos enregistrées dans ton journal sont placées dans un bucket privé Supabase. L’application utilise des liens temporaires pour les afficher et des règles d’accès liées à ton compte.</p>
      <h2 className="text-title-lg text-ink">Services externes</h2>
      <p className="text-body-md text-ink-muted">L’authentification, la base de données et le stockage reposent sur Supabase. L’analyse IA repose sur Google Gemini. Les fonctions qui dépendent de ces services ne seront disponibles qu’après configuration et déploiement du projet correspondant.</p>
      <h2 className="text-title-lg text-ink">Suppression</h2>
      <p className="text-body-md text-ink-muted">Tu peux demander la suppression de ton compte depuis Profil → Paramètres. Cette action supprime les données du compte CalRepas et ses photos après le déploiement de la fonction serveur de suppression. Elle ne résilie pas automatiquement un abonnement Google Play.</p>
    </section>
  </MobileShell>;
}

export function PaywallScreen() {
  const navigate = useNavigate();
  return <MobileShell className="px-5 py-6 gap-4"><HeaderBar title="CalRepas+" />
    <section className={cardClass + ' flex flex-col items-center text-center gap-3 py-8'}><div className="w-16 h-16 rounded-full bg-accent-soft text-on-accent flex items-center justify-center"><Crown className="w-8 h-8" /></div><h2 className="text-headline-md text-ink">Passe à CalRepas+</h2><p className="text-body-md text-ink-muted">Découvre les offres premium lorsque les achats intégrés seront configurés.</p><div className="w-full rounded-xl bg-surface-low p-4 text-left"><p className="text-title-md text-ink">Abonnement indisponible</p><p className="text-label-md text-ink-muted mt-1">Les prix et les achats doivent être chargés depuis Google Play / RevenueCat. Aucun tarif fictif ni achat simulé n’est affiché.</p></div><div className="flex flex-wrap justify-center gap-4"><button type="button" onClick={() => navigate('/conditions')} className="text-label-md text-ink underline">Conditions d’utilisation</button><button type="button" onClick={() => navigate('/confidentialite')} className="text-label-md text-ink underline">Confidentialité</button></div></section>
    <PageButton onClick={() => navigate(-1)}><ArrowLeft className="w-4 h-4" />Retour</PageButton>
  </MobileShell>;
}

export function AccountDeletionPage() {
  return <MobileShell className="px-5 py-8 gap-4"><div className="flex items-center gap-2"><ShieldCheck className="w-7 h-7 text-ink" /><span className="text-headline-sm text-ink">CalRepas</span></div><h1 className="text-headline-lg-mobile text-ink">Suppression de compte et des données</h1><section className={cardClass + ' flex flex-col gap-3'}><p className="text-body-md text-ink-muted">La suppression du compte est exécutée par une fonction serveur authentifiée. Elle supprime les données associées dans CalRepas ainsi que les photos du compte.</p><h2 className="text-title-lg text-ink">Depuis l’application</h2><p className="text-body-md text-ink-muted">Ouvre Profil → Paramètres → Supprimer mon compte, puis confirme la suppression définitive.</p><h2 className="text-title-lg text-ink">Données concernées</h2><p className="text-body-md text-ink-muted">Le profil, les repas, les ingrédients, les aliments, les historiques d’hydratation et de poids, les événements d’utilisation IA et les photos associées au compte sont supprimés.</p><h2 className="text-title-lg text-ink">Abonnements</h2><p className="text-body-md text-ink-muted">La suppression de ton compte CalRepas ne résilie pas automatiquement un abonnement Google Play. Celui-ci doit être annulé séparément dans Google Play.</p></section></MobileShell>;
}


export function TermsScreen() {
  return <MobileShell className="px-5 py-6 gap-4"><HeaderBar title="Conditions d’utilisation" />
    <section className={cardClass + ' flex flex-col gap-3'}>
      <p className="text-label-md text-ink-muted">Document provisoire — à valider juridiquement avant publication.</p>
      <h2 className="text-title-lg text-ink">Utilisation de l’application</h2>
      <p className="text-body-md text-ink-muted">CalRepas est un outil d’aide au suivi alimentaire et nutritionnel. Tu restes responsable des informations saisies et des décisions prises à partir des résultats affichés.</p>
      <h2 className="text-title-lg text-ink">Estimations nutritionnelles</h2>
      <p className="text-body-md text-ink-muted">Les calories et macronutriments peuvent être approximatifs. Ils ne constituent pas un diagnostic, une prescription ni un avis médical. Consulte un professionnel de santé pour toute question médicale ou nutritionnelle adaptée à ta situation.</p>
      <h2 className="text-title-lg text-ink">Disponibilité des fonctionnalités</h2>
      <p className="text-body-md text-ink-muted">Certaines fonctionnalités présentées dans l’interface, notamment l’analyse IA, la synchronisation serveur et les abonnements, ne sont pas encore activées dans cette version de démonstration.</p>
      <h2 className="text-title-lg text-ink">Données personnelles</h2>
      <p className="text-body-md text-ink-muted">Consulte la politique de confidentialité pour comprendre le stockage des données dans la version actuelle et les traitements qui seront activés ultérieurement.</p>
    </section>
  </MobileShell>;
}
