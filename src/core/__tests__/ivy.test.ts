import { describe, expect, it } from 'vitest';
import { readIvy } from '../ivy';
import { DEFAULT_CATEGORIES } from '../categories';
import { balances, catMap, isRefund } from '../stats';

// Invented data in the exact format of Ivy Wallet's ExportCsvUseCase.
const HEAD = 'Date,Title,Category,Account,Amount,Currency,Type,Transfer Amount,Transfer Currency,To Account,Receive Amount,Receive Currency,Description,Due Date,ID';
const CSV = [
  HEAD,
  '2026-12-01T08:00:00,Gehalt,Einkommen,Hauptkonto,"2,000.00",EUR,INCOME,,,,,,,,a1',
  '2026-12-02T12:30:15,"Pizza, groß",Essen gehen,Hauptkonto,24.50,EUR,EXPENSE,,,,,,"mit ""Freunden""",,a2',
  '2026-12-03T12:00:00,Rückgabe,Shopping,Hauptkonto,19.99,EUR,INCOME,,,,,,,,a3',
  '2026-12-03T12:00:00,Hose,Shopping,Hauptkonto,60.00,EUR,EXPENSE,,,,,,,,a4',
  '2026-12-04T12:00:00,,,Hauptkonto,0.00,EUR,TRANSFER,"1,300.00",EUR,Depot ETF,"1,300.00",EUR,,,a5',
  ',Strom,Rechnungen,Hauptkonto,50.00,EUR,EXPENSE,,,,,,,2027-01-01T00:00:00,a6',
  '2026-12-05T12:00:00,Taxi,Transport,Reisekasse,10.00,USD,EXPENSE,,,,,,,,a7',
].join('\n') + '\n';

describe('Ivy import', () => {
  const im = readIvy(CSV, { accounts: [], categories: DEFAULT_CATEGORIES });
  it('reads bookings, transfers and thousands separators', () => {
    expect(im.txs.map((t) => [t.type, t.cents, t.day])).toEqual([
      ['income', 200000, '2026-12-01'], ['expense', 2450, '2026-12-02'], ['income', 1999, '2026-12-03'], ['expense', 6000, '2026-12-03'], ['transfer', 130000, '2026-12-04'],
    ]);
    expect(im.txs[1]!.note).toBe('Pizza, groß – mit "Freunden"');
    expect([im.planned, im.skipped]).toEqual([1, 1]);
  });
  it('balances add up', () => {
    const b = balances(im.accounts, im.txs);
    expect(im.accounts.map((a) => [a.name, a.kind, b.get(a.id)])).toEqual([['Hauptkonto', 'giro', 200000 - 2450 + 1999 - 6000 - 130000], ['Depot ETF', 'invest', 130000]]);
  });
  it('reuses categories by name, guesses groups, treats money back as a refund', () => {
    expect(im.categories.map((c) => [c.name, c.group])).toEqual([['Einkommen', 'income']]);
    expect(im.txs[2]!.categoryId).toBe('shopping');
    expect(isRefund(im.txs[2]!, catMap([...DEFAULT_CATEGORIES, ...im.categories]))).toBe(true);
  });
  it('balance corrections are neither spending nor income', () => {
    const r = readIvy(`${HEAD}\n2026-12-01T08:00:00,Adjust balance,,Giro,"1,000.00",EUR,INCOME,,,,,,,,b1\n2026-12-02T08:00:00,Adjust balance,,Giro,40.00,EUR,EXPENSE,,,,,,,,b2\n`, { accounts: [], categories: [] });
    expect(r.txs.map((t) => [t.type, t.cents])).toEqual([['adjust', 100000], ['adjust', -4000]]);
    expect(balances(r.accounts, r.txs).get(r.accounts[0]!.id)).toBe(96000);
  });
  it('explains itself when given another file', () => expect(() => readIvy('a,b\n1,2', { accounts: [], categories: [] })).toThrow(/Ivy/));
});
