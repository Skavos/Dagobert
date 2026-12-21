import type { Account, AccountKind, Category, Tx } from './types';
import { guessCategory } from './categories';
import { parseCsv } from './csv';

/** Column names of Ivy Wallet's own CSV export. */
const COLUMNS = ['Date', 'Title', 'Category', 'Account', 'Amount', 'Currency', 'Type', 'Transfer Amount', 'To Account', 'Receive Amount', 'Description', 'ID'] as const;
type Column = (typeof COLUMNS)[number];

export interface IvyImport {
  accounts: Account[];
  categories: Category[];
  txs: Tx[];
  /** Planned payments that have not happened yet. */
  planned: number;
  /** Rows in another currency or with unreadable values. */
  skipped: number;
}

/** Ivy writes „1,234.50“ (English grouping). */
function amount(s: string): number | null {
  if (!/^\d[\d,]*(\.\d+)?$/.test(s)) return null;
  return Math.round(Number(s.replace(/,/g, '')) * 100);
}

function kindOf(name: string): AccountKind {
  if (/aktien|depot|etf|invest|stock|crypto|krypto/i.test(name)) return 'invest';
  if (/bargeld|cash|bar$|geldbeutel|portemonnaie/i.test(name)) return 'cash';
  if (/spar|tagesgeld|saving|festgeld/i.test(name)) return 'savings';
  return 'giro';
}

const slug = (s: string) => s.trim().toLowerCase();

/**
 * Ivy export → our data. Accounts and categories are matched by name with what already exists.
 * Ivy stores opening balances as bookings, so accounts start at 0. Throws a readable message if
 * the file is something else.
 */
export function readIvy(text: string, existing: { accounts: Account[]; categories: Category[] }): IvyImport {
  const [head, ...rows] = parseCsv(text);
  const at = new Map((head ?? []).map((h, i) => [h.trim(), i]));
  if (!COLUMNS.every((c) => at.has(c))) {
    throw new Error('Das ist kein Ivy-Wallet-Export. In Ivy: Einstellungen → „Als CSV exportieren“.');
  }
  const get = (r: string[], c: Column) => (r[at.get(c)!] ?? '').trim();

  const accByName = new Map(existing.accounts.map((a) => [slug(a.name), a]));
  const newAcc: Account[] = [];
  const account = (name: string): Account => {
    let a = accByName.get(slug(name));
    if (!a) {
      a = { id: `ivy-acc:${slug(name)}`, name, kind: kindOf(name), openingCents: 0, order: accByName.size };
      accByName.set(slug(name), a);
      newAcc.push(a);
    }
    return a;
  };

  const usage = new Map<string, { out: boolean; in: boolean }>();
  for (const r of rows) {
    const n = slug(get(r, 'Category'));
    const u = usage.get(n) ?? { out: false, in: false };
    if (get(r, 'Type') === 'EXPENSE') u.out = true;
    if (get(r, 'Type') === 'INCOME') u.in = true;
    usage.set(n, u);
  }
  const catByName = new Map(existing.categories.map((c) => [slug(c.name), c]));
  const newCat: Category[] = [];
  const category = (name: string): Category => {
    let c = catByName.get(slug(name));
    if (!c) {
      const u = usage.get(slug(name)) ?? { out: true, in: false };
      c = { id: `ivy-cat:${slug(name)}`, name, order: catByName.size, ...guessCategory(name, u.out, u.in) };
      catByName.set(slug(name), c);
      newCat.push(c);
    }
    return c;
  };

  const out: IvyImport = { accounts: newAcc, categories: newCat, txs: [], planned: 0, skipped: 0 };
  for (const r of rows) {
    const date = get(r, 'Date');
    const type = get(r, 'Type');
    if (!date) {
      out.planned++;
      continue;
    }
    const cents = amount(get(r, type === 'TRANSFER' ? 'Transfer Amount' : 'Amount'));
    const valid =
      /^\d{4}-\d{2}-\d{2}/.test(date) && cents !== null && get(r, 'ID') && get(r, 'Account') &&
      ['EXPENSE', 'INCOME', 'TRANSFER'].includes(type) && (type !== 'TRANSFER' || get(r, 'To Account'));
    if (!valid || (get(r, 'Currency') || 'EUR') !== 'EUR') {
      out.skipped++;
      continue;
    }
    if (cents === 0) continue;
    const note = [get(r, 'Title'), get(r, 'Description')].filter(Boolean).join(' – ');
    const cat = get(r, 'Category');
    // Ivy books balance corrections (and opening balances) as income or expense with this title.
    if (get(r, 'Title') === 'Adjust balance' && !cat && type !== 'TRANSFER') {
      out.txs.push({
        id: `ivy:${get(r, 'ID')}`, type: 'adjust', cents: type === 'INCOME' ? cents! : -cents!, day: date.slice(0, 10),
        createdAt: new Date(date).getTime() || 0, accountId: account(get(r, 'Account')).id,
      });
      continue;
    }
    out.txs.push({
      id: `ivy:${get(r, 'ID')}`,
      type: type.toLowerCase() as 'expense' | 'income' | 'transfer',
      cents: cents!,
      day: date.slice(0, 10),
      createdAt: new Date(date).getTime() || 0,
      accountId: account(get(r, 'Account')).id,
      ...(type === 'TRANSFER' ? { toAccountId: account(get(r, 'To Account')).id } : {}),
      ...(cat && type !== 'TRANSFER' ? { categoryId: category(cat).id } : {}),
      ...(note ? { note } : {}),
    });
  }
  return out;
}
