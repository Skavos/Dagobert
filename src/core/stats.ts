import type { Account, Category, CategoryGroup, Cents, Data, DayKey, Tx, Worth } from './types';
import { addDays, monthOf, weekStart } from './time';

export type CatMap = Map<string, Category>;
export const catMap = (cs: Category[]): CatMap => new Map(cs.map((c) => [c.id, c]));

/** Group of a booking; spending without a category counts as everyday spending. */
export function groupOf(tx: Tx, cats: CatMap): CategoryGroup {
  const g = tx.categoryId ? cats.get(tx.categoryId)?.group : undefined;
  return g ?? (tx.type === 'income' ? 'income' : 'daily');
}

export const isRefund = (tx: Tx, cats: CatMap): boolean => tx.type === 'income' && groupOf(tx, cats) !== 'income';

/** What a booking adds to spending: expenses count, refunds lower it, everything else is 0. */
export function spendOf(tx: Tx, cats: CatMap): Cents {
  if (tx.type === 'expense') return tx.cents;
  return isRefund(tx, cats) ? -tx.cents : 0;
}

/** Spending you actually decide on during a week: everyday + extras, no fixed costs. */
export function openSpendOf(tx: Tx, cats: CatMap): Cents {
  return groupOf(tx, cats) === 'fixed' ? 0 : spendOf(tx, cats);
}

export function weekSpend(txs: Tx[], cats: CatMap, monday: DayKey): Cents {
  const end = addDays(monday, 7);
  let sum = 0;
  for (const t of txs) if (t.day >= monday && t.day < end) sum += openSpendOf(t, cats);
  return Math.max(0, sum);
}

export interface WeekPoint {
  monday: DayKey;
  cents: Cents;
}

/** The last `n` weeks including the current one, oldest first; starts with the first booking. */
export function weekSeries(txs: Tx[], cats: CatMap, today: DayKey, n: number): WeekPoint[] {
  const first = txs.reduce<DayKey | null>((a, t) => (a === null || t.day < a ? t.day : a), null);
  if (first === null) return [];
  const start = weekStart(first);
  const out: WeekPoint[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const monday = addDays(weekStart(today), -7 * i);
    if (monday >= start) out.push({ monday, cents: weekSpend(txs, cats, monday) });
  }
  return out;
}

/** Median of the last complete weeks – one expensive week does not distort it. Needs three. */
export function typicalWeek(txs: Tx[], cats: CatMap, today: DayKey): Cents | null {
  const weeks = weekSeries(txs, cats, today, 9).slice(0, -1);
  // The very first week is usually a partial one.
  const first = txs.reduce<DayKey>((a, t) => (t.day < a ? t.day : a), today);
  const full = weeks.filter((w) => w.monday >= first).map((w) => w.cents).sort((a, b) => a - b);
  if (full.length < 3) return null;
  const mid = full.length >> 1;
  return full.length % 2 ? full[mid]! : Math.round((full[mid - 1]! + full[mid]!) / 2);
}

/**
 * How full the week is, in words. On purpose no „noch 63 € übrig“: an exact remainder reads as
 * permission to spend it (Pocheptsova Ghosh & Huang, docs/PSYCHOLOGIE.md).
 */
export function frameWords(spent: Cents, limit: Cents): string {
  const r = limit > 0 ? spent / limit : 1;
  if (spent <= 0) return 'Noch nichts ausgegeben.';
  if (r < 0.2) return 'Ein kleiner Teil deines Wochenrahmens.';
  if (r < 0.42) return 'Etwa ein Drittel deines Wochenrahmens.';
  if (r < 0.6) return 'Etwa die Hälfte deines Wochenrahmens.';
  if (r < 0.85) return 'Etwa drei Viertel deines Wochenrahmens.';
  if (r <= 1) return 'Dein Wochenrahmen ist fast voll.';
  return 'Mehr als dein Wochenrahmen. Montag beginnt ein neuer.';
}

export interface MonthSummary {
  income: Cents;
  fixed: Cents;
  open: Cents;
  /** Corrections on everyday accounts: money that left without being entered. */
  untracked: Cents;
  byCategory: { categoryId: string | undefined; group: CategoryGroup; cents: Cents; count: number }[];
}

