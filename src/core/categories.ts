import type { Category, CategoryGroup } from './types';

export const GROUP_LABEL: Record<CategoryGroup, string> = {
  extra: 'Extras',
  daily: 'Alltag',
  fixed: 'Fixkosten',
  income: 'Einnahmen',
};

const c = (id: string, name: string, icon: string, group: CategoryGroup, order: number): Category => ({ id, name, icon, group, order });

export const DEFAULT_CATEGORIES: Category[] = [
  c('lebensmittel', 'Lebensmittel', 'basket', 'daily', 0),
  c('essen-gehen', 'Essen gehen', 'food', 'extra', 1),
  c('shopping', 'Shopping', 'bag', 'extra', 2),
  c('mobilitaet', 'Mobilität', 'train', 'daily', 3),
  c('freizeit', 'Freizeit', 'ticket', 'extra', 4),
  c('drogerie', 'Drogerie', 'drop', 'daily', 5),
  c('gesundheit', 'Gesundheit', 'health', 'daily', 6),
  c('geschenke', 'Geschenke', 'gift', 'extra', 7),
  c('reisen', 'Reisen', 'plane', 'extra', 8),
  c('wohnen', 'Wohnen', 'home', 'fixed', 9),
  c('abos', 'Abos', 'repeat', 'fixed', 10),
  c('versicherung', 'Versicherung', 'shield', 'fixed', 11),
  c('gehalt', 'Gehalt', 'work', 'income', 12),
  c('sonstiges', 'Sonstige Einnahme', 'coins', 'income', 13),
];

const HINTS: [RegExp, CategoryGroup, string][] = [
  [/gehalt|lohn|einkommen|salary|income|bafög|kindergeld|zinsen|dividende/i, 'income', 'work'],
  [/miete|wohn|rent|nebenkosten|strom|energie/i, 'fixed', 'home'],
  // Money lent or paid back is no purchase to look back on.
  [/darlehen|loan|kredit|schuld/i, 'fixed', 'coins'],
  [/rechnung|gebühr|bills|fees|versicher|insur|vertrag|internet|handy/i, 'fixed', 'shield'],
  [/abo|subscr|stream/i, 'fixed', 'repeat'],
  [/lebensmittel|einkauf|supermarkt|grocer/i, 'daily', 'basket'],
  [/transport|mobil|auto|car|bahn|tank|sprit|benzin|fuel|fahr/i, 'daily', 'train'],
  [/gesund|health|arzt|apotheke/i, 'daily', 'health'],
  [/drogerie|pflege|beauty|hygiene/i, 'daily', 'drop'],
  [/essen|food|drink|restaurant|café|cafe|kaffee|getränk/i, 'extra', 'food'],
  [/shopping|kleid|cloth|technik|elektronik/i, 'extra', 'bag'],
  [/geschenk|gift|spende/i, 'extra', 'gift'],
  [/reise|urlaub|travel|holiday/i, 'extra', 'plane'],
  [/freizeit|hobby|spaß|entertain|unterhaltung|sport|kino|party/i, 'extra', 'ticket'],
];

/** Best guess for an imported category; can be corrected in the settings. */
export function guessCategory(name: string, usedForExpense: boolean, usedForIncome: boolean): { group: CategoryGroup; icon: string } {
  for (const [re, group, icon] of HINTS) {
    if (!re.test(name)) continue;
    if (group === 'income' && usedForExpense && !usedForIncome) continue;
    return { group, icon };
  }
  return usedForIncome && !usedForExpense ? { group: 'income', icon: 'coins' } : { group: 'extra', icon: 'tag' };
}
