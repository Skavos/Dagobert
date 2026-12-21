import { describe, expect, it } from 'vitest';
import type { Account, Category, Data, Recurring, Tx, Wish } from '../types';
import { centsToInput, euro, parseCents, pressKey, type Key } from '../money';
import { addDays, addMonthsClamped, dayLabel, daysBetween, weekStart } from '../time';
import * as S from '../stats';
import * as P from '../pause';
import { dueBookings, following, yearlyCosts } from '../recurring';
import { readBackup, writeBackup, writeCsv } from '../backup';
import { parseCsv } from '../csv';
import { DEFAULT_CATEGORIES } from '../categories';

const cats = S.catMap(DEFAULT_CATEGORIES);
let n = 0;
const tx = (p: Partial<Tx>): Tx => ({ id: `t${n++}`, type: 'expense', cents: 1000, day: '2026-12-21', createdAt: 0, accountId: 'giro', categoryId: 'shopping', ...p });
const NB = '\u00a0';

describe('money', () => {
  it.each([
    ['12,50', 1250], ['12.5', 1250], ['1.234', 123400], ['1.234,56', 123456], ['12', 1200], [',5', 50],
    ['0', 0], ['-3,20', -320], [`8${NB}€`, 800], ['12,345', null], ['1,2,3', null], ['', null], ['abc', null], ['1.23.4', null], ['9999999', null],
  ])('reads %s', (t, c) => expect(parseCents(t)).toBe(c));
  it('round-trips every cent amount', () => {
    for (let c = -250; c < 250; c++) expect(parseCents(centsToInput(c) || '0')).toBe(c);
    expect(euro(123456)).toBe(`1.234,56${NB}€`);
  });
  it('keypad never produces an unreadable amount', () => {
    const type = (s: string) => [...s].reduce((v, k) => pressKey(v, (k === '<' ? 'back' : k) as Key), '');
    expect(type('0012,505')).toBe('12,50');
    expect(type(',5')).toBe('0,5');
    expect(type('12,,3<4')).toBe('12,4');
    expect(type('12345678')).toBe('123456');
    expect(type('<')).toBe('');
  });
});

