export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface WeekDayInfo {
  dateKey: string;
  label: string;
  dayNumber: number;
  isToday: boolean;
  isFuture: boolean;
}

export function getCurrentWeekDays(referenceDate: Date = new Date(), locale = 'fr-FR'): WeekDayInfo[] {
  const todayKey = toLocalDateKey(referenceDate);
  const dayOfWeek = referenceDate.getDay(); // 0=Sun .. 6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(referenceDate);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(referenceDate.getDate() + diffToMonday);

  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const label = new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(d);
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

export function formatShortDate(dateKey: string, locale = 'fr-FR'): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(date);
}
