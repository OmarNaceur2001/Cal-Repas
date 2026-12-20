import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { type SupabaseClient, type User } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { toLocalDateKey } from '../lib/date';
import { calculateDailyPlan } from '../lib/nutrition';
import type {
  FoodItem,
  Meal,
  MealItem,
  MealType,
  OnboardingDraft,
  UserProfile,
  WeightEntry,
} from '../types/calrepas';

export interface DraftScanMeal {
  name: string;
  mealType: MealType;
  portions: number;
  photoUrl?: string;
  items: MealItem[];
  source: 'photo' | 'barcode' | 'describe' | 'food';
  isFavorite?: boolean;
}

interface PersistedState {
  isAuthenticated: boolean;
  onboardingDraft: OnboardingDraft;
  profile: UserProfile | null;
  meals: Meal[];
  foods: FoodItem[];
  waterLogs: Record<string, number>;
  weightLogs: WeightEntry[];
  aiConsentAccepted: boolean;
}

const STORAGE_KEY = 'calrepas_phase1_state_v1';
const ACTIVE_USER_KEY = 'calrepas_active_user_id';

const DEFAULT_ONBOARDING: OnboardingDraft = {
  firstName: '',
  sex: 'female',
  age: '',
  heightCm: '',
  currentWeightKg: '',
  targetWeightKg: '',
  activityLevel: 'moderate',
  goal: 'lose',
};

const EMPTY_STATE: PersistedState = {
  isAuthenticated: false,
  onboardingDraft: DEFAULT_ONBOARDING,
  profile: null,
  meals: [],
  foods: [],
  waterLogs: {},
  weightLogs: [],
  aiConsentAccepted: false,
};

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...EMPTY_STATE,
      ...parsed,
      // A cached boolean is not proof of authentication. Supabase must restore the session.
      isAuthenticated: false,
      profile: null,
      onboardingDraft: {
        ...DEFAULT_ONBOARDING,
        ...(parsed.onboardingDraft ?? {}),
      },
    };
  } catch {
    return EMPTY_STATE;
  }
}

interface AppStateContextValue {
  state: PersistedState;
  draftScanMeal: DraftScanMeal | null;
  pendingScanPhoto: string | null;
  setPendingScanPhoto: (url: string | null) => void;
  setDraftScanMeal: (meal: DraftScanMeal | null) => void;
  updateOnboarding: (patch: Partial<OnboardingDraft>) => void;
  authReady: boolean;
  authError: string | null;
  authenticateWithPassword: (params: { email: string; password: string; isSignUp: boolean }) => Promise<{ needsEmailConfirmation: boolean }>;
  signInWithGoogle: () => Promise<void>;
  saveOnboardingProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateProfileGoals: (patch: Partial<Pick<UserProfile, 'dailyKcal' | 'carbsG' | 'proteinG' | 'fatG' | 'targetWeightKg'>>) => Promise<void>;
  acceptAiConsent: () => void;
  saveDraftMealToJournal: (meal: DraftScanMeal, dateKey?: string) => Promise<Meal>;
  updateMeal: (meal: Meal) => Promise<void>;
  deleteMeal: (mealId: string) => Promise<void>;
  toggleMealFavorite: (mealId: string) => Promise<void>;
  saveFood: (food: Omit<FoodItem, 'id'> & { id?: string }) => Promise<FoodItem>;
  deleteFood: (foodId: string) => Promise<void>;
  toggleFoodFavorite: (foodId: string) => Promise<void>;
  logFoodToJournal: (food: FoodItem, portions: number, mealType: MealType, dateKey?: string) => Promise<Meal>;
  saveWaterForDate: (dateKey: string, ml: number) => Promise<void>;
  addWeightEntry: (weightKg: number, dateKey?: string) => Promise<void>;
}

