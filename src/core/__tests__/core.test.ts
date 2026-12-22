import { describe, expect, it } from 'vitest';
import type { Account, Category, Data, Recurring, Tx, Wish } from '../types';
import { centsToInput, euro, parseCents, pressKey, type Key } from '../money';
import { addDays, addMonthsClamped, dayLabel, daysBetween, nearDay, weekStart } from '../time';
import * as S from '../stats';
import * as P from '../pause';
import { dueBookings, following, monthlyReserve, subscriptionToCheck, yearlyCosts } from '../recurring';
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
    expect(euro(-481)).toBe(`−4,81${NB}€`);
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
  it('names near days short', () => {
    const at = (d: string) => nearDay(d, '2026-12-22');
    expect(['2026-12-22', '2026-12-21', '2026-12-19', '2026-12-16'].map(at)).toEqual(['Heute', 'Gestern', 'Samstag', 'Mittwoch']);
    expect(at('2026-12-15')).toMatch(/^15\. Dez/);
    expect(at('2026-12-23')).toMatch(/^23\. Dez/);
  });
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
  it('ripens while it waits', () => {
    expect([P.ripeness(w, -5), P.ripeness(w, 1.5 * 86_400_000), P.ripeness(w, 9e9)]).toEqual([0, 0.5, 1]);
    expect(P.waitLabel(w, 0)).toBe('Noch 3 Tage');
    expect(P.waitLabel(w, -59_000)).toBe('Noch 3 Tage');
    expect(P.waitLabel(w, 2 * 86_400_000)).toBe('Noch 24 Stunden');
    expect(P.waitLabel(w, 3 * 86_400_000 - 1)).toBe('Noch 1 Stunde');
    expect(P.isReady(w, 3 * 86_400_000)).toBe(true);
  });
  it('turns prices into work, goal or weeks', () => {
    expect(P.workTime(1000, 2000)).toBe('Etwa 30 Minuten');
    expect(P.workTime(2000, 2000)).toBe('Etwa 1 Stunde');
    expect(P.workTime(18000, 2000)).toBe('Etwa 9 Stunden');
    expect(P.priceFacts(18000, { hourlyCents: 2000, goal: { name: 'Japan', cents: 150000 } }, 1)).toEqual(['Etwa 9 Stunden Arbeit', '12 % vom Sparziel Japan']);
    // A share too small to be felt is left out; the week says more.
    expect(P.priceFacts(3000, { hourlyCents: 2000, weeklyLimitCents: 15000, goal: { name: 'Japan', cents: 200000 } }, null)).toEqual(['Etwa 1,5 Stunden Arbeit', '20 % vom Wochenbudget']);
    expect(P.priceFacts(30000, {}, 15000)).toEqual(['So viel wie 2 typische Wochen']);
    expect(P.priceFacts(15000, { weeklyLimitCents: 15000 }, null)).toEqual(['Ein ganzes Wochenbudget']);
    expect(P.priceFacts(7500, { weeklyLimitCents: 15000 }, null)).toEqual(['50 % vom Wochenbudget']);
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
    recurring: [{ id: 'r', name: 'Abo', type: 'expense', cents: 5, accountId: 'g', categoryId: 'abos', every: 'month', anchor: '2026-01-01', next: '2027-01-01', checkedAt: 7 }], wishes: [{ id: 'w', name: 'x', cents: 1, createdAt: 1, decideAt: 2, status: 'dropped', decidedAt: 3, reason: 'deal' }],
    settings: { weeklyLimitCents: 15000, goal: { name: 'Japan', cents: 1 }, startedAt: 5, plan: 'x' },
  };
  it('restores exactly what was saved', () => expect(readBackup(writeBackup(data, new Date()))).toEqual(JSON.parse(JSON.stringify(data))));
  it('refuses other files with a readable message', () => {
    expect(readBackup(`{"format":"tresor-sicherung","apps":{"dagobert":${writeBackup(data, new Date())}}}`)).toEqual(JSON.parse(JSON.stringify(data)));
    expect(() => readBackup('{"format":"tresor-sicherung","apps":{}}')).toThrow(/keine Sicherung/);
    expect(() => readBackup('hallo')).toThrow(/keine Sicherung/);
    expect(() => readBackup('{"format":"engram-backup"}')).toThrow(/keine Sicherung/);
  });
  it('writes a csv that spreadsheets read and do not execute', () => {
    const rows = parseCsv(writeCsv(data), ';');
    expect(rows[0]).toHaveLength(8);
    expect(rows.slice(1).map((r) => [r[1], r[2]])).toEqual([['Ausgabe', '-10,00'], ['Erstattung', '10,00'], ['Korrektur', '-12,34']]);
    expect(rows[1]![6]).toBe("'=1+1");
    expect(rows[1]![4]).toBe('Giro; "Haupt"');
  });
});

