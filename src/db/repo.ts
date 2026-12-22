import type { Account, Cents, Data, DayKey, Settings, Tx, Wish } from '../core/types';
import type { IvyImport } from '../core/ivy';
import { DEFAULT_CATEGORIES } from '../core/categories';
import { dueBookings } from '../core/recurring';
import { dayKey } from '../core/time';
import { DAY_MS } from '../core/time';
import { db } from './db';

export const newId = (): string => crypto.randomUUID();
const TABLES = [db.accounts, db.categories, db.txs, db.recurring, db.wishes, db.settings];

export async function loadAll(): Promise<Data> {
  return db.transaction('r', TABLES, async () => {
    const [accounts, categories, txs, recurring, wishes, row] = await Promise.all([
      db.accounts.toArray(), db.categories.toArray(), db.txs.toArray(), db.recurring.toArray(), db.wishes.toArray(), db.settings.get('main'),
    ]);
    const { id: _, ...settings } = row ?? { id: 'main' };
    accounts.sort((a, b) => a.order - b.order);
    categories.sort((a, b) => a.order - b.order);
    txs.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : b.createdAt - a.createdAt));
    return { accounts, categories, txs, recurring, wishes, settings };
  });
}

export async function updateSettings(patch: Partial<Settings>): Promise<void> {
  await db.transaction('rw', db.settings, async () => {
    const row = (await db.settings.get('main')) ?? { id: 'main' as const };
    const next = { ...row, ...patch } as Record<string, unknown>;
    for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k];
    await db.settings.put(next as never);
  });
}

/** Returns by how much the saved part really changed: it stops at 0. */
async function grow(accountId: string | undefined, by: Cents): Promise<Cents> {
  const a = await db.accounts.get(accountId ?? '');
  if (a?.savedCents === undefined) return 0;
  const savedCents = Math.max(0, a.savedCents + by);
  await db.accounts.update(a.id, { savedCents });
  return savedCents - a.savedCents;
}

/**
 * Where only a part of an account is saved, that part grows with every transfer to it, however it was
 * entered, and shrinks again when the booking is changed or deleted. Needs `accounts` in the transaction.
 */
async function putTx(tx: Tx): Promise<Tx> {
  await unsave(await db.txs.get(tx.id));
  const { toSaved: _, ...rest } = tx;
  const to = tx.type === 'transfer' ? await db.accounts.get(tx.toAccountId ?? '') : undefined;
  const saved: Tx = to?.savedCents !== undefined ? { ...rest, toSaved: true } : rest;
  if (saved.toSaved) await grow(tx.toAccountId, tx.cents);
  await db.txs.put(saved);
  return saved;
}

const unsave = async (tx: Tx | undefined): Promise<Cents> => (tx?.toSaved ? grow(tx.toAccountId, -tx.cents) : 0);

/** Saves a booking; a wish it fulfils is closed in the same step. Returns it as it was stored. */
export async function saveTx(tx: Tx): Promise<Tx> {
  return db.transaction('rw', db.txs, db.wishes, db.settings, db.accounts, async () => {
    const saved = await putTx(tx);
    if (tx.wishId) await db.wishes.update(tx.wishId, { status: 'bought', decidedAt: Date.now() });
    if (tx.type !== 'adjust') await updateSettings({ lastAccountId: tx.accountId });
    return saved;
  });
}

/** Deletes a booking and returns what is needed to bring it back. */
export async function deleteTx(id: string): Promise<() => Promise<void>> {
  return db.transaction('rw', db.txs, db.wishes, db.accounts, async () => {
    const tx = await db.txs.get(id);
    const unsaved = await unsave(tx);
    const wish = tx?.wishId ? await db.wishes.get(tx.wishId) : undefined;
    await db.txs.delete(id);
    // The purchase did not happen after all, so the wish waits for a decision again.
    if (wish) await db.wishes.put(reopened(wish));
    return () => db.transaction('rw', db.txs, db.wishes, db.accounts, async () => {
      if (tx) {
        await db.txs.put(tx);
        // Exactly what was taken away: the saved part may have been set lower by hand in between
        if (tx.toSaved) await grow(tx.toAccountId, -unsaved);
      }
      if (wish) await db.wishes.put(wish);
    });
  });
}

