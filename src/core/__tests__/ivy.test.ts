import { describe, expect, it } from 'vitest';
import { readIvy } from '../ivy';
import { DEFAULT_CATEGORIES } from '../categories';
import { decodeText } from '../csv';
import { following } from '../recurring';
import { balances, catMap, isRefund, monthSummary, weekSpend } from '../stats';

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

const TODAY = '2026-12-10';
const read = (...rows: string[]) => readIvy([HEAD, ...rows].join('\n'), { accounts: [], categories: [] }, TODAY);
const plan = (title: string, cat: string, cents: string, due: string, type = 'EXPENSE') => `,${title},${cat},Giro,${cents},EUR,${type},,,,,,,${due}T11:00:00,${title}${due}`;

describe('Ivy import', () => {
  const im = readIvy(CSV, { accounts: [], categories: DEFAULT_CATEGORIES }, TODAY);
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
    const r = readIvy(`${HEAD}\n2026-12-01T08:00:00,Adjust balance,,Giro,"1,000.00",EUR,INCOME,,,,,,,,b1\n2026-12-02T08:00:00,Adjust balance,,Giro,40.00,EUR,EXPENSE,,,,,,,,b2\n`, { accounts: [], categories: [] }, TODAY);
    expect(r.txs.map((t) => [t.type, t.cents])).toEqual([['adjust', 100000], ['adjust', -4000]]);
    expect(balances(r.accounts, r.txs).get(r.accounts[0]!.id)).toBe(96000);
  });
  it('also when they carry a category', () => {
    expect(read('2026-12-01T08:00:00,Adjust balance,Aktien,Depot,40.00,EUR,EXPENSE,,,,,,,,b3').txs[0]!.type).toBe('adjust');
  });
  it('reads the UTF-16 file that Ivy really writes, and UTF-8', () => {
    const be = new Uint8Array([0xfe, 0xff, ...[...CSV].flatMap((c) => [c.charCodeAt(0) >> 8, c.charCodeAt(0) & 255])]);
    const le = new Uint8Array([0xff, 0xfe, ...[...CSV].flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8])]);
    for (const bytes of [be, le, be.slice(2), le.slice(2), new TextEncoder().encode(CSV), new TextEncoder().encode(`\uFEFF${CSV}`)]) {
      expect(readIvy(decodeText(bytes), { accounts: [], categories: DEFAULT_CATEGORIES }, TODAY)).toEqual(im);
    }
    expect(decodeText(new Uint8Array([0x47, 0x72, 0xf6, 0xdf, 0x65]))).toBe('Größe');
  });
  it('turns planned payments into regular ones', () => {
    const r = read(
      plan('Miete', 'Rechnungen', '700.00', '2027-02-01'), plan('Miete', 'Rechnungen', '700.00', '2027-01-01'), plan('Miete', 'Rechnungen', '700.00', '2027-03-01'),
      plan('Gehalt', 'Einkommen', '"1,900.00"', '2027-01-30', 'INCOME'), plan('Gehalt', 'Einkommen', '"1,900.00"', '2027-02-28', 'INCOME'), plan('Gehalt', 'Einkommen', '"1,900.00"', '2027-03-28', 'INCOME'),
      plan('Radio', 'Rechnungen', '50.00', '2027-03-15'), plan('Radio', 'Rechnungen', '50.00', '2027-06-15'),
      plan('Einmalig', 'Rechnungen', '9.00', '2027-03-15'), plan('Verpasst', 'Rechnungen', '9.00', '2026-11-01'), plan('Verpasst', 'Rechnungen', '9.00', '2026-12-01'),
    );
    expect(r.recurring.map((x) => [x.name, x.type, x.cents, x.every, x.next])).toEqual([
      ['Miete', 'expense', 70000, 'month', '2027-01-01'], ['Gehalt', 'income', 190000, 'month', '2027-01-30'], ['Radio', 'expense', 5000, 'quarter', '2027-03-15'],
    ]);
    expect(following(r.recurring[1]!, '2027-02-28')).toBe('2027-03-30');
    expect(r.planned).toBe(3);
  });
  it('fixed costs, lent money and shares stay out of the week', () => {
    const r = read(
      '2026-12-07T08:00:00,Leihwagen,Transport,Giro,300.00,EUR,EXPENSE,,,,,,,,c1', '2026-12-08T08:00:00,Taxi,Transport,Giro,12.00,EUR,EXPENSE,,,,,,,,c2',
      '2026-12-08T08:00:00,,Loans,Giro,100.00,EUR,EXPENSE,,,,,,,,c3',
      '2026-12-08T08:00:00,Zinsen,Aktien & Zinsen,Giro,80.00,EUR,INCOME,,,,,,,,c4', '2026-12-08T08:00:00,Anteil,Aktien & Zinsen,Giro,50.00,EUR,EXPENSE,,,,,,,,c5',
      plan('Leihwagen', 'Transport', '300.00', '2027-01-07'), plan('Leihwagen', 'Transport', '300.00', '2027-02-07'),
    );
    expect(weekSpend(r.txs, catMap(r.categories), '2026-12-07')).toBe(1200);
    const m = monthSummary(r, '2026-12');
    expect([m.income, m.fixed, m.open]).toEqual([3000, 40000, 1200]);
  });
  it('explains itself when given another file', () => expect(() => readIvy('a,b\n1,2', { accounts: [], categories: [] }, TODAY)).toThrow(/Ivy/));
});
