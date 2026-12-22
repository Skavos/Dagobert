import type { Account, Category, CategoryGroup, Cents, Data, DayKey, Recurring, Tx } from './types';
import { euroRound } from './money';
import { yearly } from './recurring';
import { addDays, dayKey, monthOf, weekStart } from './time';

export type CatMap = Map<string, Category>;
export const catMap = (cs: Category[]): CatMap => new Map(cs.map((c) => [c.id, c]));

/**
 * Group of a booking; spending without a category counts as everyday spending. What is booked
 * regularly is a fixed cost, whatever its category: a car lease under „Transport“ is nothing you
 * decide on during the week.
 */
export function groupOf(tx: Tx, cats: CatMap): CategoryGroup {
  const g = tx.categoryId ? cats.get(tx.categoryId)?.group : undefined;
  if (tx.recurringId && tx.type === 'expense' && g !== 'income') return 'fixed';
  return g ?? (tx.type === 'income' ? 'income' : 'daily');
}

export const isRefund = (tx: Tx, cats: CatMap): boolean => tx.type === 'income' && groupOf(tx, cats) !== 'income';

/**
 * What a booking adds to spending: expenses count, refunds lower it, everything else is 0. An
 * expense on an income category (shares bought under „Aktien & Zinsen“) lowers that income instead.
 */
export function spendOf(tx: Tx, cats: CatMap): Cents {
  if (tx.type === 'expense') return groupOf(tx, cats) === 'income' ? 0 : tx.cents;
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

/** Money came back in this week: then 0 € does not mean that nothing was spent. */
export const weekHasRefund = (txs: Tx[], cats: CatMap, monday: DayKey): boolean => txs.some((t) => t.day >= monday && t.day < addDays(monday, 7) && openSpendOf(t, cats) < 0);

export interface WeekPoint {
  monday: DayKey;
  cents: Cents;
}

/** The last `n` weeks including the current one, oldest first; starts with the first booking. */
export function weekSeries(txs: Tx[], cats: CatMap, today: DayKey, n: number): WeekPoint[] {
  const first = txs.reduce<DayKey | null>((a, t) => (a === null || t.day < a ? t.day : a), null);
  if (first === null) return [];
  // One pass over the bookings, however many weeks there are.
  const perDay = new Map<DayKey, Cents>();
  for (const t of txs) perDay.set(t.day, (perDay.get(t.day) ?? 0) + openSpendOf(t, cats));
  const perWeek = new Map<DayKey, Cents>();
  for (const [day, c] of perDay) perWeek.set(weekStart(day), (perWeek.get(weekStart(day)) ?? 0) + c);
  const start = weekStart(first);
  const out: WeekPoint[] = [];
  for (let monday = weekStart(today); monday >= start && out.length < n; monday = addDays(monday, -7)) {
    out.unshift({ monday, cents: Math.max(0, perWeek.get(monday) ?? 0) });
  }
  return out;
}

const median = (xs: Cents[]): Cents => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid]! : Math.round((s[mid - 1]! + s[mid]!) / 2);
};

/** Complete weeks, oldest first; the very first week is usually a partial one. */
function fullWeeks(txs: Tx[], cats: CatMap, today: DayKey, n: number): WeekPoint[] {
  const first = txs.reduce<DayKey>((a, t) => (t.day < a ? t.day : a), today);
  return weekSeries(txs, cats, today, n + 1).slice(0, -1).filter((w) => w.monday >= first);
}

/** Median of the last complete weeks – one expensive week does not distort it. Needs three. */
export function typicalWeek(txs: Tx[], cats: CatMap, today: DayKey): Cents | null {
  const full = fullWeeks(txs, cats, today, 8);
  return full.length < 3 ? null : median(full.map((w) => w.cents));
}

/**
 * The line to compare weeks with if there is no budget. What the income carries is only shown to
 * someone above it; to everybody else it would read as permission to spend more.
 */
export function yardstick(typical: Cents | null, sustainable: Cents | null): { cents: Cents; kind: 'typical' | 'sustainable' } | null {
  if (typical === null) return null;
  return sustainable !== null && typical > sustainable ? { cents: sustainable, kind: 'sustainable' } : { cents: typical, kind: 'typical' };
}

