import type { Cents, DayKey, Every, Recurring, Tx } from './types';
import { addDays, addMonthsClamped, monthOf } from './time';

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
