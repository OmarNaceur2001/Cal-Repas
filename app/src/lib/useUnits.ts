import { useSyncExternalStore } from 'react';
import { useI18n } from '../i18n/useI18n';
import { fromDisplayWeight, toDisplayWeight, type UnitSystem } from './units';

const KEY = 'calrepas.unit-system';
const listeners = new Set<() => void>();
let memory: UnitSystem | null = null;

function read(): UnitSystem {
  if (memory) return memory;
  try {
    return window.localStorage.getItem(KEY) === 'imperial' ? 'imperial' : 'metric';
  } catch {
    return 'metric';
  }
}

function write(next: UnitSystem) {
  memory = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    // The choice still applies until the app is closed.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useUnits() {
  const system = useSyncExternalStore(subscribe, read, () => 'metric' as const);
  const { t, formatNumber } = useI18n();
  const weightUnit = t(system === 'imperial' ? 'unit.lb' : 'unit.kg');
  const weightNumber = (kg: number) => formatNumber(toDisplayWeight(kg, system), { maximumFractionDigits: 1 });

  return {
    system,
    setSystem: write,
    weightUnit,
    weightNumber,
    toWeight: (kg: number) => toDisplayWeight(kg, system),
    fromWeight: (value: number) => fromDisplayWeight(value, system),
    // Rounded inwards so the limits shown stay inside 30-300 kg.
    minWeight: system === 'imperial' ? 66.2 : 30,
    maxWeight: system === 'imperial' ? 661.3 : 300,
  };
}