export interface Change {
  /** `import`: weeks from before the app; `start`: the first weeks with it. */
  from: 'import' | 'start';
  before: Cents;
  after: Cents;
}

/**
 * Does the app change anything? Compares only with your own earlier weeks, medians of at least
 * four. Not a controlled experiment, but the only honest answer the app can give.
 */
export function change(txs: Tx[], cats: CatMap, today: DayKey, startedAt: number | undefined): Change | null {
  if (!startedAt) return null;
  const start = dayKey(new Date(startedAt));
  const weeks = fullWeeks(txs, cats, today, 600);
  const pre = weeks.filter((w) => addDays(w.monday, 7) <= start).slice(-8).map((w) => w.cents);
  const post = weeks.filter((w) => w.monday >= start).map((w) => w.cents);
  if (pre.length >= 4 && post.length >= 4) return { from: 'import', before: median(pre), after: median(post.slice(-4)) };
  if (post.length >= 8) return { from: 'start', before: median(post.slice(0, 4)), after: median(post.slice(-4)) };
  return null;
}

/**
 * What the regular income carries per week once fixed costs and saving are gone, rounded down to
 * 5 €. Only with an income and at least one fixed cost, otherwise the number would be far too high.
 */
export function sustainableWeek(recurring: Recurring[], accounts: Account[]): Cents | null {
  const active = recurring.filter((r) => !r.paused);
  const sum = (type: Recurring['type']) => active.filter((r) => r.type === type).reduce((a, r) => a + yearly(r), 0);
  const saving = active.filter((r) => r.type === 'transfer' && isSaving(accounts, r.toAccountId)).reduce((a, r) => a + yearly(r), 0);
  const income = sum('income');
  const fixed = sum('expense');
  if (!income || !fixed) return null;
  const week = Math.floor((income - fixed - saving) / 52 / 500) * 500;
  return week > 0 ? week : null;
}

/**
 * How full the week is, in words. On purpose no „noch 63 € übrig“: an exact remainder reads as
 * permission to spend it (Pocheptsova Ghosh & Huang, docs/PSYCHOLOGIE.md).
 */
export function frameWords(spent: Cents, limit: Cents, refunded = false): string {
  const r = limit > 0 ? spent / limit : 1;
  if (spent <= 0) return refunded ? 'Erstattungen und Ausgaben gleichen sich aus' : 'Noch nichts ausgegeben';
  if (r < 0.18) return 'Ein kleiner Teil vom Wochenbudget';
  if (r < 0.29) return 'Etwa ein Viertel vom Wochenbudget';
  if (r < 0.42) return 'Etwa ein Drittel vom Wochenbudget';
  if (r < 0.58) return 'Etwa die Hälfte vom Wochenbudget';
  if (r < 0.71) return 'Etwa zwei Drittel vom Wochenbudget';
  if (r < 0.88) return 'Etwa drei Viertel vom Wochenbudget';
  if (r <= 1) return 'Wochenbudget fast aufgebraucht';
  // Two steps past the line instead of „failed“, and something to do now instead of „next week“.
  if (r <= 1.15) return 'Knapp über dem Wochenbudget';
  return 'Über dem Wochenbudget. Verschiebe, was warten kann.';
}

export interface MonthSummary {
  income: Cents;
  fixed: Cents;
  open: Cents;
  /** Corrections on everyday accounts: money that left without being entered. */
  untracked: Cents;
  /** Moved into shares, minus what was taken out again. Never the price going up or down. */
  invested: Cents;
  /** Moved to where it is saved, minus what was taken from a savings account again. Without shares. */
  saved: Cents;
  byCategory: { categoryId: string | undefined; group: CategoryGroup; cents: Cents; count: number }[];
}

