import { describe, expect, it } from 'vitest';
import {
  calculateBmi,
  calculateBmr,
  calculateDailyPlan,
  computeMealTotals,
  minKcalForSex,
  scaleMealItemsForPortions,
} from './nutrition';

describe('nutrition rules', () => {
  it('computes Mifflin-St Jeor BMR accurately for women and men', () => {
    expect(calculateBmr('female', 64, 168, 28)).toBe(10 * 64 + 6.25 * 168 - 5 * 28 - 161);
    expect(calculateBmr('male', 78, 178, 30)).toBe(10 * 78 + 6.25 * 178 - 5 * 30 + 5);
  });

  it('rejects missing, negative, and unreasonable profile values before calculating', () => {
    expect(() => calculateBmr('female', -1, 168, 28)).toThrow(RangeError);
    expect(() => calculateBmr('male', 78, Number.NaN, 30)).toThrow(RangeError);
    expect(() => calculateBmr('female', 64, 168, 17)).toThrow(RangeError);
    expect(() => calculateDailyPlan({
      sex: 'female', age: 28, heightCm: 168, currentWeightKg: 64,
      targetWeightKg: 400, activityLevel: 'moderate', goal: 'lose',
    })).toThrow(RangeError);
  });

  it('enforces minimum calorie floors (1200 women, 1500 men)', () => {
    expect(minKcalForSex('female')).toBe(1200);
    expect(minKcalForSex('male')).toBe(1500);

    const smallWoman = calculateDailyPlan({
      sex: 'female',
      age: 45,
      heightCm: 150,
      currentWeightKg: 48,
      targetWeightKg: 45,
      activityLevel: 'sedentary',
      goal: 'lose',
    });
    expect(smallWoman.dailyKcal).toBe(1200);
    expect(smallWoman.clampedBySafetyFloor).toBe(true);
  });

  it('increases protein proportion during weight loss', () => {
    const loss = calculateDailyPlan({
      sex: 'male',
      age: 30,
      heightCm: 178,
      currentWeightKg: 85,
      targetWeightKg: 78,
      activityLevel: 'moderate',
      goal: 'lose',
    });
    const maintain = calculateDailyPlan({
      sex: 'male',
      age: 30,
      heightCm: 178,
      currentWeightKg: 85,
      targetWeightKg: 85,
      activityLevel: 'moderate',
      goal: 'maintain',
    });
    expect(loss.proteinPct).toBeGreaterThan(maintain.proteinPct);
  });

  it('uses the selected activity and goal rules for maintenance and gain', () => {
    const common = {
      sex: 'male' as const, age: 30, heightCm: 178, currentWeightKg: 78,
      activityLevel: 'moderate' as const,
    };
    const maintenance = calculateDailyPlan({ ...common, targetWeightKg: 78, goal: 'maintain' });
    const gain = calculateDailyPlan({ ...common, targetWeightKg: 85, goal: 'gain' });
    expect(maintenance.dailyKcal).toBe(Math.round(maintenance.bmr * 1.55));
    expect(gain.dailyKcal).toBe(maintenance.dailyKcal + 300);
    expect(gain.carbsPct + gain.proteinPct + gain.fatPct).toBe(100);
  });

  it('omits a timeline when goal direction contradicts the target weight', () => {
    const result = calculateDailyPlan({
      sex: 'female', age: 28, heightCm: 168, currentWeightKg: 64,
      targetWeightKg: 70, activityLevel: 'moderate', goal: 'lose',
    });
    expect(result.estimatedWeeks).toBeNull();
    expect(result.dailyKcal).toBeLessThan(result.tdee);
  });

  it('calculates BMI correctly for underweight checks (< 18.5)', () => {
    expect(calculateBmi(50, 170)).toBeLessThan(18.5);
    expect(calculateBmi(60, 170)).toBeGreaterThanOrEqual(18.5);
  });

  it('uses each ingredient count and never multiplies the whole meal by legacy portions', () => {
    const items = [
      { id: 'pasta', name: 'Pasta', grams: 100, count: 3, per100g: { kcal: 525, protein: 5, carbs: 30, fat: 2 } },
      { id: 'dessert', name: 'Dessert', grams: 100, count: 4, per100g: { kcal: 250, protein: 2, carbs: 8, fat: 1 } },
      { id: 'muffin', name: 'Muffin', grams: 100, count: 5, per100g: { kcal: 500, protein: 3, carbs: 15, fat: 3 } },
    ];

    const allSingle = computeMealTotals(items.map((item) => ({ ...item, count: 1 })), 3);
    expect(allSingle.kcal).toBe(1275);

    const counted = computeMealTotals(items, 3);
    expect(counted.kcal).toBe(5075);
    expect(counted.protein).toBe(38);
  });

  it('defaults missing ingredient count to one for older saved meals', () => {
    const totals = computeMealTotals([
      { id: 'legacy', name: 'Legacy food', grams: 150, per100g: { kcal: 165, protein: 31, carbs: 0, fat: 3.6 } },
    ]);
    expect(totals.kcal).toBe(248);
    expect(totals.protein).toBe(46.5);
  });

  it('scales each ingredient quantity when logging fractional or multiple food servings', () => {
    const scaled = scaleMealItemsForPortions([
      { id: 'rice', name: 'Rice', grams: 80, count: 2, per100g: { kcal: 130, protein: 2.7, carbs: 28, fat: 0.3 } },
    ], 1.5);
    expect(scaled[0].grams).toBe(120);
    expect(scaled[0].count).toBe(2);
    expect(computeMealTotals(scaled).kcal).toBe(312);
  });

  it('rejects invalid food serving counts instead of silently saving wrong totals', () => {
    const item = { id: 'rice', name: 'Rice', grams: 80, per100g: { kcal: 130, protein: 2.7, carbs: 28, fat: 0.3 } };
    expect(() => scaleMealItemsForPortions([item], 0)).toThrow(RangeError);
    expect(() => scaleMealItemsForPortions([item], 21)).toThrow(RangeError);
  });
});