function reopened(w: Wish): Wish {
  const { decidedAt: _, ...rest } = w;
  return { ...rest, status: 'waiting' };
}

export async function addWish(name: string, cents: Cents, days: number, more: Pick<Wish, 'link' | 'reason'> = {}): Promise<Wish> {
  const now = Date.now();
  const w: Wish = { id: newId(), name, cents, createdAt: now, decideAt: now + days * DAY_MS, status: 'waiting', ...more };
  await db.wishes.put(w);
  return w;
}

export async function dropWish(w: Wish): Promise<() => Promise<void>> {
  await db.wishes.put({ ...w, status: 'dropped', decidedAt: Date.now() });
  return async () => void (await db.wishes.put(w));
}

/** The coin starts over, otherwise it would already look nearly done. */
export async function extendWish(w: Wish, days: number): Promise<() => Promise<void>> {
  const now = Date.now();
  await db.wishes.put({ ...w, waitFrom: now, decideAt: now + days * DAY_MS });
  return async () => void (await db.wishes.put(w));
}

/** Books everything recurring that is due. Safe to call at any time and from two tabs. */
export async function bookDue(now = new Date()): Promise<number> {
  return db.transaction('rw', db.txs, db.recurring, db.accounts, async () => {
    let n = 0;
    for (const r of await db.recurring.toArray()) {
      const { txs, next } = dueBookings(r, dayKey(now), now.getTime());
      if (!txs.length) continue;
      for (const t of txs) await putTx(t);
      await db.recurring.update(r.id, { next });
      n += txs.length;
    }
    return n;
  });
}

export async function reconcile(account: Account, diff: Cents, forWeek?: DayKey): Promise<void> {
  if (diff === 0) return;
  await db.txs.put({ id: newId(), type: 'adjust', cents: diff, day: dayKey(new Date()), createdAt: Date.now(), accountId: account.id, ...(forWeek ? { forWeek } : {}) });
}

export async function setUp(accounts: Account[], settings: Settings): Promise<void> {
  await db.transaction('rw', TABLES, async () => {
    if ((await db.categories.count()) === 0) await db.categories.bulkPut(DEFAULT_CATEGORIES);
    await db.accounts.bulkPut(accounts);
    await updateSettings({ startedAt: Date.now(), ...settings, onboarded: true });
  });
}

/** Adds what is new; bookings that were imported before stay as they are (ratings included). */
export async function applyIvy(im: IvyImport): Promise<{ txs: number; recurring: number }> {
  return db.transaction('rw', TABLES, async () => {
    const known = new Set(await db.txs.toCollection().primaryKeys());
    const fresh = im.txs.filter((t) => !known.has(t.id));
    await db.accounts.bulkPut(im.accounts);
    await db.categories.bulkPut(im.categories);
    await db.txs.bulkPut(fresh);
    const names = new Set((await db.recurring.toArray()).flatMap((r) => [r.id, r.name.trim().toLowerCase()]));
    const regular = im.recurring.filter((r) => !names.has(r.id) && !names.has(r.name.trim().toLowerCase()));
    await db.recurring.bulkPut(regular);
    const startedAt = (await db.settings.get('main'))?.startedAt ?? Date.now();
    await updateSettings({ onboarded: true, startedAt });
    return { txs: fresh.length, recurring: regular.length };
  });
}

export async function replaceAll(d: Data): Promise<void> {
  await db.transaction('rw', TABLES, async () => {
    await Promise.all(TABLES.map((t) => t.clear()));
    await db.accounts.bulkPut(d.accounts);
    await db.categories.bulkPut(d.categories);
    await db.txs.bulkPut(d.txs);
    await db.recurring.bulkPut(d.recurring);
    await db.wishes.bulkPut(d.wishes);
    await db.settings.put({ ...d.settings, id: 'main' });
  });
}

export async function eraseAll(): Promise<void> {
  await db.transaction('rw', TABLES, async () => {
    await Promise.all(TABLES.map((t) => t.clear()));
  });
}
