import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db';
import * as R from '../repo';
import { readIvy } from '../../core/ivy';
import { readBackup, writeBackup } from '../../core/backup';
import type { Tx } from '../../core/types';

const giro = { id: 'giro', name: 'Giro', kind: 'giro' as const, openingCents: 0, order: 0 };
const tx = (p: Partial<Tx> = {}): Tx => ({ id: R.newId(), type: 'expense', cents: 500, day: '2026-12-21', createdAt: 1, accountId: 'giro', ...p });

beforeEach(async () => {
  await R.eraseAll();
  await R.setUp([giro], { weeklyLimitCents: 100 });
});

describe('repo', () => {
  it('sets up categories once and keeps settings', async () => {
    await R.setUp([], {});
    const d = await R.loadAll();
    expect(d.categories).toHaveLength(14);
    expect(d.settings).toEqual({ weeklyLimitCents: 100, onboarded: true, startedAt: expect.any(Number) });
    await R.updateSettings({ weeklyLimitCents: undefined });
    expect((await R.loadAll()).settings).toEqual({ onboarded: true, startedAt: expect.any(Number) });
  });
  it('putting aside raises the saved part, undo takes both back, a backup keeps it', async () => {
    await db.accounts.put({ ...giro, id: 'm', name: 'Zweitkonto', savedCents: 1000 });
    const undo = await R.setAside(tx({ id: 'a', type: 'transfer', toAccountId: 'm', cents: 250 }));
    expect((await db.accounts.get('m'))!.savedCents).toBe(1250);
    expect(readBackup(writeBackup(await R.loadAll(), new Date())).accounts.find((a) => a.id === 'm')!.savedCents).toBe(1250);
    await undo();
    expect((await db.accounts.get('m'))!.savedCents).toBe(1000);
    expect(await db.txs.count()).toBe(0);
  });
  it('buying closes the wish, deleting the purchase reopens it, undo restores both', async () => {
    const w = await R.addWish('Lampe', 500, 1);
    const t = tx({ wishId: w.id });
    await R.saveTx(t);
    expect((await db.wishes.get(w.id))!.status).toBe('bought');
    const undo = await R.deleteTx(t.id);
    expect(await db.wishes.get(w.id)).toEqual(w);
    await undo();
    expect((await db.wishes.get(w.id))!.status).toBe('bought');
    expect(await db.txs.get(t.id)).toEqual(t);
  });
  it('books recurring payments once, even when called twice at the same time', async () => {
    await db.recurring.put({ id: 'm', name: 'Miete', type: 'expense', cents: 1, accountId: 'giro', every: 'month', anchor: '2026-10-01', next: '2026-10-01' });
    await Promise.all([R.bookDue(new Date(2026, 11, 21)), R.bookDue(new Date(2026, 11, 21))]);
    expect((await R.loadAll()).txs.map((t) => t.day)).toEqual(['2026-12-01', '2026-11-01', '2026-10-01']);
    // A booking deleted by hand does not come back.
    await R.deleteTx('r:m:2026-12-01');
    await R.bookDue(new Date(2026, 11, 22));
    expect(await db.txs.count()).toBe(2);
  });
  it('importing the same Ivy file twice changes nothing', async () => {
    const csv = 'Date,Title,Category,Account,Amount,Currency,Type,Transfer Amount,Transfer Currency,To Account,Receive Amount,Receive Currency,Description,Due Date,ID\n2026-12-01T08:00:00,x,Hobby,Giro,5.00,EUR,EXPENSE,,,,,,,,a1\n';
    const run = async () => R.applyIvy(readIvy(csv, await R.loadAll(), '2026-12-10'));
    expect(await run()).toEqual({ txs: 1, recurring: 0 });
    await db.txs.update('ivy:a1', { worth: 'yes' });
    expect(await run()).toEqual({ txs: 0, recurring: 0 });
    const d = await R.loadAll();
    expect(d.txs).toMatchObject([{ accountId: 'giro', worth: 'yes' }]);
    expect(d.accounts).toHaveLength(1);
    expect(d.categories).toHaveLength(15);
  });
  it('backup → erase → restore gives the same data', async () => {
    await R.saveTx(tx());
    await R.addWish('x', 1, 1);
    const before = await R.loadAll();
    const file = writeBackup(before, new Date());
    await R.eraseAll();
    await R.replaceAll(readBackup(file));
    expect(await R.loadAll()).toEqual(before);
  });
});
