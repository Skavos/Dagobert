/** Money is always an integer number of cents. Days are local calendar days, `YYYY-MM-DD`. */
export type Cents = number;
export type DayKey = string;

export type AccountKind = 'giro' | 'cash' | 'savings' | 'invest';

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  openingCents: Cents;
  order: number;
  archived?: boolean;
  /**
   * How much of this account is saved; the rest is everyday money. Without it a savings account is
   * saved as a whole and any other account not at all.
   */
  savedCents?: Cents;
}

/**
 * fixed  – rent, insurance, subscriptions: decided once, nothing to decide this week
 * daily  – groceries, transport: needed, but the amount is a choice
 * extra  – eating out, shopping, hobbies: the purchases the app wants you to notice
 * income – salary etc.
 */
export type CategoryGroup = 'fixed' | 'daily' | 'extra' | 'income';

export interface Category {
  id: string;
  name: string;
  icon: string;
  group: CategoryGroup;
  order: number;
  archived?: boolean;
}

export type TxType = 'expense' | 'income' | 'transfer' | 'adjust';
export type Worth = 'yes' | 'mixed' | 'no';

export interface Tx {
  id: string;
  type: TxType;
  /** Positive, except for `adjust`, where the sign is the direction. */
  cents: Cents;
  day: DayKey;
  createdAt: number;
  accountId: string;
  toAccountId?: string;
  /** An income booked on a spending category is a refund and lowers that category. */
  categoryId?: string;
  note?: string;
  worth?: Worth;
  recurringId?: string;
  wishId?: string;
  /** Monday of the week it belongs to if that is not the week of `day`: last week's rest put aside on a Monday. */
  forWeek?: DayKey;
  /** Raised `savedCents` of the target account; changing or deleting the booking takes that back. */
  toSaved?: boolean;
}

export type Every = 'week' | 'month' | 'quarter' | 'year';

export interface Recurring {
  id: string;
  name: string;
  type: 'expense' | 'income' | 'transfer';
  cents: Cents;
  accountId: string;
  toAccountId?: string;
  categoryId?: string;
  every: Every;
  /** First occurrence; keeps the day of month (31st → 30th/28th → 31st). */
  anchor: DayKey;
  /** Next occurrence that has not been booked yet. */
  next: DayKey;
  paused?: boolean;
  /** When „Nutzt du das noch?“ was last answered with yes. */
  checkedAt?: number;
}

/** Why it is tempting right now – noted while it is, read again when the wait is over. */
export type WishReason = 'need' | 'joy' | 'deal' | 'mood';

export type WishStatus = 'waiting' | 'bought' | 'dropped';

export interface Wish {
  id: string;
  name: string;
  cents: Cents;
  link?: string;
  createdAt: number;
  /** Start of the current wait, if it was made longer; `createdAt` stays the day it was entered. */
  waitFrom?: number;
  /** From this moment on the app asks „Willst du es noch?“. */
  decideAt: number;
  status: WishStatus;
  decidedAt?: number;
  reason?: WishReason;
}

export interface Settings {
  weeklyLimitCents?: Cents;
  /** Net pay per hour; turns prices into hours of work. */
  hourlyCents?: Cents;
  /** What you are saving for; with an account, its balance is the progress. */
  goal?: { name: string; cents: Cents; accountId?: string };
  lastAccountId?: string;
  hideBalances?: boolean;
  lastBackupAt?: number;
  /** Monday of the last week that was looked back on (or skipped). */
  checkedWeek?: DayKey;
  welcomeBackAt?: number;
  /** The one recommendation (save first, on a separate account) was seen. */
  savingHintSeen?: boolean;
  onboarded?: boolean;
  /** First day with the app; separates before from after. */
  startedAt?: number;
  /** One resolution for next time, made in the weekly look back. */
  plan?: string;
  /** Hints that were put away: the backup one returns after two weeks, the budget one never. */
  backupHintAt?: number;
  budgetHintSeen?: boolean;
}

export interface Data {
  accounts: Account[];
  categories: Category[];
  txs: Tx[];
  recurring: Recurring[];
  wishes: Wish[];
  settings: Settings;
}