export function monthSummary(data: Pick<Data, 'txs' | 'categories' | 'accounts'>, month: string): MonthSummary {
  const cats = catMap(data.categories);
  const invest = new Set(data.accounts.filter((a) => a.kind === 'invest').map((a) => a.id));
  const rows = new Map<string | undefined, MonthSummary['byCategory'][number]>();
  const s: MonthSummary = { income: 0, fixed: 0, open: 0, untracked: 0, byCategory: [] };
  for (const t of data.txs) {
    if (monthOf(t.day) !== month) continue;
    if (t.type === 'adjust') {
      if (!invest.has(t.accountId) && t.cents < 0) s.untracked -= t.cents;
      continue;
    }
    if (t.type === 'transfer') continue;
    const group = groupOf(t, cats);
    if (t.type === 'income' && group === 'income') {
      s.income += t.cents;
      continue;
    }
    const c = spendOf(t, cats);
    if (group === 'fixed') s.fixed += c;
    else s.open += c;
    const key = t.categoryId && cats.has(t.categoryId) ? t.categoryId : undefined;
    const row = rows.get(key) ?? { categoryId: key, group, cents: 0, count: 0 };
    row.cents += c;
    if (t.type === 'expense') row.count++;
    rows.set(key, row);
  }
  s.byCategory = [...rows.values()].sort((a, b) => b.cents - a.cents);
  return s;
}

export function balances(accounts: Account[], txs: Tx[]): Map<string, Cents> {
  const m = new Map(accounts.map((a) => [a.id, a.openingCents]));
  const add = (id: string | undefined, c: Cents) => {
    if (id && m.has(id)) m.set(id, m.get(id)! + c);
  };
  for (const t of txs) {
    if (t.type === 'income' || t.type === 'adjust') add(t.accountId, t.cents);
    else {
      add(t.accountId, -t.cents);
      if (t.type === 'transfer') add(t.toAccountId, t.cents);
    }
  }
  return m;
}

/* ---- Looking back: was it worth it? ---- */

/** Small amounts are not worth a question. */
export const RATE_MIN_CENTS = 1000;
export const RATE_MAX = 5;

/**
 * Up to five extras to look back on: at least a day old (the first glow is over), at most three
 * weeks (still remembered), biggest first.
 */
export function toRate(txs: Tx[], cats: CatMap, today: DayKey): Tx[] {
  const from = addDays(today, -21);
  return txs
    .filter(
      (t) =>
        t.type === 'expense' && !t.worth && !t.recurringId && t.cents >= RATE_MIN_CENTS &&
        t.day < today && t.day >= from && groupOf(t, cats) === 'extra',
    )
    .sort((a, b) => b.cents - a.cents || (a.day < b.day ? 1 : -1))
    .slice(0, RATE_MAX);
}

export interface WorthRow {
  categoryId: string;
  counts: Record<Worth, number>;
  total: number;
}

/** Ratings per category, from three on (fewer say nothing), most regretted first. */
export function worthRows(txs: Tx[]): WorthRow[] {
  const m = new Map<string, WorthRow>();
  for (const t of txs) {
    if (!t.worth || !t.categoryId) continue;
    const r = m.get(t.categoryId) ?? { categoryId: t.categoryId, counts: { yes: 0, mixed: 0, no: 0 }, total: 0 };
    r.counts[t.worth]++;
    r.total++;
    m.set(t.categoryId, r);
  }
  return [...m.values()].filter((r) => r.total >= 3).sort((a, b) => a.counts.yes / a.total - b.counts.yes / b.total);
}

/** The week to look back on: Sunday evening the current one, Monday–Wednesday the last one. */
export function weekToCheck(now: Date, today: DayKey): DayKey | null {
  const wd = now.getDay();
  if (wd === 0) return now.getHours() >= 17 ? weekStart(today) : null;
  return wd <= 3 ? addDays(weekStart(today), -7) : null;
}

/** Days since something was entered by hand; null if never. */
export function daysSinceEntry(txs: Tx[], now: number): number | null {
  let last = 0;
  for (const t of txs) if (!t.recurringId && t.createdAt > last) last = t.createdAt;
  return last ? Math.floor((now - last) / 86_400_000) : null;
}
