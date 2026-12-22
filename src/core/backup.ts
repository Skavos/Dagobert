import { z } from 'zod';
import { APP_NAME } from '../config';
import type { Data } from './types';
import { catMap, isRefund } from './stats';
import { csvCell } from './csv';

export const BACKUP_FORMAT = 'dagobert-backup';

const id = z.string().min(1);
const cents = z.number().int();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.number();

const schema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(1),
  exportedAt: z.string(),
  data: z.object({
    accounts: z.array(z.object({ id, name: z.string(), kind: z.enum(['giro', 'cash', 'savings', 'invest']), openingCents: cents, order: z.number(), archived: z.boolean().optional(), savedCents: cents.optional() })),
    categories: z.array(z.object({ id, name: z.string(), icon: z.string(), group: z.enum(['fixed', 'daily', 'extra', 'income']), order: z.number(), archived: z.boolean().optional() })),
    txs: z.array(z.object({
      id, type: z.enum(['expense', 'income', 'transfer', 'adjust']), cents, day, createdAt: time, accountId: id,
      toAccountId: id.optional(), categoryId: id.optional(), note: z.string().optional(),
      worth: z.enum(['yes', 'mixed', 'no']).optional(), recurringId: id.optional(), wishId: id.optional(), forWeek: day.optional(), toSaved: z.boolean().optional(),
    })),
    recurring: z.array(z.object({
      id, name: z.string(), type: z.enum(['expense', 'income', 'transfer']), cents, accountId: id, toAccountId: id.optional(),
      categoryId: id.optional(), every: z.enum(['week', 'month', 'quarter', 'year']), anchor: day, next: day, paused: z.boolean().optional(), checkedAt: time.optional(),
    })),
    wishes: z.array(z.object({
      id, name: z.string(), cents, link: z.string().optional(), createdAt: time, waitFrom: time.optional(), decideAt: time,
      status: z.enum(['waiting', 'bought', 'dropped']), decidedAt: time.optional(), reason: z.enum(['need', 'joy', 'deal', 'mood']).optional(),
    })),
    settings: z.object({
      weeklyLimitCents: cents.optional(), hourlyCents: cents.optional(), goal: z.object({ name: z.string(), cents, accountId: id.optional() }).optional(),
      lastAccountId: id.optional(), hideBalances: z.boolean().optional(), lastBackupAt: time.optional(),
      checkedWeek: day.optional(), welcomeBackAt: time.optional(), savingHintSeen: z.boolean().optional(), onboarded: z.boolean().optional(),
      startedAt: time.optional(), plan: z.string().optional(), backupHintAt: time.optional(), budgetHintSeen: z.boolean().optional(),
    }),
  }),
});

export function writeBackup(data: Data, now: Date): string {
  return JSON.stringify({ format: BACKUP_FORMAT, version: 1, exportedAt: now.toISOString(), data }, null, 1);
}

export function readBackup(text: string): Data {
  let json: unknown;
  try {
    json = JSON.parse(text);
    // One file for all own apps (Tresor): take Dagobert's part.
    const common = json as { format?: string; apps?: { dagobert?: unknown } } | null;
    if (common?.format === 'tresor-sicherung') json = common.apps?.dagobert;
  } catch {
    throw new Error(`Das ist keine Sicherung aus ${APP_NAME}.`);
  }
  const r = schema.safeParse(json);
  if (!r.success) throw new Error(`Das ist keine Sicherung aus ${APP_NAME}.`);
  return r.data.data as Data;
}

const TYPE_LABEL = { expense: 'Ausgabe', income: 'Einnahme', transfer: 'Umbuchung', adjust: 'Korrektur' } as const;
const WORTH_LABEL = { yes: 'ja', mixed: 'geht so', no: 'nein' } as const;

/** For spreadsheets: semicolons and decimal comma, as a German Excel expects. */
export function writeCsv(data: Data): string {
  const cats = catMap(data.categories);
  const acc = new Map(data.accounts.map((a) => [a.id, a.name]));
  const rows = [...data.txs]
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.createdAt - b.createdAt))
    .map((t) => {
      const sign = t.type === 'expense' ? -1 : 1;
      return [
        t.day,
        isRefund(t, cats) ? 'Erstattung' : TYPE_LABEL[t.type],
        ((sign * t.cents) / 100).toFixed(2).replace('.', ','),
        csvCell(cats.get(t.categoryId ?? '')?.name ?? ''),
        csvCell(acc.get(t.accountId) ?? ''),
        csvCell(acc.get(t.toAccountId ?? '') ?? ''),
        csvCell(t.note ?? ''),
        t.worth ? WORTH_LABEL[t.worth] : '',
      ].join(';');
    });
  return ['\uFEFFDatum;Art;Betrag;Kategorie;Konto;Auf Konto;Notiz;Gelohnt', ...rows].join('\r\n') + '\r\n';
}
