import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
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
  completeAuth: (params: { email: string; isSignUp: boolean }) => void;
  signOut: () => void;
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

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [draftScanMeal, setDraftScanMeal] = useState<DraftScanMeal | null>(null);
  const [pendingScanPhoto, setPendingScanPhoto] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const updateOnboarding = (patch: Partial<OnboardingDraft>) => {
    setState((prev) => ({
      ...prev,
      onboardingDraft: { ...prev.onboardingDraft, ...patch },
    }));
  };

  const completeAuth = ({ email }: { email: string; isSignUp: boolean }) => {
    setState((prev) => {
      const d = prev.onboardingDraft;
      const hasOnboardingNumbers =
        typeof d.age === 'number' &&
        typeof d.heightCm === 'number' &&
        typeof d.currentWeightKg === 'number' &&
        typeof d.targetWeightKg === 'number';

      let nextProfile = prev.profile;
      let nextWeightLogs = prev.weightLogs;

      if (hasOnboardingNumbers) {
        const plan = calculateDailyPlan({
          sex: d.sex,
          age: d.age as number,
          heightCm: d.heightCm as number,
          currentWeightKg: d.currentWeightKg as number,
          targetWeightKg: d.targetWeightKg as number,
          activityLevel: d.activityLevel,
          goal: d.goal,
        });
        const displayName = d.firstName.trim() || email.split('@')[0] || 'Utilisateur';
        nextProfile = {
          firstName: displayName,
          email,
          sex: d.sex,
          age: d.age as number,
          heightCm: d.heightCm as number,
          currentWeightKg: d.currentWeightKg as number,
          targetWeightKg: d.targetWeightKg as number,
          activityLevel: d.activityLevel,
          goal: d.goal,
          dailyKcal: plan.dailyKcal,
          carbsG: plan.carbsG,
          proteinG: plan.proteinG,
          fatG: plan.fatG,
          waterGoalMl: 2000,
        };
        if (nextWeightLogs.length === 0) {
          nextWeightLogs = [
            {
              id: crypto.randomUUID(),
              date: toLocalDateKey(),
              weightKg: d.currentWeightKg as number,
            },
          ];
        }
      } else if (!nextProfile) {
        nextProfile = {
          firstName: email.split('@')[0] || 'Utilisateur',
          email,
          sex: 'female',
          age: 28,
          heightCm: 168,
          currentWeightKg: 65,
          targetWeightKg: 65,
          activityLevel: 'moderate',
          goal: 'maintain',
          dailyKcal: 1850,
          carbsG: 185,
          proteinG: 139,
          fatG: 62,
          waterGoalMl: 2000,
        };
      }

      return {
        ...prev,
        isAuthenticated: true,
        profile: nextProfile,
        weightLogs: nextWeightLogs,
      };
    });
  };

  const signOut = () => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: false,
    }));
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
      completeAuth,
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
    [state, draftScanMeal, pendingScanPhoto],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