export function monthSummary(data: Pick<Data, 'txs' | 'categories' | 'accounts'>, month: string): MonthSummary {
  const cats = catMap(data.categories);
  const invest = new Set(data.accounts.filter((a) => a.kind === 'invest').map((a) => a.id));
  // An account that is only partly saved: what comes in is saved, what goes out was everyday money.
  const keeps = (id: string | undefined, coming: boolean) => {
    const a = data.accounts.find((x) => x.id === id);
    return !!a && a.kind !== 'invest' && (a.savedCents === undefined ? a.kind === 'savings' : coming);
  };
  const rows = new Map<string, MonthSummary['byCategory'][number]>();
  const s: MonthSummary = { income: 0, fixed: 0, open: 0, untracked: 0, invested: 0, saved: 0, byCategory: [] };
  for (const t of data.txs) {
    if (monthOf(t.day) !== month) continue;
    if (t.type === 'adjust') {
      if (!invest.has(t.accountId) && t.cents < 0) s.untracked -= t.cents;
      continue;
    }
    if (t.type === 'transfer') {
      s.invested += (invest.has(t.toAccountId ?? '') ? t.cents : 0) - (invest.has(t.accountId) ? t.cents : 0);
      s.saved += (keeps(t.toAccountId, true) ? t.cents : 0) - (keeps(t.accountId, false) ? t.cents : 0);
      continue;
    }
    const group = groupOf(t, cats);
    if (group === 'income') {
      s.income += t.type === 'income' ? t.cents : -t.cents;
      continue;
    }
    const c = spendOf(t, cats);
    if (group === 'fixed') s.fixed += c;
    else s.open += c;
    const key = t.categoryId && cats.has(t.categoryId) ? t.categoryId : undefined;
    // A category can hold both, the monthly ticket and a single trip.
    const rowKey = `${key ?? ''}|${group === 'fixed'}`;
    const row = rows.get(rowKey) ?? { categoryId: key, group, cents: 0, count: 0 };
    row.cents += c;
    if (t.type === 'expense') row.count++;
    rows.set(rowKey, row);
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

export interface Purpose {
  daily: Cents;
  saved: Cents;
  invested: Cents;
}

/** What the money on an account is for. Always adds up to the balance, as the bank shows it. */
export function purposeOf(a: Pick<Account, 'kind' | 'savedCents'>, balance: Cents): Purpose {
  if (a.kind === 'invest') return { daily: 0, saved: 0, invested: balance };
  if (a.savedCents === undefined) return a.kind === 'savings' ? { daily: 0, saved: balance, invested: 0 } : { daily: balance, saved: 0, invested: 0 };
  const saved = Math.min(a.savedCents, Math.max(0, balance));
  return { daily: balance - saved, saved, invested: 0 };
}

/** How far a goal kept on this account is. */
export function goalProgress(a: Account | undefined, balance: Cents): Cents {
  return Math.max(0, a?.savedCents === undefined ? balance : purposeOf(a, balance).saved);
}

/** A share price that went up or down: nothing was spent or earned. */
export const isPriceChange = (tx: Tx, accounts: Account[]): boolean => tx.type === 'adjust' && isInvest(accounts, tx.accountId);

/* ---- Looking back: was it worth it? ---- */

/** Below this a single purchase is not worth a question – several of the same kind are. */
export const RATE_MIN_CENTS = 1000;
export const RATE_MAX = 5;
const BUNDLE_MIN = 3;

/** One question: a single purchase, or small ones of the same category taken together. */
export interface RateItem {
  txs: Tx[];
  categoryId: string | undefined;
  cents: Cents;
}

/** „3-mal Kaffee“ says more than „3-mal Essen gehen“ if all the notes agree. */
export const commonNote = (txs: Tx[]): string | undefined => (txs.every((t) => t.note === txs[0]!.note) ? txs[0]!.note : undefined);

/**
 * Up to five extras to look back on: at least a day old (the first glow is over), at most three
 * weeks (still remembered), biggest first. Small unplanned purchases are the ones people regret
 * most, so they are asked about as a bundle instead of being skipped.
 */
export function toRate(txs: Tx[], cats: CatMap, today: DayKey): RateItem[] {
  const from = addDays(today, -21);
  const items: RateItem[] = [];
  const small = new Map<string | undefined, Tx[]>();
  for (const t of txs) {
    if (t.type !== 'expense' || t.worth || t.recurringId || t.day >= today || t.day < from || groupOf(t, cats) !== 'extra') continue;
    if (t.cents >= RATE_MIN_CENTS) items.push({ txs: [t], categoryId: t.categoryId, cents: t.cents });
    else small.set(t.categoryId, [...(small.get(t.categoryId) ?? []), t]);
  }
  for (const [categoryId, list] of small) {
    if (list.length >= BUNDLE_MIN) items.push({ txs: list, categoryId, cents: list.reduce((a, t) => a + t.cents, 0) });
  }
  return items.sort((a, b) => b.cents - a.cents || (a.txs[0]!.day < b.txs[0]!.day ? 1 : -1)).slice(0, RATE_MAX);
}

export interface WorthRow {
  categoryId: string;
  count: number;
  cents: Cents;
  /** Money that was worth it. In euros, so that twenty coffees do not outweigh one dinner. */
  worthCents: Cents;
}

/** Ratings per category, from three on (fewer say nothing), most regretted first. */
export function worthRows(txs: Tx[]): WorthRow[] {
  const m = new Map<string, WorthRow>();
  for (const t of txs) {
    if (!t.worth || !t.categoryId) continue;
    const r = m.get(t.categoryId) ?? { categoryId: t.categoryId, count: 0, cents: 0, worthCents: 0 };
    r.count++;
    r.cents += t.cents;
    if (t.worth === 'yes') r.worthCents += t.cents;
    m.set(t.categoryId, r);
  }
  return [...m.values()].filter((r) => r.count >= 3).sort((a, b) => a.worthCents / a.cents - b.worthCents / b.cents);
}

/** Everything that was ever rated, and how much of it was worth it. */
export function worthTotal(txs: Tx[]): { cents: Cents; worthCents: Cents } {
  const s = { cents: 0, worthCents: 0 };
  for (const t of txs) {
    if (!t.worth) continue;
    s.cents += t.cents;
    if (t.worth === 'yes') s.worthCents += t.cents;
  }
  return s;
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

/* ---- Putting money aside ---- */

const isSaving = (accounts: Account[], id: string | undefined): boolean => {
  const a = accounts.find((x) => x.id === id);
  return a?.kind === 'savings' || a?.kind === 'invest' || a?.savedCents !== undefined;
};

/** From where to where money not spent can go; null without a savings account. */
export function savingRoute(accounts: Account[], goalAccountId: string | undefined): { from: Account; to: Account } | null {
  const open = accounts.filter((a) => !a.archived);
  const to = open.find((a) => a.id === goalAccountId && isSaving(open, a.id)) ?? open.find((a) => a.kind !== 'invest' && isSaving(open, a.id));
  const from = open.find((a) => a.kind === 'giro' && a.id !== to?.id);
  return to && from ? { from, to } : null;
}

/**
 * The one week a transfer or correction belongs to, so nothing is taken off two weeks. The look back
 * says so itself; a balance corrected on a Monday by hand is about the days before.
 */
const weekOf = (t: Tx): DayKey => t.forWeek ?? weekStart(t.type === 'adjust' ? addDays(t.day, -1) : t.day);

/**
 * What a finished week left over, minus what was already put aside or turned out to be missing.
 * Said only when the week is ending (Sunday evening) or over: before that it would read as permission to spend.
 */
export function leftover(d: Pick<Data, 'txs' | 'accounts' | 'settings'>, cats: CatMap, monday: DayKey, today: DayKey): Cents | null {
  const { weeklyLimitCents: limit, startedAt } = d.settings;
  if (!limit || today < addDays(monday, 6) || (startedAt && dayKey(new Date(startedAt)) > monday)) return null;
  let rest = limit - weekSpend(d.txs, cats, monday);
  for (const t of d.txs) {
    if (weekOf(t) !== monday) continue;
    if (t.type === 'transfer' && !t.recurringId && isSaving(d.accounts, t.toAccountId)) rest -= t.cents;
    if (t.type === 'adjust' && t.cents < 0 && !isInvest(d.accounts, t.accountId)) rest += t.cents;
  }
  return rest >= 500 ? rest : null;
}

const isInvest = (accounts: Account[], id: string): boolean => accounts.find((a) => a.id === id)?.kind === 'invest';

/** Early on what is done motivates more, later what is left (Koo & Fishbach 2012). */
export function goalWords(saved: Cents, goal: Cents): string {
  if (saved >= goal) return `Ziel erreicht: ${euroRound(goal)}`;
  return saved * 2 < goal ? `${euroRound(saved)} von ${euroRound(goal)}` : `Noch ${euroRound(goal - saved)} bis ${euroRound(goal)}`;
}