describe('time', () => {
  it('weeks start on Monday, also over DST and year end', () => {
    expect(weekStart('2026-12-21')).toBe('2026-12-21');
    expect(weekStart('2026-12-27')).toBe('2026-12-21');
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
  });
  it('clamps months', () => {
    expect(addMonthsClamped('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonthsClamped('2026-01-31', 2)).toBe('2026-03-31');
    expect(addMonthsClamped('2028-02-29', 12)).toBe('2029-02-28');
  });
  it('labels days', () => {
    expect(dayLabel('2026-12-20', '2026-12-21')).toBe('Gestern');
    expect(dayLabel('2026-12-19', '2026-12-21')).toBe('Samstag, 19. Dezember');
  });
});

describe('week and month', () => {
  it('counts everyday and extras, subtracts refunds, leaves out fixed costs, salary, transfers and corrections', () => {
    const txs = [
      tx({ cents: 5000 }), tx({ cents: 2000, categoryId: 'lebensmittel' }), tx({ cents: 90000, categoryId: 'wohnen' }),
      tx({ type: 'income', cents: 1500 }), tx({ type: 'income', cents: 200000, categoryId: 'gehalt' }),
      tx({ type: 'transfer', cents: 30000, toAccountId: 'spar', categoryId: undefined }), tx({ type: 'adjust', cents: -700, categoryId: undefined }),
      tx({ cents: 999, day: '2026-12-20' }), tx({ cents: 300, categoryId: undefined }),
    ];
    expect(S.weekSpend(txs, cats, '2026-12-21')).toBe(5000 + 2000 - 1500 + 300);
    const m = S.monthSummary({ txs, categories: DEFAULT_CATEGORIES, accounts: [{ id: 'giro', kind: 'giro' } as Account] }, '2026-12');
    expect(m).toMatchObject({ income: 200000, fixed: 90000, open: 5800 + 999, untracked: 700 });
    expect(m.byCategory.reduce((a, r) => a + r.cents, 0)).toBe(m.open + m.fixed);
    expect(m.byCategory.find((r) => r.categoryId === 'shopping')).toMatchObject({ cents: 5000 - 1500 + 999, count: 2 });
  });
  it('a week full of refunds is zero, not negative', () => {
    expect(S.weekSpend([tx({ type: 'income', cents: 9900 })], cats, '2026-12-21')).toBe(0);
  });
  it('typical week is the median of complete weeks and ignores the partial first one', () => {
    const at = (day: string, cents: number) => tx({ day, cents });
    const three = [at('2026-11-25', 1), at('2026-11-30', 10000), at('2026-12-07', 90000), at('2026-12-14', 12000), at('2026-12-21', 5)];
    expect(S.typicalWeek(three, cats, '2026-12-21')).toBe(12000);
    expect(S.typicalWeek(three.slice(2), cats, '2026-12-21')).toBeNull();
    expect(S.typicalWeek([], cats, '2026-12-21')).toBeNull();
    expect(S.weekSeries([], cats, '2026-12-21', 8)).toEqual([]);
    expect(S.weekSeries(three, cats, '2026-12-21', 8)).toHaveLength(5);
  });
  it('the frame is described without a remaining amount', () => {
    for (let s = 0; s < 40000; s += 137) expect(S.frameWords(s, 15000)).not.toMatch(/\d|übrig|noch \d/);
  });
  it('balances follow every booking type', () => {
    const acc = [{ id: 'giro', openingCents: 10000 }, { id: 'spar', openingCents: 0 }] as Account[];
    const b = S.balances(acc, [tx({}), tx({ type: 'income', cents: 500 }), tx({ type: 'transfer', cents: 2000, toAccountId: 'spar' }), tx({ type: 'adjust', cents: -50 })]);
    expect([b.get('giro'), b.get('spar')]).toEqual([10000 - 1000 + 500 - 2000 - 50, 2000]);
  });
});

describe('looking back', () => {
  it('asks about at most five recent extras, never about today, small or fixed things', () => {
    const many = Array.from({ length: 9 }, (_, i) => tx({ day: '2026-12-18', cents: 2000 + i }));
    const no = [tx({}), tx({ day: '2026-12-18', cents: 999 }), tx({ day: '2026-11-20' }), tx({ day: '2026-12-18', categoryId: 'wohnen', cents: 99999 }), tx({ day: '2026-12-18', worth: 'yes', cents: 99999 })];
    const r = S.toRate([...no, ...many], cats, '2026-12-21');
    expect(r.map((t) => t.cents)).toEqual([2008, 2007, 2006, 2005, 2004]);
  });
  it('week check: Sunday evening to Wednesday', () => {
    const at = (s: string) => S.weekToCheck(new Date(s), s.slice(0, 10));
    expect(at('2026-12-20T16:00')).toBeNull();
    expect(at('2026-12-20T17:00')).toBe('2026-12-14');
    expect(at('2026-12-21T09:00')).toBe('2026-12-14');
    expect(at('2026-12-23T09:00')).toBe('2026-12-14');
    expect(at('2026-12-24T09:00')).toBeNull();
  });
  it('automatic bookings do not count as using the app', () => {
    const now = Date.UTC(2026, 11, 21);
    expect(S.daysSinceEntry([tx({ createdAt: now - 6 * 86_400_000 }), tx({ createdAt: now, recurringId: 'r' })], now)).toBe(6);
    expect(S.daysSinceEntry([], now)).toBeNull();
  });
});

describe('pause', () => {
  const w: Wish = { id: 'w', name: 'Kopfhörer', cents: 18000, createdAt: 0, decideAt: 3 * 86_400_000, status: 'waiting' };
  it('waits at least a day, longer for more money', () => {
    expect([0, 4999, 5000, 19999, 20000, 100000].map(P.defaultWait)).toEqual([1, 1, 3, 3, 7, 30]);
  });
  it('ripens from copper to patina', () => {
    expect([P.patina(w, -5), P.patina(w, 1.5 * 86_400_000), P.patina(w, 9e9)]).toEqual([0, 0.5, 1]);
    expect(P.waitLabel(w, 0)).toBe('noch 3 Tage');
    expect(P.waitLabel(w, -59_000)).toBe('noch 3 Tage');
    expect(P.waitLabel(w, 2 * 86_400_000)).toBe('noch 24 Stunden');
    expect(P.waitLabel(w, 3 * 86_400_000 - 1)).toBe('noch 1 Stunde');
    expect(P.isReady(w, 3 * 86_400_000)).toBe(true);
  });
  it('turns prices into work, goal or weeks', () => {
    expect(P.workTime(1000, 2000)).toBe('≈ 30 Minuten');
    expect(P.workTime(2000, 2000)).toBe('≈ 1 Stunde');
    expect(P.workTime(18000, 2000)).toBe('≈ 9 Stunden');
    expect(P.priceFacts(18000, { hourlyCents: 2000, goal: { name: 'Japan', cents: 200000 } }, 1)).toEqual(['≈ 9 Stunden Arbeit', '9 % von „Japan“']);
    expect(P.priceFacts(30000, {}, 15000)).toEqual(['So viel wie 2-mal deine typische Woche']);
    expect(P.priceFacts(15000, { weeklyLimitCents: 15000 }, null)).toEqual(['So viel wie ein ganzer Wochenrahmen']);
    expect(P.priceFacts(7500, { weeklyLimitCents: 15000 }, null)).toEqual(['50 % deines Wochenrahmens']);
    expect(P.priceFacts(18000, {}, null)).toEqual([]);
  });
  it('reads what shops share', () => {
    expect(P.parseShared({ title: 'Kopfhörer X', text: 'https://shop.example/x?a=1' })).toEqual({ name: 'Kopfhörer X', link: 'https://shop.example/x?a=1' });
    expect(P.parseShared({ text: 'Schau mal: Lampe https://a.example/l' })).toEqual({ name: 'Schau mal: Lampe', link: 'https://a.example/l' });
    expect(P.parseShared({})).toEqual({ name: '' });
  });
});

describe('recurring', () => {
  const r: Recurring = { id: 'm', name: 'Miete', type: 'expense', cents: 70000, accountId: 'giro', categoryId: 'wohnen', every: 'month', anchor: '2026-01-31', next: '2026-01-31' };
  it('keeps the 31st', () => {
    const { txs, next } = dueBookings(r, '2026-04-30', 0);
    expect(txs.map((t) => t.day)).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
    expect(next).toBe('2026-05-31');
    expect(dueBookings({ ...r, next }, '2026-04-30', 0).txs).toEqual([]);
    expect(dueBookings({ ...r, paused: true }, '2026-04-30', 0).txs).toEqual([]);
  });
  it('other rhythms', () => {
    expect(following({ every: 'week', anchor: '2026-12-21' }, '2026-12-28')).toBe('2027-01-04');
    expect(following({ every: 'quarter', anchor: '2026-11-30' }, '2026-11-30')).toBe('2027-02-28');
    expect(following({ every: 'year', anchor: '2028-02-29' }, '2028-02-29')).toBe('2029-02-28');
    expect(yearlyCosts([r, { ...r, every: 'year', cents: 100 }, { ...r, type: 'income' }, { ...r, paused: true }])).toBe(12 * 70000 + 100);
  });
});

describe('backup and csv', () => {
  const data: Data = {
    accounts: [{ id: 'giro', name: 'Giro; "Haupt"', kind: 'giro', openingCents: 5, order: 0 }],
    categories: DEFAULT_CATEGORIES as Category[],
    txs: [tx({ note: '=1+1', worth: 'no' }), tx({ type: 'income', note: 'zurück' }), tx({ type: 'adjust', cents: -1234, categoryId: undefined })],
    recurring: [], wishes: [{ id: 'w', name: 'x', cents: 1, createdAt: 1, decideAt: 2, status: 'dropped', decidedAt: 3 }],
    settings: { weeklyLimitCents: 15000, goal: { name: 'Japan', cents: 1 } },
  };
  it('restores exactly what was saved', () => expect(readBackup(writeBackup(data, new Date()))).toEqual(JSON.parse(JSON.stringify(data))));
  it('refuses other files with a readable message', () => {
    expect(() => readBackup('hallo')).toThrow(/kein Backup/);
    expect(() => readBackup('{"format":"engram-backup"}')).toThrow(/kein gültiges Backup/);
  });
  it('writes a csv that spreadsheets read and do not execute', () => {
    const rows = parseCsv(writeCsv(data), ';');
    expect(rows[0]).toHaveLength(8);
    expect(rows.slice(1).map((r) => [r[1], r[2]])).toEqual([['Ausgabe', '-10,00'], ['Erstattung', '10,00'], ['Abgleich', '-12,34']]);
    expect(rows[1]![6]).toBe("'=1+1");
    expect(rows[1]![4]).toBe('Giro; "Haupt"');
  });
});
