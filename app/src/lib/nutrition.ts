import type { ActivityLevel, GoalType, MealItem, Sex } from '../types/calrepas';

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very_active: 1.725,
};

export const ACTIVITY_LABELS: Record<ActivityLevel, { title: string; subtitle: string }> = {
  sedentary: { title: 'Sédentaire', subtitle: "Peu ou pas d'exercice" },
  light: { title: 'Légèrement actif', subtitle: 'Sport 1 à 2 fois par semaine' },
  moderate: { title: 'Modérément actif', subtitle: 'Sport 2 à 3 fois par semaine' },
  very_active: { title: 'Très actif', subtitle: 'Entraînement 4 à 6 fois par semaine' },
};

export const GOAL_LABELS: Record<GoalType, string> = {
  lose: 'Perdre du poids',
  maintain: 'Maintenir',
  gain: 'Prendre de la masse',
};

export const MEAL_TYPE_LABELS = {
  breakfast: 'Petit-déjeuner',
  lunch: 'Déjeuner',
  dinner: 'Dîner',
  snack: 'Collation',
} as const;

export function minKcalForSex(sex: Sex): number {
  return sex === 'female' ? 1200 : 1500;
}

export function calculateBmi(weightKg: number, heightCm: number): number {
  assertRange('Weight', weightKg, 30, 300);
  assertRange('Height', heightCm, 100, 250);
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

function assertRange(label: string, value: number, min: number, max: number): void {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${label} must be between ${min} and ${max}.`);
  }
}

export function calculateBmr(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  if (sex !== 'female' && sex !== 'male') throw new RangeError('Sex is invalid.');
  assertRange('Weight', weightKg, 30, 300);
  assertRange('Height', heightCm, 100, 250);
  if (!Number.isInteger(age)) throw new RangeError('Age must be an integer.');
  assertRange('Age', age, 18, 120);
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === 'male' ? base + 5 : base - 161;
}

export interface DailyPlanResult {
  bmr: number;
  tdee: number;
  dailyKcal: number;
  carbsG: number;
  proteinG: number;
  fatG: number;
  carbsPct: number;
  proteinPct: number;
  fatPct: number;
  estimatedWeeks: number | null;
  clampedBySafetyFloor: boolean;
}

export function calculateDailyPlan(params: {
  sex: Sex;
  age: number;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  goal: GoalType;
}): DailyPlanResult {
  if (!Object.hasOwn(ACTIVITY_MULTIPLIERS, params.activityLevel)) {
    throw new RangeError('Activity level is invalid.');
  }
  if (!Object.hasOwn(GOAL_LABELS, params.goal)) throw new RangeError('Goal is invalid.');
  assertRange('Target weight', params.targetWeightKg, 30, 300);
  const bmr = calculateBmr(params.sex, params.currentWeightKg, params.heightCm, params.age);
  const tdee = bmr * ACTIVITY_MULTIPLIERS[params.activityLevel];
  const maxSafeDelta = Math.round((0.75 * 7700) / 7);
  let rawKcal = tdee;
  if (params.goal === 'lose') rawKcal = tdee - Math.min(500, maxSafeDelta);
  else if (params.goal === 'gain') rawKcal = tdee + Math.min(300, maxSafeDelta);
  const floor = minKcalForSex(params.sex);
  const clampedBySafetyFloor = rawKcal < floor;
  const dailyKcal = Math.round(Math.max(floor, rawKcal));
  const macroRatio =
    params.goal === 'lose'
      ? { carbs: 0.35, protein: 0.35, fat: 0.30 }
      : params.goal === 'gain'
        ? { carbs: 0.45, protein: 0.30, fat: 0.25 }
        : { carbs: 0.40, protein: 0.30, fat: 0.30 };
  const carbsG = Math.round((dailyKcal * macroRatio.carbs) / 4);
  const proteinG = Math.round((dailyKcal * macroRatio.protein) / 4);
  const fatG = Math.round((dailyKcal * macroRatio.fat) / 9);
  const deltaKcalPerDay = Math.abs(dailyKcal - tdee);
  const diffKg = Math.abs(params.currentWeightKg - params.targetWeightKg);
  const goalDirectionMatchesTarget =
    params.goal === 'maintain' ||
    (params.goal === 'lose' && params.targetWeightKg < params.currentWeightKg) ||
    (params.goal === 'gain' && params.targetWeightKg > params.currentWeightKg);
  const estimatedWeeks =
    !goalDirectionMatchesTarget || diffKg < 0.2 || deltaKcalPerDay < 50
      ? null
      : Math.max(1, Math.ceil((diffKg * 7700) / (deltaKcalPerDay * 7)));
  return {
    bmr: Math.round(bmr), tdee: Math.round(tdee), dailyKcal, carbsG, proteinG, fatG,
    carbsPct: Math.round(macroRatio.carbs * 100),
    proteinPct: Math.round(macroRatio.protein * 100),
    fatPct: Math.round(macroRatio.fat * 100),
    estimatedWeeks, clampedBySafetyFloor,
  };
}

/** Nutrition for one ingredient line: grams describe one unit; count multiplies that unit. */
export function computeItemNutrition(item: MealItem, _legacyPortionMultiplier?: number) {
  const count = Math.max(1, Math.floor(item.count ?? 1));
  const factor = (item.grams / 100) * count;
  return {
    kcal: Math.round(item.per100g.kcal * factor),
    carbs: Math.round(item.per100g.carbs * factor * 10) / 10,
    protein: Math.round(item.per100g.protein * factor * 10) / 10,
    fat: Math.round(item.per100g.fat * factor * 10) / 10,
  };
}

/** The optional second argument is ignored for backward compatibility: there is no meal-wide multiplier. */
export function computeMealTotals(items: MealItem[], _legacyPortionMultiplier?: number) {
  return items.reduce(
    (acc, item) => {
      const n = computeItemNutrition(item);
      return {
        kcal: acc.kcal + n.kcal,
        carbs: Math.round((acc.carbs + n.carbs) * 10) / 10,
        protein: Math.round((acc.protein + n.protein) * 10) / 10,
        fat: Math.round((acc.fat + n.fat) * 10) / 10,
      };
    },
    { kcal: 0, carbs: 0, protein: 0, fat: 0 },
  );
}

/** Expand one saved food serving into the ingredient quantities logged for N servings. */
export function scaleMealItemsForPortions(items: MealItem[], portions: number): MealItem[] {
  if (!Number.isFinite(portions) || portions <= 0 || portions > 20) {
    throw new RangeError('Portions must be greater than zero and no more than 20.');
  }
  return items.map((item) => ({
    ...item,
    grams: Math.round(item.grams * portions * 100) / 100,
  }));
}