function isCompleteOnboarding(value: unknown): value is OnboardingDraft & {
  age: number;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
} {
  if (!value || typeof value !== 'object') return false;
  const draft = value as Partial<OnboardingDraft>;
  return (
    typeof draft.firstName === 'string' &&
    (draft.sex === 'female' || draft.sex === 'male') &&
    typeof draft.age === 'number' && Number.isInteger(draft.age) && draft.age >= 18 && draft.age <= 120 &&
    typeof draft.heightCm === 'number' && draft.heightCm >= 100 && draft.heightCm <= 250 &&
    typeof draft.currentWeightKg === 'number' && draft.currentWeightKg >= 30 && draft.currentWeightKg <= 300 &&
    typeof draft.targetWeightKg === 'number' && draft.targetWeightKg >= 30 && draft.targetWeightKg <= 300 &&
    ['sedentary', 'light', 'moderate', 'very_active'].includes(String(draft.activityLevel)) &&
    ['lose', 'maintain', 'gain'].includes(String(draft.goal))
  );
}

function profileFromRow(row: Record<string, unknown>): UserProfile {
  return {
    firstName: String(row.first_name ?? ''),
    email: String(row.email ?? ''),
    sex: row.sex === 'male' ? 'male' : 'female',
    age: Number(row.age),
    heightCm: Number(row.height_cm),
    currentWeightKg: Number(row.current_weight_kg),
    targetWeightKg: Number(row.target_weight_kg),
    activityLevel: row.activity_level as UserProfile['activityLevel'],
    goal: row.goal as UserProfile['goal'],
    dailyKcal: Number(row.daily_kcal),
    carbsG: Number(row.carbs_g),
    proteinG: Number(row.protein_g),
    fatG: Number(row.fat_g),
    waterGoalMl: Number(row.water_goal_ml ?? 2000),
  };
}

async function loadOrCreateProfile(
  client: SupabaseClient,
  user: User,
  localDraft: OnboardingDraft,
): Promise<UserProfile | null> {
  const { data: existing, error: readError } = await client
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (readError) throw readError;
  if (existing) return profileFromRow(existing as Record<string, unknown>);

  const metadataDraft = user.user_metadata?.onboarding as unknown;
  const draft = isCompleteOnboarding(localDraft)
    ? localDraft
    : isCompleteOnboarding(metadataDraft)
      ? metadataDraft
      : null;
  if (!draft) return null;

  const plan = calculateDailyPlan({
    sex: draft.sex,
    age: draft.age,
    heightCm: draft.heightCm,
    currentWeightKg: draft.currentWeightKg,
    targetWeightKg: draft.targetWeightKg,
    activityLevel: draft.activityLevel,
    goal: draft.goal,
  });

  const profileRow = {
    id: user.id,
    email: user.email ?? '',
    first_name: draft.firstName.trim() || (user.email ?? '').split('@')[0] || 'Utilisateur',
    sex: draft.sex,
    age: draft.age,
    height_cm: draft.heightCm,
    current_weight_kg: draft.currentWeightKg,
    target_weight_kg: draft.targetWeightKg,
    activity_level: draft.activityLevel,
    goal: draft.goal,
    daily_kcal: plan.dailyKcal,
    carbs_g: plan.carbsG,
    protein_g: plan.proteinG,
    fat_g: plan.fatG,
    water_goal_ml: 2000,
  };

  const { data: created, error: createError } = await client
    .from('profiles')
    .upsert(profileRow, { onConflict: 'id' })
    .select('*')
    .single();

  if (createError) throw createError;

  const { error: weightError } = await client.from('weight_logs').upsert(
    {
      user_id: user.id,
      log_date: toLocalDateKey(),
      weight_kg: draft.currentWeightKg,
    },
    { onConflict: 'user_id,log_date' },
  );
  if (weightError) throw weightError;

  return profileFromRow(created as Record<string, unknown>);
}

type RemoteCollections = Pick<PersistedState, 'meals' | 'foods' | 'waterLogs' | 'weightLogs'>;

async function getSignedPhotoUrl(client: SupabaseClient, path: unknown): Promise<string | undefined> {
  if (typeof path !== 'string' || !path) return undefined;
  const { data, error } = await client.storage.from('meal-photos').createSignedUrl(path, 60 * 60);
  if (error) return undefined;
  return data.signedUrl;
}

function mealItemFromRow(row: Record<string, unknown>): MealItem {
  return {
    id: String(row.id),
    name: String(row.name),
    grams: Number(row.grams),
    count: Math.max(1, Number(row.count ?? 1) || 1),
    per100g: {
      kcal: Number(row.kcal_per_100g),
      carbs: Number(row.carbs_per_100g),
      protein: Number(row.protein_per_100g),
      fat: Number(row.fat_per_100g),
    },
  };
}

