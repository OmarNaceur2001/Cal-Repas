import { createContext } from 'react';
import type { FoodItem, Meal, MealItem, MealType, OnboardingDraft, UserProfile, WeightEntry } from '../types/calrepas';

export interface DraftScanMeal {
  name: string;
  mealType: MealType;
  portions: number;
  photoUrl?: string;
  items: MealItem[];
  source: 'photo' | 'barcode' | 'describe' | 'food';
  isFavorite?: boolean;
}

export interface PersistedState {
  isAuthenticated: boolean;
  onboardingDraft: OnboardingDraft;
  profile: UserProfile | null;
  meals: Meal[];
  foods: FoodItem[];
  waterLogs: Record<string, number>;
  weightLogs: WeightEntry[];
  aiConsentAccepted: boolean;
}

export interface AppStateContextValue {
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

export const AppStateContext = createContext<AppStateContextValue | null>(null);
