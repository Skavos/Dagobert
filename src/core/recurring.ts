import type { Category, Cents, DayKey, Every, Recurring, Tx } from './types';
import { addDays, addMonthsClamped, DAY_MS, monthOf, toDate } from './time';

const MONTHS: Record<Exclude<Every, 'week'>, number> = { month: 1, quarter: 3, year: 12 };
export const PER_YEAR: Record<Every, number> = { week: 52, month: 12, quarter: 4, year: 1 };
export const EVERY_LABEL: Record<Every, string> = {
  week: 'wöchentlich',
  month: 'monatlich',
  quarter: 'vierteljährlich',
  year: 'jährlich',
};

/** The occurrence after `day`; monthly steps count from the anchor so the 31st survives February. */
export function following(r: Pick<Recurring, 'every' | 'anchor'>, day: DayKey): DayKey {
  if (r.every === 'week') return addDays(day, 7);
  const step = MONTHS[r.every];
  const [ay = 0, am = 0] = monthOf(r.anchor).split('-').map(Number);
  const [dy = 0, dm = 0] = monthOf(day).split('-').map(Number);
  return addMonthsClamped(r.anchor, (dy - ay) * 12 + (dm - am) + step);
}

/** Everything due up to today. Ids are derived from the day, so booking twice changes nothing. */
export function dueBookings(r: Recurring, today: DayKey, now: number): { txs: Tx[]; next: DayKey } {
  const txs: Tx[] = [];
  let next = r.next;
  while (!r.paused && next <= today && txs.length < 600) {
    txs.push({
      id: `r:${r.id}:${next}`,
      type: r.type,
      cents: r.cents,
      day: next,
      createdAt: now,
      accountId: r.accountId,
      ...(r.toAccountId ? { toAccountId: r.toAccountId } : {}),
      ...(r.categoryId ? { categoryId: r.categoryId } : {}),
      note: r.name,
      recurringId: r.id,
    });
    next = following(r, next);
  }
  return { txs, next };
}

export const yearly = (r: Pick<Recurring, 'cents' | 'every'>): Cents => r.cents * PER_YEAR[r.every];

export function yearlyCosts(rs: Recurring[]): Cents {
  return rs.filter((r) => r.type === 'expense' && !r.paused).reduce((a, r) => a + yearly(r), 0);
}

/** A month's share of the bills that do not come every month, so they do not arrive as a surprise. */
export function monthlyReserve(rs: Recurring[]): Cents {
  return Math.round(yearlyCosts(rs.filter((r) => r.every === 'quarter' || r.every === 'year')) / 12);
}

const ASK_AGAIN = 90 * DAY_MS;

/** The dearest subscription to ask „Nutzt du das noch?“ about: at least a month old, every 90 days. */
export function subscriptionToCheck(rs: Recurring[], cats: Map<string, Category>, now: number): Recurring | null {
  return (
    rs
      .filter((r) => r.type === 'expense' && !r.paused && cats.get(r.categoryId ?? '')?.icon === 'repeat')
      .filter((r) => now - toDate(r.anchor).getTime() > 30 * DAY_MS && now - (r.checkedAt ?? 0) > ASK_AGAIN)
      .sort((a, b) => yearly(b) - yearly(a))[0] ?? null
  );
}