async function loadRemoteCollections(client: SupabaseClient, userId: string): Promise<RemoteCollections> {
  const [mealsResult, foodsResult, waterResult, weightResult] = await Promise.all([
    client.from('meals').select('*, items:meal_items(*)').eq('user_id', userId).order('meal_date', { ascending: false }),
    client.from('foods').select('*, ingredients:recipe_items(*)').eq('user_id', userId).order('created_at', { ascending: false }),
    client.from('water_logs').select('log_date, consumed_ml').eq('user_id', userId),
    client.from('weight_logs').select('id, log_date, weight_kg').eq('user_id', userId).order('log_date', { ascending: true }),
  ]);

  for (const result of [mealsResult, foodsResult, waterResult, weightResult]) {
    if (result.error) throw result.error;
  }

  const mealRows = (mealsResult.data ?? []) as Array<Record<string, unknown>>;
  const meals = await Promise.all(mealRows.map(async (row) => ({
    id: String(row.id),
    name: String(row.name),
    mealType: row.meal_type as MealType,
    date: String(row.meal_date),
    time: String(row.meal_time).slice(0, 5),
    portions: Number(row.portions),
    photoUrl: await getSignedPhotoUrl(client, row.photo_path),
    items: ((row.items ?? []) as Array<Record<string, unknown>>).map(mealItemFromRow),
    source: row.source as Meal['source'],
    isFavorite: Boolean(row.is_favorite),
  })));

  const foodRows = (foodsResult.data ?? []) as Array<Record<string, unknown>>;
  const foods = await Promise.all(foodRows.map(async (row) => ({
    id: String(row.id),
    name: String(row.name),
    isRecipe: Boolean(row.is_recipe),
    servingLabel: String(row.serving_label),
    servingGrams: Number(row.serving_grams),
    photoUrl: await getSignedPhotoUrl(client, row.photo_path),
    kcal: Number(row.kcal),
    carbsG: Number(row.carbs_g),
    proteinG: Number(row.protein_g),
    fatG: Number(row.fat_g),
    isFavorite: Boolean(row.is_favorite),
    ingredients: ((row.ingredients ?? []) as Array<Record<string, unknown>>).map(mealItemFromRow),
  })));

  const waterLogs: Record<string, number> = {};
  for (const row of (waterResult.data ?? []) as Array<Record<string, unknown>>) {
    waterLogs[String(row.log_date)] = Number(row.consumed_ml);
  }

  const weightLogs: WeightEntry[] = ((weightResult.data ?? []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id),
    date: String(row.log_date),
    weightKg: Number(row.weight_kg),
  }));

  return { meals, foods, waterLogs, weightLogs };
}

async function requireCurrentUser(client: SupabaseClient): Promise<User> {
  const { data, error } = await client.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error('Connecte-toi pour enregistrer tes données.');
  return data.user;
}

async function uploadMealPhoto(client: SupabaseClient, userId: string, dataUrl?: string): Promise<string | null> {
  if (!dataUrl?.startsWith('data:image/')) return null;
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(blob.type)) {
    throw new Error('Format de photo non pris en charge.');
  }
  const extension = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await client.storage.from('meal-photos').upload(path, blob, {
    contentType: blob.type,
    upsert: false,
  });
  if (error) throw error;
  return path;
}

