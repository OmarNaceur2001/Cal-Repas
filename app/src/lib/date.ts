export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const SHORT_DAYS_FR = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'] as const;

export interface WeekDayInfo {
  dateKey: string;
  label: string;
  dayNumber: number;
  isToday: boolean;
  isFuture: boolean;
}

export function getCurrentWeekDays(referenceDate: Date = new Date()): WeekDayInfo[] {
  const todayKey = toLocalDateKey(referenceDate);
  const dayOfWeek = referenceDate.getDay(); // 0=Sun .. 6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(referenceDate);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(referenceDate.getDate() + diffToMonday);

  return SHORT_DAYS_FR.map((label, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const dateKey = toLocalDateKey(d);
    return {
      dateKey,
      label,
      dayNumber: d.getDate(),
      isToday: dateKey === todayKey,
      isFuture: dateKey > todayKey,
    };
  });
}

export function formatShortFrenchDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export function formatMealDateLabel(dateKey: string, time: string): string {
  const todayKey = toLocalDateKey();
  if (dateKey === todayKey) {
    return `Aujourd'hui à ${time}`;
  }
  return `${formatShortFrenchDate(dateKey)} à ${time}`;
}

export function formatNumberFr(value: number): string {
  return Math.round(value).toLocaleString('fr-FR');
}

export function formatDecimalFr(value: number, decimals = 1): string {
  return value.toFixed(decimals).replace('.', ',');
}
