import type { DayKey } from './types';

export const DAY_MS = 86_400_000;

export function dayKey(d: Date): DayKey {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Local noon, so that daylight-saving changes never move a day. */
export function toDate(day: DayKey): Date {
  const [y = 1970, m = 1, d = 1] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(day: DayKey, n: number): DayKey {
  const d = toDate(day);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

export function daysBetween(a: DayKey, b: DayKey): number {
  return Math.round((toDate(b).getTime() - toDate(a).getTime()) / DAY_MS);
}

/** Monday of the week. */
export function weekStart(day: DayKey): DayKey {
  return addDays(day, -((toDate(day).getDay() + 6) % 7));
}

/** `YYYY-MM` */
export const monthOf = (day: DayKey): string => day.slice(0, 7);

export function addMonth(month: string, n: number): string {
  const [y = 1970, m = 1] = month.split('-').map(Number);
  return dayKey(new Date(y, m - 1 + n, 1, 12)).slice(0, 7);
}

/** `n` months after `anchor`, clamped to the last day of shorter months. */
export function addMonthsClamped(anchor: DayKey, n: number): DayKey {
  const month = addMonth(monthOf(anchor), n);
  const [y = 1970, m = 1] = month.split('-').map(Number);
  const last = new Date(y, m, 0, 12).getDate();
  return `${month}-${String(Math.min(Number(anchor.slice(8)), last)).padStart(2, '0')}`;
}

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('de-DE', o);
const fDay = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const fDayYear = fmt({ day: 'numeric', month: 'long', year: 'numeric' });
const fShort = fmt({ day: 'numeric', month: 'short' });
const fWeekday = fmt({ weekday: 'long' });
const fMonth = fmt({ month: 'long' });
const fMonthYear = fmt({ month: 'long', year: 'numeric' });

export function dayLabel(day: DayKey, today: DayKey): string {
  if (day === today) return 'Heute';
  if (day === addDays(today, -1)) return 'Gestern';
  return day.slice(0, 4) === today.slice(0, 4) ? fDay.format(toDate(day)) : fDayYear.format(toDate(day));
}

/** Short enough for the second line of a row: „Heute“, „Samstag“, „3. Dez.“ */
export function nearDay(day: DayKey, today: DayKey): string {
  const ago = daysBetween(day, today);
  if (ago === 0 || ago === 1) return dayLabel(day, today);
  return ago > 1 && ago < 7 ? fWeekday.format(toDate(day)) : fShort.format(toDate(day));
}

export const shortDay = (day: DayKey): string => fShort.format(toDate(day));

export function monthLabel(month: string, today: DayKey): string {
  const d = toDate(`${month}-01`);
  return month.slice(0, 4) === today.slice(0, 4) ? fMonth.format(d) : fMonthYear.format(d);
}