describe('small purchases, subscriptions, reasons', () => {
  const today = '2026-12-21';
  it('asks about small extras together, from three on', () => {
    const coffee = [1, 2, 3].map((i) => tx({ cents: 390, categoryId: 'essen-gehen', day: `2026-12-1${i}` }));
    expect(S.toRate(coffee.slice(0, 2), cats, today)).toEqual([]);
    const [item] = S.toRate([...coffee, tx({ cents: 200, categoryId: 'lebensmittel', day: '2026-12-11' })], cats, today);
    expect(item).toMatchObject({ cents: 1170, categoryId: 'essen-gehen' });
    expect(item!.txs).toHaveLength(3);
  });
  const abo = (p: Partial<Recurring> = {}): Recurring => ({ id: 'a', name: 'Musik', type: 'expense', cents: 1099, accountId: 'g', categoryId: 'abos', every: 'month', anchor: '2026-06-01', next: '2027-01-01', ...p });
  it('asks for a subscription every 90 days, dearest first, never for rent or a new one', () => {
    const now = new Date('2026-12-21T12:00').getTime();
    const day = 86_400_000;
    expect(subscriptionToCheck([abo(), abo({ id: 'b', cents: 9000, every: 'year' }), abo({ id: 'm', cents: 90000, categoryId: 'wohnen' })], cats, now)?.id).toBe('a');
    expect(subscriptionToCheck([abo({ checkedAt: now - 89 * day })], cats, now)).toBeNull();
    expect(subscriptionToCheck([abo({ checkedAt: now - 91 * day })], cats, now)?.id).toBe('a');
    expect(subscriptionToCheck([abo({ paused: true }), abo({ anchor: '2026-12-01' })], cats, now)).toBeNull();
    expect(monthlyReserve([abo(), abo({ every: 'year', cents: 12000 }), abo({ every: 'quarter', cents: 3000 })])).toBe(2000);
  });
  it('names the reason that rarely survives the wait', () => {
    const w = (reason: Wish['reason'], status: Wish['status']): Wish => ({ id: 'w', name: 'x', cents: 1, createdAt: 0, decideAt: 0, status, ...(reason ? { reason } : {}) });
    expect(P.reasonInsight([w('deal', 'dropped'), w('deal', 'dropped')])).toBeNull();
    expect(P.reasonInsight([w('deal', 'dropped'), w('deal', 'dropped'), w('deal', 'bought'), w('need', 'bought'), w('need', 'bought'), w('need', 'bought'), w('deal', 'waiting')])).toEqual({ reason: 'deal', dropped: 2, total: 3 });
  });
});

