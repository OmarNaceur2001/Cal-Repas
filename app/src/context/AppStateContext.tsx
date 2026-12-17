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
  deleteAccount: () => void;
  updateProfileGoals: (patch: Partial<Pick<UserProfile, 'dailyKcal' | 'carbsG' | 'proteinG' | 'fatG' | 'targetWeightKg'>>) => void;
  acceptAiConsent: () => void;
  saveDraftMealToJournal: (meal: DraftScanMeal, dateKey?: string) => Meal;
  updateMeal: (meal: Meal) => void;
  deleteMeal: (mealId: string) => void;
  toggleMealFavorite: (mealId: string) => void;
  saveFood: (food: Omit<FoodItem, 'id'> & { id?: string }) => FoodItem;
  deleteFood: (foodId: string) => void;
  toggleFoodFavorite: (foodId: string) => void;
  logFoodToJournal: (food: FoodItem, portions: number, mealType: MealType, dateKey?: string) => Meal;
  saveWaterForDate: (dateKey: string, ml: number) => void;
  addWeightEntry: (weightKg: number, dateKey?: string) => void;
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

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [draftScanMeal, setDraftScanMeal] = useState<DraftScanMeal | null>(null);
  const [pendingScanPhoto, setPendingScanPhoto] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const applyAuthenticatedUser = async (user: User | null) => {
    if (!user) {
      setState((prev) => ({ ...prev, isAuthenticated: false, profile: null }));
      setAuthReady(true);
      return;
    }

    try {
      const client = getSupabaseClient();
      const profile = await loadOrCreateProfile(client, user, stateRef.current.onboardingDraft);
      const previousUserId = localStorage.getItem(ACTIVE_USER_KEY);
      if (previousUserId !== user.id) {
        // Local demo data is not attributable to the new account. Clear it rather than leak it,
        // while retaining the onboarding draft needed to complete a new account profile.
        setState({
          ...EMPTY_STATE,
          isAuthenticated: true,
          profile,
          onboardingDraft: stateRef.current.onboardingDraft,
          aiConsentAccepted: stateRef.current.aiConsentAccepted,
        });
      } else {
        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          profile,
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

  const deleteAccount = () => {
    setDraftScanMeal(null);
    setPendingScanPhoto(null);
    setState(EMPTY_STATE);
    localStorage.removeItem(STORAGE_KEY);
  };

  const updateProfileGoals = (
    patch: Partial<Pick<UserProfile, 'dailyKcal' | 'carbsG' | 'proteinG' | 'fatG' | 'targetWeightKg'>>,
  ) => {
    setState((prev) => {
      if (!prev.profile) return prev;
      return {
        ...prev,
        profile: { ...prev.profile, ...patch },
      };
    });
  };

  const acceptAiConsent = () => {
    setState((prev) => ({ ...prev, aiConsentAccepted: true }));
  };

  const saveDraftMealToJournal = (draft: DraftScanMeal, dateKey = toLocalDateKey()): Meal => {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const newMeal: Meal = {
      id: crypto.randomUUID(),
      name: draft.name.trim() || 'Repas sans titre',
      mealType: draft.mealType,
      date: dateKey,
      time,
      portions: draft.portions,
      photoUrl: draft.photoUrl,
      items: draft.items,
      source: draft.source,
      isFavorite: Boolean(draft.isFavorite),
    };
    setState((prev) => ({
      ...prev,
      meals: [newMeal, ...prev.meals],
    }));
    return newMeal;
  };

  const updateMeal = (updated: Meal) => {
    setState((prev) => ({
      ...prev,
      meals: prev.meals.map((m) => (m.id === updated.id ? updated : m)),
    }));
  };

  const deleteMeal = (mealId: string) => {
    setState((prev) => ({
      ...prev,
      meals: prev.meals.filter((m) => m.id !== mealId),
    }));
  };

  const toggleMealFavorite = (mealId: string) => {
    setState((prev) => ({
      ...prev,
      meals: prev.meals.map((m) => (m.id === mealId ? { ...m, isFavorite: !m.isFavorite } : m)),
    }));
  };

  const saveFood = (input: Omit<FoodItem, 'id'> & { id?: string }): FoodItem => {
    const item: FoodItem = {
      ...input,
      id: input.id ?? crypto.randomUUID(),
    };
    setState((prev) => {
      const exists = prev.foods.some((f) => f.id === item.id);
      return {
        ...prev,
        foods: exists ? prev.foods.map((f) => (f.id === item.id ? item : f)) : [item, ...prev.foods],
      };
    });
    return item;
  };

  const deleteFood = (foodId: string) => {
    setState((prev) => ({
      ...prev,
      foods: prev.foods.filter((f) => f.id !== foodId),
    }));
  };

  const toggleFoodFavorite = (foodId: string) => {
    setState((prev) => ({
      ...prev,
      foods: prev.foods.map((f) => (f.id === foodId ? { ...f, isFavorite: !f.isFavorite } : f)),
    }));
  };

  const logFoodToJournal = (
    food: FoodItem,
    portions: number,
    mealType: MealType,
    dateKey = toLocalDateKey(),
  ): Meal => {
    const factor = 100 / Math.max(1, food.servingGrams);
    const items: MealItem[] =
      food.isRecipe && food.ingredients && food.ingredients.length > 0
        ? food.ingredients.map((ing) => ({ ...ing, id: crypto.randomUUID() }))
        : [
            {
              id: crypto.randomUUID(),
              name: food.name,
              grams: food.servingGrams,
              per100g: {
                kcal: Math.round(food.kcal * factor),
                carbs: Math.round(food.carbsG * factor * 10) / 10,
                protein: Math.round(food.proteinG * factor * 10) / 10,
                fat: Math.round(food.fatG * factor * 10) / 10,
              },
            },
          ];

    return saveDraftMealToJournal(
      {
        name: food.name,
        mealType,
        portions,
        photoUrl: food.photoUrl,
        items,
        source: 'food',
      },
      dateKey,
    );
  };

  const saveWaterForDate = (dateKey: string, ml: number) => {
    setState((prev) => ({
      ...prev,
      waterLogs: {
        ...prev.waterLogs,
        [dateKey]: Math.max(0, ml),
      },
    }));
  };

  const addWeightEntry = (weightKg: number, dateKey = toLocalDateKey()) => {
    setState((prev) => {
      const filtered = prev.weightLogs.filter((w) => w.date !== dateKey);
      const nextLogs = [...filtered, { id: crypto.randomUUID(), date: dateKey, weightKg }].sort(
        (a, b) => a.date.localeCompare(b.date),
      );
      return {
        ...prev,
        weightLogs: nextLogs,
        profile: prev.profile ? { ...prev.profile, currentWeightKg: weightKg } : prev.profile,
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
