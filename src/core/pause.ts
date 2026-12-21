import type { Cents, Settings, Wish, WishReason } from './types';
import { euro } from './money';

/**
 * Waiting times. In the one experiment that compared them, minutes did nothing and about a day
 * lowered the urge to buy – so one day is the minimum. Longer for higher prices is our own rule.
 */
export const WAIT_OPTIONS = [
  { days: 1, label: '1 Tag' },
  { days: 3, label: '3 Tage' },
  { days: 7, label: '1 Woche' },
  { days: 30, label: '1 Monat' },
] as const;

export function defaultWait(cents: Cents): number {
  if (cents < 5_000) return 1;
  if (cents < 20_000) return 3;
  return cents < 100_000 ? 7 : 30;
}

export const isReady = (w: Wish, now: number): boolean => w.status === 'waiting' && now >= w.decideAt;

/** How much of the waiting time is over, 0 to 1. */
export function ripeness(w: Wish, now: number): number {
  const span = w.decideAt - w.createdAt;
  return span <= 0 ? 1 : Math.min(1, Math.max(0, (now - w.createdAt) / span));
}

export function waitLabel(w: Wish, now: number): string {
  const ms = w.decideAt - now;
  if (ms <= 0) return 'Bereit';
  // The app's clock ticks once a minute, so a fresh 3-day wish can be seconds longer than 3 days.
  const h = Math.max(1, Math.ceil((ms - 120_000) / 3_600_000));
  if (h <= 24) return h === 1 ? 'noch 1 Stunde' : `noch ${h} Stunden`;
  return `noch ${Math.ceil(h / 24)} Tage`;
}

const num = (n: number, digits: number) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: digits }).format(n);

/** Price in hours of work: „Etwa 45 Minuten“, „Etwa 2,5 Stunden“, „Etwa 12 Stunden“. */
export function workTime(cents: Cents, hourly: Cents): string {
  const h = cents / hourly;
  if (h < 0.95) {
    const m = Math.max(5, Math.round((h * 60) / 5) * 5);
    return `Etwa ${m} Minuten`;
  }
  const r = h < 10 ? Math.round(h * 2) / 2 : Math.round(h);
  return `Etwa ${num(r, 1)} ${r === 1 ? 'Stunde' : 'Stunden'}`;
}

/**
 * What a price means, at most two lines: hours of work and the thing you are saving for
 * (opportunity cost only registers when the alternative is concrete). If one is missing, the week.
 */
export function priceFacts(cents: Cents, s: Settings, typical: Cents | null): string[] {
  if (cents <= 0) return [];
  const out: string[] = [];
  if (s.hourlyCents) out.push(`${workTime(cents, s.hourlyCents)} Arbeit`);
  if (s.goal && s.goal.cents > 0) {
    const p = (cents / s.goal.cents) * 100;
    // „1 % von Japan“ would make the price look small, the opposite of what this line is for.
    if (p >= 100) out.push(`So viel wie dein ganzes Sparziel „${s.goal.name}“`);
    else if (p >= 5) out.push(`${num(p, 0)} % von deinem Sparziel „${s.goal.name}“`);
  }
  const week = s.weeklyLimitCents ?? typical;
  if (out.length < 2 && week) {
    const r = cents / week;
    const own = !!s.weeklyLimitCents;
    if (r >= 1.75) out.push(`So viel wie ${num(Math.round(r), 0)} ${own ? 'Wochenbudgets' : 'typische Wochen'}`);
    else if (r >= 0.9) out.push(own ? 'Ein ganzes Wochenbudget' : 'So viel wie eine typische Woche');
    else if (r >= 0.1) out.push(`${num(Math.round(r * 20) * 5, 0)} % ${own ? 'deines Wochenbudgets' : 'einer typischen Woche'}`);
  }
  return out;
}

export interface WishStats {
  dropped: number;
  bought: number;
  droppedCents: Cents;
}

export function wishStats(wishes: Wish[]): WishStats {
  const s: WishStats = { dropped: 0, bought: 0, droppedCents: 0 };
  for (const w of wishes) {
    if (w.status === 'dropped') {
      s.dropped++;
      s.droppedCents += w.cents;
    } else if (w.status === 'bought') s.bought++;
  }
  return s;
}

export const REASONS: { value: WishReason; label: string }[] = [
  { value: 'need', label: 'Brauche ich' },
  { value: 'joy', label: 'Macht mir Freude' },
  { value: 'deal', label: 'Ist im Angebot' },
  { value: 'mood', label: 'Einfach Lust drauf' },
];
export const reasonLabel = (r: WishReason): string => REASONS.find((x) => x.value === r)!.label;

/** The reason that most often did not survive the wait; from three decisions on, if at least half were dropped. */
export function reasonInsight(wishes: Wish[]): { reason: WishReason; dropped: number; total: number } | null {
  const rows = REASONS.map(({ value }) => {
    const done = wishes.filter((w) => w.reason === value && w.status !== 'waiting');
    return { reason: value, dropped: done.filter((w) => w.status === 'dropped').length, total: done.length };
  });
  return rows.filter((r) => r.total >= 3 && r.dropped * 2 >= r.total).sort((a, b) => b.dropped / b.total - a.dropped / a.total || b.total - a.total)[0] ?? null;
}

export const wishLine = (w: Wish): string => `${w.name} · ${euro(w.cents)}`;

/** Text shared from a shop („Name https://…“) → name, link and – if it is in there – the price. */
export function parseShared(p: { title?: string | null; text?: string | null; url?: string | null }): {
  name: string;
  link?: string;
} {
  const all = [p.text, p.title].filter((x): x is string => !!x?.trim());
  const link = (p.url || all.join(' ')).match(/https?:\/\/[^\s"<>]+/i)?.[0];
  const clean = (s: string) => s.replace(/https?:\/\/\S+/gi, '').replace(/\s+/g, ' ').trim();
  const name = [p.title ?? '', p.text ?? ''].map(clean).find((s) => s.length > 0) ?? '';
  return { name: name.slice(0, 80).trim(), ...(link ? { link } : {}) };
}