function mealItemToRow(item: MealItem, mealId: string, userId: string) {
  return {
    id: item.id,
    meal_id: mealId,
    user_id: userId,
    name: item.name,
    grams: item.grams,
    count: Math.max(1, Math.floor(item.count ?? 1)),
    kcal_per_100g: item.per100g.kcal,
    carbs_per_100g: item.per100g.carbs,
    protein_per_100g: item.per100g.protein,
    fat_per_100g: item.per100g.fat,
  };
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [draftScanMeal, setDraftScanMeal] = useState<DraftScanMeal | null>(null);
  const [pendingScanPhoto, setPendingScanPhoto] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const stateRef = useRef(state);
  const mealWriteQueueRef = useRef<Record<string, Promise<void>>>({});
  stateRef.current = state;

  const applyAuthenticatedUser = async (user: User | null) => {
    if (!user) {
      // Never leave a previous account's cached records visible after the session expires.
      setState((prev) => ({
        ...EMPTY_STATE,
        onboardingDraft: prev.onboardingDraft,
      }));
      localStorage.removeItem(ACTIVE_USER_KEY);
      setAuthReady(true);
      return;
    }

    try {
      const client = getSupabaseClient();
      const profile = await loadOrCreateProfile(client, user, stateRef.current.onboardingDraft);
      const collections = await loadRemoteCollections(client, user.id);
      const previousUserId = localStorage.getItem(ACTIVE_USER_KEY);
      if (previousUserId !== user.id) {
        // Local demo data is not attributable to the new account. Clear it rather than leak it,
        // while retaining the onboarding draft needed to complete a new account profile.
        setState({
          ...EMPTY_STATE,
          isAuthenticated: true,
          profile,
          ...collections,
          onboardingDraft: stateRef.current.onboardingDraft,
          aiConsentAccepted: stateRef.current.aiConsentAccepted,
        });
      } else {
        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          profile,
          ...collections,
        }));
      }
      localStorage.setItem(ACTIVE_USER_KEY, user.id);
      setAuthError(null);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Impossible de charger le profil Supabase.');
      setState((prev) => ({ ...prev, isAuthenticated: true, profile: null }));
    } finally {
      setAuthReady(true);
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setState((prev) => ({ ...prev, isAuthenticated: false, profile: null }));
      setAuthError('Supabase non configuré : vérifie app/.env.local puis redémarre Vite.');
      setAuthReady(true);
      return;
    }

    const client = getSupabaseClient();
    let active = true;
    const { data: authListener } = client.auth.onAuthStateChange((_event, session) => {
      queueMicrotask(() => {
        if (active) void applyAuthenticatedUser(session?.user ?? null);
      });
    });

    void client.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAuthError(error.message);
      return applyAuthenticatedUser(data.session?.user ?? null);
    }).catch((error: unknown) => {
      if (!active) return;
      setAuthError(error instanceof Error ? error.message : 'Impossible de restaurer la session.');
      setAuthReady(true);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);


  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const authenticateWithPassword = async ({
    email,
    password,
    isSignUp,
  }: {
    email: string;
    password: string;
    isSignUp: boolean;
  }): Promise<{ needsEmailConfirmation: boolean }> => {
    const client = getSupabaseClient();

    if (isSignUp) {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { data: { onboarding: stateRef.current.onboardingDraft } },
      });
      if (error) throw error;
      if (data.session && data.user) await applyAuthenticatedUser(data.user);
      return { needsEmailConfirmation: !data.session };
    }

    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (data.user) await applyAuthenticatedUser(data.user);
    return { needsEmailConfirmation: false };
  };

  const signInWithGoogle = async () => {
    const client = getSupabaseClient();
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) throw error;
  };

  const saveOnboardingProfile = async () => {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.getUser();
    if (error) throw error;
    if (!data.user) throw new Error('Connecte-toi avant d’enregistrer ton profil.');
    const profile = await loadOrCreateProfile(client, data.user, stateRef.current.onboardingDraft);
    if (!profile) throw new Error('Complète toutes les informations du profil avant de continuer.');
    setState((prev) => ({ ...prev, isAuthenticated: true, profile }));
  };

  const updateOnboarding = (patch: Partial<OnboardingDraft>) => {
    setState((prev) => ({
      ...prev,
      onboardingDraft: { ...prev.onboardingDraft, ...patch },
    }));
  };

  const signOut = async () => {
    const client = getSupabaseClient();
    const { error } = await client.auth.signOut();
    if (error) throw error;
    localStorage.removeItem(ACTIVE_USER_KEY);
    localStorage.removeItem(STORAGE_KEY);
    setDraftScanMeal(null);
    setPendingScanPhoto(null);
    setState(EMPTY_STATE);
  };

  const deleteAccount = async (): Promise<void> => {
    const client = getSupabaseClient();
    const { error } = await client.functions.invoke('delete-account', { body: {} });
    if (error) throw error;
    await client.auth.signOut({ scope: 'local' });
    localStorage.removeItem(ACTIVE_USER_KEY);
    localStorage.removeItem(STORAGE_KEY);
    setDraftScanMeal(null);
    setPendingScanPhoto(null);
    setState(EMPTY_STATE);
  };

  const updateProfileGoals = async (
    patch: Partial<Pick<UserProfile, 'dailyKcal' | 'carbsG' | 'proteinG' | 'fatG' | 'targetWeightKg'>>,
  ) => {
    const client = getSupabaseClient();
    const user = await requireCurrentUser(client);
    const payload: Record<string, number> = {};
    if (patch.dailyKcal !== undefined) payload.daily_kcal = patch.dailyKcal;
    if (patch.carbsG !== undefined) payload.carbs_g = patch.carbsG;
    if (patch.proteinG !== undefined) payload.protein_g = patch.proteinG;
    if (patch.fatG !== undefined) payload.fat_g = patch.fatG;
    if (patch.targetWeightKg !== undefined) payload.target_weight_kg = patch.targetWeightKg;
    const { error } = await client.from('profiles').update(payload).eq('id', user.id);
    if (error) throw error;
    setState((prev) => ({
      ...prev,
      profile: prev.profile ? { ...prev.profile, ...patch } : prev.profile,
    }));
  };

  const acceptAiConsent = () => {
    setState((prev) => ({ ...prev, aiConsentAccepted: true }));
  };

  const saveDraftMealToJournal = async (
    draft: DraftScanMeal,
    dateKey = toLocalDateKey(),
  ): Promise<Meal> => {
    if (draft.items.length === 0) throw new Error('Ajoute au moins un ingrédient avant d’enregistrer ce repas.');
    const client = getSupabaseClient();
    const user = await requireCurrentUser(client);
    const photoPath = await uploadMealPhoto(client, user.id, draft.photoUrl);
    const now = new Date();
    const mealRow = {
      user_id: user.id,
      name: draft.name.trim() || 'Repas sans titre',
      meal_type: draft.mealType,
      meal_date: dateKey,
      meal_time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`,
      portions: draft.portions,
      photo_path: photoPath,
      source: draft.source,
      is_favorite: Boolean(draft.isFavorite),
    };

    const { data: inserted, error: insertError } = await client.from('meals').insert(mealRow).select('*').single();
    if (insertError) {
      if (photoPath) await client.storage.from('meal-photos').remove([photoPath]);
      throw insertError;
    }

    const itemRows = draft.items.map((item) => mealItemToRow(item, inserted.id, user.id));
    const { error: itemsError } = await client.from('meal_items').insert(itemRows);
    if (itemsError) {
      await client.from('meals').delete().eq('id', inserted.id).eq('user_id', user.id);
      if (photoPath) await client.storage.from('meal-photos').remove([photoPath]);
      throw itemsError;
    }

    const photoUrl = await getSignedPhotoUrl(client, photoPath);
    const saved: Meal = {
      id: inserted.id,
      name: inserted.name,
      mealType: inserted.meal_type,
      date: inserted.meal_date,
      time: String(inserted.meal_time).slice(0, 5),
      portions: Number(inserted.portions),
      photoUrl,
      items: draft.items,
      source: inserted.source,
      isFavorite: Boolean(inserted.is_favorite),
    };
    setState((prev) => ({ ...prev, meals: [saved, ...prev.meals] }));
    return saved;
  };

  const updateMeal = async (updated: Meal): Promise<void> => {
    const previousMeal = stateRef.current.meals.find((meal) => meal.id === updated.id);
    // Keep the editor responsive while serializing writes for the same meal.
    setState((prev) => ({
      ...prev,
      meals: prev.meals.map((meal) => meal.id === updated.id ? updated : meal),
    }));

    const previousWrite = mealWriteQueueRef.current[updated.id] ?? Promise.resolve();
    const nextWrite = previousWrite.catch(() => undefined).then(async () => {
      const client = getSupabaseClient();
      const user = await requireCurrentUser(client);
      const { error: mealError } = await client.from('meals').update({
        name: updated.name,
        meal_type: updated.mealType,
        meal_date: updated.date,
        portions: updated.portions,
        is_favorite: Boolean(updated.isFavorite),
      }).eq('id', updated.id).eq('user_id', user.id);
      if (mealError) throw mealError;

      const { error: removeItemsError } = await client.from('meal_items')
        .delete().eq('meal_id', updated.id).eq('user_id', user.id);
      if (removeItemsError) throw removeItemsError;
      if (updated.items.length > 0) {
        const { error: insertItemsError } = await client.from('meal_items')
          .insert(updated.items.map((item) => mealItemToRow(item, updated.id, user.id)));
        if (insertItemsError) throw insertItemsError;
      }
    });
    mealWriteQueueRef.current[updated.id] = nextWrite;

    try {
      await nextWrite;
    } catch (error) {
      // Do not overwrite a newer keystroke with an older failed write.
      setState((prev) => ({
        ...prev,
        meals: prev.meals.map((meal) =>
          meal.id === updated.id && meal === updated && previousMeal ? previousMeal : meal,
        ),
      }));
      throw error;
    } finally {
      if (mealWriteQueueRef.current[updated.id] === nextWrite) {
        delete mealWriteQueueRef.current[updated.id];
      }
    }
  };

  const deleteMeal = async (mealId: string): Promise<void> => {
    const client = getSupabaseClient();
    const user = await requireCurrentUser(client);
    const meal = stateRef.current.meals.find((item) => item.id === mealId);
    const { data: row, error: readError } = await client.from('meals')
      .select('photo_path').eq('id', mealId).eq('user_id', user.id).maybeSingle();
    if (readError) throw readError;
    const { error } = await client.from('meals').delete().eq('id', mealId).eq('user_id', user.id);
    if (error) throw error;
    if (row?.photo_path) await client.storage.from('meal-photos').remove([String(row.photo_path)]);
    setState((prev) => ({ ...prev, meals: prev.meals.filter((item) => item.id !== mealId) }));
    void meal;
  };

  const toggleMealFavorite = async (mealId: string): Promise<void> => {
    const meal = stateRef.current.meals.find((item) => item.id === mealId);
    if (!meal) return;
    const next = !meal.isFavorite;
    const client = getSupabaseClient();
    const user = await requireCurrentUser(client);
    const { error } = await client.from('meals').update({ is_favorite: next })
      .eq('id', mealId).eq('user_id', user.id);
    if (error) throw error;
    setState((prev) => ({
      ...prev,
      meals: prev.meals.map((item) => item.id === mealId ? { ...item, isFavorite: next } : item),
    }));
  };

  const saveFood = async (input: Omit<FoodItem, 'id'> & { id?: string }): Promise<FoodItem> => {
    const client = getSupabaseClient();
    const user = await requireCurrentUser(client);
    const foodId = input.id ?? crypto.randomUUID();
    const existing = Boolean(input.id);
    const row = {
      id: foodId,
      user_id: user.id,
      name: input.name,
      is_recipe: input.isRecipe,
      serving_label: input.servingLabel,
      serving_grams: input.servingGrams,
      kcal: input.kcal,
      carbs_g: input.carbsG,
      protein_g: input.proteinG,
      fat_g: input.fatG,
      is_favorite: Boolean(input.isFavorite),
    };
    const { error } = await client.from('foods').upsert(row, { onConflict: 'id' });
    if (error) throw error;

    const { error: clearError } = await client.from('recipe_items')
      .delete().eq('recipe_id', foodId).eq('user_id', user.id);
    if (clearError) throw clearError;
    if (input.isRecipe && input.ingredients?.length) {
      const recipeRows = input.ingredients.map((item) => ({
        id: item.id,
        recipe_id: foodId,
        user_id: user.id,
        name: item.name,
        grams: item.grams,
        count: Math.max(1, Math.floor(item.count ?? 1)),
        kcal_per_100g: item.per100g.kcal,
        carbs_per_100g: item.per100g.carbs,
        protein_per_100g: item.per100g.protein,
        fat_per_100g: item.per100g.fat,
      }));
      const { error: ingredientsError } = await client.from('recipe_items').insert(recipeRows);
      if (ingredientsError) throw ingredientsError;
    }

    const saved: FoodItem = { ...input, id: foodId };
    setState((prev) => ({
      ...prev,
      foods: existing
        ? prev.foods.map((food) => food.id === foodId ? saved : food)
        : [saved, ...prev.foods],
    }));
    return saved;
  };

  const deleteFood = async (foodId: string): Promise<void> => {
    const client = getSupabaseClient();
    const user = await requireCurrentUser(client);
    const { error } = await client.from('foods').delete().eq('id', foodId).eq('user_id', user.id);
    if (error) throw error;
    setState((prev) => ({ ...prev, foods: prev.foods.filter((food) => food.id !== foodId) }));
  };

  const toggleFoodFavorite = async (foodId: string): Promise<void> => {
    const food = stateRef.current.foods.find((item) => item.id === foodId);
    if (!food) return;
    const next = !food.isFavorite;
    const client = getSupabaseClient();
    const user = await requireCurrentUser(client);
    const { error } = await client.from('foods').update({ is_favorite: next })
      .eq('id', foodId).eq('user_id', user.id);
    if (error) throw error;
    setState((prev) => ({
      ...prev,
      foods: prev.foods.map((item) => item.id === foodId ? { ...item, isFavorite: next } : item),
    }));
  };

  const logFoodToJournal = async (
    food: FoodItem,
    portions: number,
    mealType: MealType,
    dateKey = toLocalDateKey(),
  ): Promise<Meal> => {
    const factor = 100 / Math.max(1, food.servingGrams);
    const items: MealItem[] =
      food.isRecipe && food.ingredients && food.ingredients.length > 0
        ? food.ingredients.map((ing) => ({ ...ing, id: crypto.randomUUID() }))
        : [{
            id: crypto.randomUUID(),
            name: food.name,
            grams: food.servingGrams,
            per100g: {
              kcal: Math.round(food.kcal * factor),
              carbs: Math.round(food.carbsG * factor * 10) / 10,
              protein: Math.round(food.proteinG * factor * 10) / 10,
              fat: Math.round(food.fatG * factor * 10) / 10,
            },
          }];
    return saveDraftMealToJournal({
      name: food.name,
      mealType,
      portions,
      photoUrl: food.photoUrl,
      items,
      source: 'food',
    }, dateKey);
  };

  const saveWaterForDate = async (dateKey: string, ml: number): Promise<void> => {
    const client = getSupabaseClient();
    const user = await requireCurrentUser(client);
    const amount = Math.max(0, Math.min(20000, Math.round(ml)));
    const { error } = await client.from('water_logs').upsert({
      user_id: user.id,
      log_date: dateKey,
      consumed_ml: amount,
    }, { onConflict: 'user_id,log_date' });
    if (error) throw error;
    setState((prev) => ({ ...prev, waterLogs: { ...prev.waterLogs, [dateKey]: amount } }));
  };

  const addWeightEntry = async (weightKg: number, dateKey = toLocalDateKey()): Promise<void> => {
    const client = getSupabaseClient();
    const user = await requireCurrentUser(client);
    const amount = Math.round(weightKg * 10) / 10;
    const { error } = await client.from('weight_logs').upsert({
      user_id: user.id,
      log_date: dateKey,
      weight_kg: amount,
    }, { onConflict: 'user_id,log_date' });
    if (error) throw error;

    const isToday = dateKey === toLocalDateKey();
    if (isToday) {
      const { error: profileError } = await client.from('profiles')
        .update({ current_weight_kg: amount }).eq('id', user.id);
      if (profileError) throw profileError;
    }
    setState((prev) => {
      const filtered = prev.weightLogs.filter((entry) => entry.date !== dateKey);
      const nextLogs = [...filtered, { id: `${user.id}-${dateKey}`, date: dateKey, weightKg: amount }]
        .sort((a, b) => a.date.localeCompare(b.date));
      return {
        ...prev,
        weightLogs: nextLogs,
        profile: isToday && prev.profile ? { ...prev.profile, currentWeightKg: amount } : prev.profile,
      };
    });
  };

  const value = useMemo<AppStateContextValue>(
    () => ({
      state,
      draftScanMeal,
      pendingScanPhoto,
      setPendingScanPhoto,
      setDraftScanMeal,
      updateOnboarding,
      authReady,
      authError,
      authenticateWithPassword,
      signInWithGoogle,
      saveOnboardingProfile,
      signOut,
      deleteAccount,
      updateProfileGoals,
      acceptAiConsent,
      saveDraftMealToJournal,
      updateMeal,
      deleteMeal,
      toggleMealFavorite,
      saveFood,
      deleteFood,
      toggleFoodFavorite,
      logFoodToJournal,
      saveWaterForDate,
      addWeightEntry,
    }),
    [state, draftScanMeal, pendingScanPhoto, authReady, authError],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
