// Values are always stored in kg and cm; these helpers only change what is shown and typed.
export type UnitSystem = 'metric' | 'imperial';

const LB_PER_KG = 2.2046226218;
const CM_PER_INCH = 2.54;
const round = (value: number, digits: number) => Number(value.toFixed(digits));

export function toDisplayWeight(kg: number, system: UnitSystem): number {
  return round(system === 'imperial' ? kg * LB_PER_KG : kg, 1);
}

export function fromDisplayWeight(value: number, system: UnitSystem): number {
  return round(system === 'imperial' ? value / LB_PER_KG : value, 2);
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const total = Math.round(cm / CM_PER_INCH);
  return { feet: Math.floor(total / 12), inches: total % 12 };
}

export function feetInchesToCm(feet: number, inches: number): number {
  return round((feet * 12 + inches) * CM_PER_INCH, 1);
}
