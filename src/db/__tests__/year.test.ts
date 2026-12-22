import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../db';
import * as R from '../repo';
import { readBackup, writeBackup } from '../../core/backup';
import { balances, catMap, monthSummary, purposeOf, weekSeries, weekSpend } from '../../core/stats';
import { addDays, addMonth, dayKey, monthOf, weekStart } from '../../core/time';
import type { Account, Data, DayKey, Recurring, Tx } from '../../core/types';

/** A made-up year with random bookings, checked against a second, much simpler way of counting. */
const random = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const ACCOUNTS: Account[] = [
  { id: 'giro', name: 'Giro', kind: 'giro', openingCents: 123456, order: 0 },
  { id: 'bar', name: 'Bar', kind: 'cash', openingCents: 5000, order: 1 },
  { id: 'spar', name: 'Sparen', kind: 'savings', openingCents: 0, order: 2 },
  { id: 'teil', name: 'Teils', kind: 'giro', openingCents: 50000, order: 3, savedCents: 20000 },
  { id: 'akt', name: 'Aktien', kind: 'invest', openingCents: 10000, order: 4 },
];
const FIXED: Recurring[] = [
  { id: 'miete', name: 'Miete', type: 'expense', cents: 40000, accountId: 'giro', categoryId: 'wohnen', every: 'month', anchor: '2026-01-31', next: '2026-01-31' },
  { id: 'lohn', name: 'Lohn', type: 'income', cents: 150000, accountId: 'giro', categoryId: 'gehalt', every: 'month', anchor: '2026-01-01', next: '2026-01-01' },
  { id: 'woche', name: 'Kurs', type: 'expense', cents: 900, accountId: 'bar', categoryId: 'freizeit', every: 'week', anchor: '2026-01-05', next: '2026-01-05' },
  { id: 'dauer', name: 'Zurücklegen', type: 'transfer', cents: 5000, accountId: 'giro', toAccountId: 'teil', every: 'quarter', anchor: '2026-01-15', next: '2026-01-15' },
];
const plain = (d: Data) => JSON.parse(JSON.stringify({ ...d, settings: undefined, txs: [...d.txs].sort((a, b) => (a.id < b.id ? -1 : 1)) }));

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 0, 1, 12));
  await R.eraseAll();
  await R.setUp(ACCOUNTS, {});
  await db.recurring.bulkPut(FIXED);
});
afterEach(() => vi.useRealTimers());

