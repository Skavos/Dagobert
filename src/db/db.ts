import Dexie, { type EntityTable } from 'dexie';
import type { Account, Category, Recurring, Settings, Tx, Wish } from '../core/types';
import { DB_NAME } from '../config';

export interface SettingsRow extends Settings {
  id: 'main';
}

export class AppDB extends Dexie {
  accounts!: EntityTable<Account, 'id'>;
  categories!: EntityTable<Category, 'id'>;
  txs!: EntityTable<Tx, 'id'>;
  recurring!: EntityTable<Recurring, 'id'>;
  wishes!: EntityTable<Wish, 'id'>;
  settings!: EntityTable<SettingsRow, 'id'>;

  constructor(name = DB_NAME) {
    super(name);
    // Schema changes: add a new version(), never edit an old one, never drop data.
    this.version(1).stores({
      accounts: 'id',
      categories: 'id',
      txs: 'id, day, accountId, categoryId',
      recurring: 'id',
      wishes: 'id',
      settings: 'id',
    });
  }
}

export const db = new AppDB();
