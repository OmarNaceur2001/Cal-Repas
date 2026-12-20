export type Sex = 'female' | 'male';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very_active';

export type GoalType = 'lose' | 'maintain' | 'gain';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type ThemeMode = 'light' | 'dark' | 'auto';

export interface OnboardingDraft {
  firstName: string;
  sex: Sex;
  age: number | '';
  heightCm: number | '';
  currentWeightKg: number | '';
  targetWeightKg: number | '';
  activityLevel: ActivityLevel;
  goal: GoalType;
}

export interface UserProfile {
  firstName: string;
  email: string;
  sex: Sex;
  age: number;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  goal: GoalType;
  dailyKcal: number;
  carbsG: number;
  proteinG: number;
  fatG: number;
  waterGoalMl: number;
}

export interface MacrosPer100g {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealItem {
  id: string;
  name: string;
  /** Weight of one unit in grams. */
  grams: number;
  /** Number of units for this ingredient. Older saved meals default to one. */
  count?: number;
  per100g: MacrosPer100g;
}

export interface Meal {
  id: string;
  name: string;
  mealType: MealType;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  /** Legacy field retained for old saved data; nutrition is calculated per ingredient count. */
  portions: number;
  photoUrl?: string;
  items: MealItem[];
  source: 'photo' | 'barcode' | 'describe' | 'food';
  isFavorite?: boolean;
}

export interface FoodItem {
  id: string;
  name: string;
  isRecipe: boolean;
  servingLabel: string;
  servingGrams: number;
  photoUrl?: string;
  kcal: number;
  carbsG: number;
  proteinG: number;
  fatG: number;
  isFavorite?: boolean;
  ingredients?: MealItem[];
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
}