describe('a whole year', () => {
  it.each([1, 2, 3])('balances, weeks, months and the saved part agree with a second count (%i)', async (seed) => {
    const r = random(seed);
    const pick = <T,>(xs: T[]): T => xs[Math.floor(r() * xs.length)]!;
    const cats = (await R.loadAll()).categories.map((c) => c.id);
    const own = new Map<string, Tx>();
    let saved = 20000;
    let n = 0;
    for (let day: DayKey = '2026-01-01'; day <= '2026-12-31'; day = addDays(day, 1)) {
      const [y, m, d] = day.split('-').map(Number) as [number, number, number];
      vi.setSystemTime(new Date(y, m - 1, d, Math.floor(r() * 24), 30));
      expect(dayKey(new Date())).toBe(day);
      // Not opened every day: what was due in between is still booked on its own day
      if (r() < 0.4) continue;
      const before = await R.loadAll();
      await R.bookDue();
      expect(await R.bookDue()).toBe(0);
      const known = new Set(before.txs.map((t) => t.id));
      for (const t of (await R.loadAll()).txs) {
        if (known.has(t.id)) continue;
        own.set(t.id, t);
        if (t.toAccountId === 'teil') saved += t.cents;
      }
      for (let i = Math.floor(r() * 3); i > 0; i--) {
        const what = r();
        if (what < 0.75 || own.size === 0) {
          const type = pick<Tx['type']>(['expense', 'expense', 'expense', 'income', 'transfer', 'adjust']);
          const from = pick(ACCOUNTS).id;
          const cents = 1 + Math.floor(r() * 9000);
          const tx: Tx = {
            id: `t${n++}`, type, cents: type === 'adjust' && r() < 0.5 ? -cents : cents, day: addDays(day, -Math.floor(r() * 5)), createdAt: Date.now(), accountId: from,
            ...(type === 'transfer' ? { toAccountId: pick(ACCOUNTS.filter((a) => a.id !== from)).id } : {}),
            ...(type === 'expense' || type === 'income' ? { categoryId: pick(cats) } : {}),
          };
          await R.saveTx(tx);
          own.set(tx.id, tx);
          if (tx.toAccountId === 'teil') saved += tx.cents;
        } else if (what < 0.88) {
          const old = pick([...own.values()]);
          const { toSaved: _, ...rest } = old;
          const next = { ...rest, cents: Math.abs(old.cents) + 100 };
          await R.saveTx(next);
          own.set(next.id, next);
          if (old.toAccountId === 'teil') saved += next.cents - old.cents;
        } else {
          const old = pick([...own.values()]);
          const state = plain(await R.loadAll());
          const undo = await R.deleteTx(old.id);
          if (r() < 0.5) {
            await undo();
            expect(plain(await R.loadAll())).toEqual(state);
          } else {
            own.delete(old.id);
            if (old.toAccountId === 'teil') saved -= old.cents;
          }
        }
      }
    }
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59));
    await R.bookDue();
    const data = await R.loadAll();
    for (const t of data.txs) {
      if (own.has(t.id)) continue;
      own.set(t.id, t);
      if (t.toAccountId === 'teil') saved += t.cents;
    }
    const mine = [...own.values()];
    expect(data.txs).toHaveLength(mine.length);

    const bal = balances(data.accounts, data.txs);
    for (const a of ACCOUNTS) {
      let c = a.openingCents;
      for (const t of mine) {
        if (t.accountId === a.id) c += t.type === 'income' || t.type === 'adjust' ? t.cents : -t.cents;
        if (t.type === 'transfer' && t.toAccountId === a.id) c += t.cents;
      }
      expect(bal.get(a.id)).toBe(c);
      const p = purposeOf(data.accounts.find((x) => x.id === a.id)!, c);
      expect(p.daily + p.saved + p.invested).toBe(c);
    }
    expect(data.accounts.find((a) => a.id === 'teil')!.savedCents).toBe(saved);

    // Every cent of the year is in exactly one month: money in, minus money out, is the change of all balances
    let change = 0;
    for (let m = '2025-12'; m <= '2026-12'; m = addMonth(m, 1)) {
      const s = monthSummary(data, m);
      expect(s.byCategory.reduce((x, c) => x + c.cents, 0)).toBe(s.fixed + s.open);
      change += s.income - s.fixed - s.open;
    }
    const adjusted = mine.filter((t) => t.type === 'adjust').reduce((x, t) => x + t.cents, 0);
    const start = ACCOUNTS.reduce((x, a) => x + a.openingCents, 0);
    expect([...bal.values()].reduce((x, c) => x + c, 0)).toBe(start + change + adjusted);

    // The bar of a week and its number are the same sum
    const cm = catMap(data.categories);
    const weeks = weekSeries(data.txs, cm, '2026-12-31', 60);
    expect(weeks.length).toBeGreaterThan(50);
    for (const w of weeks) {
      expect(w.monday).toBe(weekStart(w.monday));
      expect(w.cents).toBe(weekSpend(data.txs, cm, w.monday));
    }
    expect(readBackup(writeBackup(data, new Date()))).toEqual(JSON.parse(JSON.stringify(data)));
  });

  it('fixed costs: 12 months, last of the month kept, a deleted one does not come back', async () => {
    vi.setSystemTime(new Date(2026, 6, 10, 8));
    await R.bookDue();
    await R.deleteTx('r:miete:2026-06-30');
    vi.setSystemTime(new Date(2026, 11, 31, 8));
    await R.bookDue();
    const rent = (await R.loadAll()).txs.filter((t) => t.recurringId === 'miete').map((t) => t.day).sort();
    expect(rent).toEqual(['01-31', '02-28', '03-31', '04-30', '05-31', '07-31', '08-31', '09-30', '10-31', '11-30', '12-31'].map((d) => `2026-${d}`));
    expect(new Set(rent.map(monthOf)).size).toBe(11);
  });

  it('undo is exact even when the saved part was set lower by hand', async () => {
    await R.saveTx({ id: 'x', type: 'transfer', cents: 30000, day: '2026-01-02', createdAt: 1, accountId: 'giro', toAccountId: 'teil' });
    await db.accounts.update('teil', { savedCents: 10000 });
    const undo = await R.deleteTx('x');
    expect((await db.accounts.get('teil'))!.savedCents).toBe(0);
    await undo();
    expect((await db.accounts.get('teil'))!.savedCents).toBe(10000);
  });
});