describe('putting aside and own yardsticks', () => {
  const accounts: Account[] = [
    { id: 'g', name: 'Giro', kind: 'giro', openingCents: 0, order: 0 },
    { id: 's', name: 'Spar', kind: 'savings', openingCents: 0, order: 1 },
    { id: 'd', name: 'Depot', kind: 'invest', openingCents: 0, order: 2 },
  ];
  const rec = (type: Recurring['type'], cents: number, p: Partial<Recurring> = {}): Recurring => ({ id: type, name: type, type, cents, accountId: 'g', every: 'month', anchor: '2026-01-01', next: '2027-01-01', ...p });
  it('what the income carries per week, only when it can be known', () => {
    expect(S.sustainableWeek([rec('income', 200000)], accounts)).toBeNull();
    expect(S.sustainableWeek([rec('income', 200000), rec('expense', 90000)], accounts)).toBe(25000);
    expect(S.sustainableWeek([rec('income', 200000), rec('expense', 90000), rec('transfer', 30000, { toAccountId: 's' })], accounts)).toBe(18000);
    expect(S.sustainableWeek([rec('income', 80000), rec('expense', 90000)], accounts)).toBeNull();
  });
  it('leftover only after the week, without what is already aside or missing', () => {
    const d = (txs: Tx[], startedAt = 0) => ({ txs, accounts, settings: { weeklyLimitCents: 15000, startedAt } });
    const spent = tx({ accountId: 'g', cents: 9000, day: '2026-12-15' });
    const week = '2026-12-14';
    expect(S.leftover(d([spent]), cats, week, '2026-12-19')).toBeNull();
    expect(S.leftover(d([spent]), cats, week, '2026-12-20')).toBe(6000);
    expect(S.leftover(d([spent]), cats, week, '2026-12-21')).toBe(6000);
    expect(S.leftover(d([spent], new Date('2026-12-17T12:00').getTime()), cats, week, '2026-12-21')).toBeNull();
    const aside = tx({ type: 'transfer', accountId: 'g', toAccountId: 's', cents: 2000, day: '2026-12-16' });
    const missing = tx({ type: 'adjust', accountId: 'g', cents: -1000, day: '2026-12-21' });
    expect(S.leftover(d([spent, aside, missing]), cats, week, '2026-12-21')).toBe(3000);
    expect(S.leftover(d([spent, tx({ accountId: 'g', cents: 5800, day: week })]), cats, week, '2026-12-21')).toBeNull();
  });
  it('takes money put aside or missing off one week only', () => {
    const d = (txs: Tx[]) => ({ txs, accounts, settings: { weeklyLimitCents: 10000, startedAt: 0 } });
    const rest = (txs: Tx[], week: string, today: string) => S.leftover(d(txs), cats, week, today);
    const spent = ['2026-12-01', '2026-12-08'].map((day) => tx({ accountId: 'g', cents: 6000, day }));
    const [one, two] = ['2026-11-30', '2026-12-07'];
    // Week one's rest, put aside in the look back on Monday, does not make week two smaller.
    const aside = tx({ type: 'transfer', accountId: 'g', toAccountId: 's', cents: 4000, day: '2026-12-07', forWeek: one });
    expect(rest([...spent, aside], one, '2026-12-07')).toBeNull();
    expect(rest([...spent, aside], two, '2026-12-14')).toBe(4000);
    const missing = tx({ type: 'adjust', accountId: 'g', cents: -3000, day: '2026-12-07', forWeek: one });
    expect(rest([...spent, missing], one, '2026-12-07')).toBe(1000);
    expect(rest([...spent, missing], two, '2026-12-14')).toBe(4000);
    // Corrected by hand on the Monday: it is about the days before.
    const { forWeek: _, ...byHand } = missing;
    expect(rest([...spent, byHand], one, '2026-12-07')).toBe(1000);
    expect(rest([...spent, byHand], two, '2026-12-14')).toBe(4000);
  });
  it('month: what was put aside, minus what was taken from it again', () => {
    const mixed: Account = { id: 'm', name: 'Zweitkonto', kind: 'giro', openingCents: 0, order: 9, savedCents: 1000 };
    const saved = (...txs: Tx[]) => S.monthSummary({ txs, accounts: [...accounts, mixed], categories: DEFAULT_CATEGORIES }, '2026-12').saved;
    const move = (accountId: string, toAccountId: string, cents: number) => tx({ type: 'transfer', accountId, toAccountId, cents, day: '2026-12-05' });
    expect(saved(move('g', 's', 5000), { ...move('g', 's', 2000), recurringId: 'r' })).toBe(7000);
    expect(saved(move('g', 's', 5000), move('s', 'g', 1500))).toBe(3500);
    expect(saved(move('s', 'g', 1500))).toBe(-1500);
    expect(saved(move('g', 'm', 800), move('m', 'g', 300))).toBe(800);
    expect(saved(move('g', 'd', 800), tx({ type: 'expense', accountId: 's' }))).toBe(0);
  });
  it('never shows someone below their means how much more they could spend', () => {
    expect(S.yardstick(15000, 27000)).toEqual({ cents: 15000, kind: 'typical' });
    expect(S.yardstick(30000, 27000)).toEqual({ cents: 27000, kind: 'sustainable' });
    expect(S.yardstick(null, 27000)).toBeNull();
  });
  it('weighs „worth it“ in euros, not in number of coffees', () => {
    const coffee = Array.from({ length: 10 }, () => tx({ cents: 400, categoryId: 'essen-gehen', worth: 'no' }));
    expect(S.worthRows([...coffee, tx({ cents: 6000, categoryId: 'essen-gehen', worth: 'yes' })])).toEqual([{ categoryId: 'essen-gehen', count: 11, cents: 10000, worthCents: 6000 }]);
    expect(S.commonNote(coffee.map((t) => ({ ...t, note: 'Kaffee' })))).toBe('Kaffee');
    expect(S.commonNote([tx({ note: 'a' }), tx({ note: 'b' })])).toBeUndefined();
  });
  it('finds where saved money goes', () => {
    expect(S.savingRoute(accounts, 'd')).toMatchObject({ from: { id: 'g' }, to: { id: 'd' } });
    expect(S.savingRoute(accounts, undefined)?.to.id).toBe('s');
    expect(S.savingRoute(accounts.slice(0, 1), undefined)).toBeNull();
  });
  it('splits an account by what the money is for, and it always adds up', () => {
    const giro = { kind: 'giro' as const, savedCents: 180000 };
    expect(S.purposeOf(giro, 215000)).toEqual({ daily: 35000, saved: 180000, invested: 0 });
    expect(S.purposeOf(giro, 170000)).toEqual({ daily: 0, saved: 170000, invested: 0 });
    expect(S.purposeOf(giro, -500)).toEqual({ daily: -500, saved: 0, invested: 0 });
    expect(S.purposeOf({ kind: 'giro' }, 1000)).toEqual({ daily: 1000, saved: 0, invested: 0 });
    expect(S.purposeOf({ kind: 'savings' }, 1000)).toEqual({ daily: 0, saved: 1000, invested: 0 });
    expect(S.purposeOf({ kind: 'savings', savedCents: 600 }, 1000)).toEqual({ daily: 400, saved: 600, invested: 0 });
    expect(S.purposeOf({ kind: 'invest' }, 1000)).toEqual({ daily: 0, saved: 0, invested: 1000 });
    expect(S.goalProgress({ ...accounts[0]!, savedCents: 180000 }, 215000)).toBe(180000);
    expect(S.goalProgress(accounts[0], 215000)).toBe(215000);
  });
  it('puts money aside on a partly saved account, never from and to the same one', () => {
    const mixed: Account = { id: 'm', name: 'Zweitkonto', kind: 'giro', openingCents: 0, order: -1, savedCents: 1000 };
    expect(S.savingRoute([mixed, accounts[0]!], undefined)).toMatchObject({ from: { id: 'g' }, to: { id: 'm' } });
    expect(S.savingRoute([mixed], undefined)).toBeNull();
  });
  it('shares: what goes in counts, what the price does is neither income nor spending', () => {
    const plan = tx({ type: 'transfer', accountId: 'g', toAccountId: 'd', cents: 50000 });
    const price = tx({ type: 'adjust', accountId: 'd', cents: -15000 });
    const m = (txs: Tx[]) => S.monthSummary({ txs, accounts, categories: DEFAULT_CATEGORIES }, '2026-12');
    expect(m([plan, price])).toMatchObject({ invested: 50000, income: 0, fixed: 0, open: 0, untracked: 0 });
    expect(m([plan, tx({ type: 'transfer', accountId: 'd', toAccountId: 'g', cents: 20000 })]).invested).toBe(30000);
    expect(m([tx({ type: 'transfer', accountId: 'g', toAccountId: 's' })]).invested).toBe(0);
    expect(S.isPriceChange(price, accounts)).toBe(true);
    expect(S.isPriceChange(tx({ type: 'adjust', accountId: 'g' }), accounts)).toBe(false);
  });
  it('goal: first what is done, later what is left', () => {
    expect(S.goalWords(40000, 100000)).toBe(`400${NB}€ von 1.000${NB}€`);
    expect(S.goalWords(60000, 100000)).toBe(`Noch 400${NB}€ bis 1.000${NB}€`);
    expect(S.goalWords(120000, 100000)).toContain('Ziel erreicht');
  });
  it('before and after: own weeks only, enough of them', () => {
    const weeks = (from: string, k: number, cents: number) => Array.from({ length: k }, (_, i) => tx({ day: addDays(from, i * 7), cents }));
    const start = new Date('2026-08-31T12:00').getTime();
    const later = [...weeks('2026-08-31', 4, 18000), ...weeks('2026-09-28', 4, 12000)];
    expect(S.change(later, cats, '2026-10-26', start)).toEqual({ from: 'start', before: 18000, after: 12000 });
    expect(S.change(later, cats, '2026-10-25', start)).toBeNull();
    expect(S.change([...weeks('2026-07-06', 8, 20000), ...later], cats, '2026-10-26', start)).toEqual({ from: 'import', before: 20000, after: 12000 });
    expect(S.change(later, cats, '2026-10-26', undefined)).toBeNull();
  });
  it('does not claim „nothing spent“ when a refund made up for it', () => {
    const back = tx({ type: 'income', cents: 2000 });
    expect(S.weekHasRefund([tx({}), back], cats, '2026-12-21')).toBe(true);
    expect(S.weekHasRefund([tx({}), tx({ type: 'income', categoryId: 'gehalt' })], cats, '2026-12-21')).toBe(false);
    expect(S.weekHasRefund([back], cats, '2026-12-14')).toBe(false);
    expect(S.frameWords(0, 10000, true)).not.toBe(S.frameWords(0, 10000));
    expect(S.frameWords(5000, 10000, true)).toBe(S.frameWords(5000, 10000));
  });
  it('adds up what was rated and what was worth it', () => {
    expect(S.worthTotal([tx({ cents: 500, worth: 'yes' }), tx({ cents: 300, worth: 'mixed' }), tx({ cents: 200, worth: 'no' }), tx({ cents: 900 })])).toEqual({ cents: 1000, worthCents: 500 });
    expect(S.worthTotal([])).toEqual({ cents: 0, worthCents: 0 });
  });
  it('past the budget there are steps, no failure and no remainder', () => {
    const all = [0, 1, 40, 55, 80, 100, 110, 200].map((x) => S.frameWords(x * 100, 10000));
    expect(new Set(all).size).toBe(all.length);
    for (const s of all) expect(s).not.toMatch(/\d|noch \d|verfehlt|überzogen/);
  });
});
