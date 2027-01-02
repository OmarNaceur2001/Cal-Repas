import { describe, expect, it } from 'vitest';
import { cmToFeetInches, feetInchesToCm, fromDisplayWeight, toDisplayWeight } from './units';

describe('units', () => {
  it('keeps kg unchanged in metric', () => {
    expect(toDisplayWeight(68.8, 'metric')).toBe(68.8);
    expect(fromDisplayWeight(68.8, 'metric')).toBe(68.8);
  });

  it('keeps the typed pounds after saving in kg', () => {
    for (let tenths = 662; tenths <= 6613; tenths += 1) {
      const lb = tenths / 10;
      expect(toDisplayWeight(fromDisplayWeight(lb, 'imperial'), 'imperial')).toBe(lb);
    }
  });

  it('converts height both ways', () => {
    expect(cmToFeetInches(177)).toEqual({ feet: 5, inches: 10 });
    expect(cmToFeetInches(feetInchesToCm(5, 9))).toEqual({ feet: 5, inches: 9 });
  });
});
