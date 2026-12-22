import type { Cents } from './types';

const exact = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const whole = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

/** A real minus sign, as wide as the plus, everywhere in the app. */
const minus = (s: string): string => s.replace('-', '−');

export const euro = (c: Cents): string => minus(exact.format(c / 100));
/** Only for estimates, goals and yearly costs („etwa 120 €“). Sums of real bookings always use `euro`. */
export const euroRound = (c: Cents): string => minus(whole.format(Math.round(c / 100)));

export const MAX_CENTS = 99_999_999;

/**
 * Text → cents. German input: comma or a single dot with 1–2 digits is the decimal mark,
 * dots in groups of three are thousands („1.234,56“, „1.234“, „12.5“). Null if it is no amount.
 */
export function parseCents(text: string): Cents | null {
  let s = text.replace(/[\s€]/g, '').replace(/EUR/i, '').replace(/−/g, '-');
  const neg = s.startsWith('-');
  if (neg) s = s.slice(1);
  if (/^\d{1,3}(\.\d{3})+(,\d{0,2})?$/.test(s)) s = s.replace(/\./g, '');
  s = s.replace(',', '.');
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(s)) return null;
  const c = Math.round(Number(s) * 100);
  if (c > MAX_CENTS) return null;
  return neg && c !== 0 ? -c : c;
}

/** Cents → what a text field or the keypad shows („12,50“, „12“). */
export function centsToInput(c: Cents): string {
  const sign = c < 0 ? '-' : '';
  const abs = Math.abs(c);
  const rest = abs % 100;
  return `${sign}${Math.floor(abs / 100)}${rest ? `,${String(rest).padStart(2, '0')}` : ''}`;
}

export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | ',' | 'back';

/** One key on the amount keypad. Keys that make no sense are ignored. */
export function pressKey(value: string, key: Key): string {
  if (key === 'back') return value.slice(0, -1);
  if (key === ',') return value.includes(',') ? value : `${value || '0'},`;
  const comma = value.indexOf(',');
  if (comma >= 0) return value.length - comma > 2 ? value : value + key;
  if (value === '0') return key === '0' ? value : key;
  return value.length >= 6 ? value : value + key;
}
