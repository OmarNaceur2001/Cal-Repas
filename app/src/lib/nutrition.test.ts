import { describe, expect, it } from 'vitest';
import {
  calculateBmi,
  calculateBmr,
  calculateDailyPlan,
  computeMealTotals,
  minKcalForSex,
} from './nutrition';

describe('nutrition rules', () => {
  it('computes Mifflin-St Jeor BMR accurately for women and men', () => {
    expect(calculateBmr('female', 64, 168, 28)).toBe(10 * 64 + 6.25 * 168 - 5 * 28 - 161);
    expect(calculateBmr('male', 78, 178, 30)).toBe(10 * 78 + 6.25 * 178 - 5 * 30 + 5);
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
});
