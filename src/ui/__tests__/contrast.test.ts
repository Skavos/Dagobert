import { describe, expect, it } from 'vitest';
import css from '../tokens.css?raw';

const blocks = [...css.matchAll(/\{([^{}]*)\}/g)].map((m) => Object.fromEntries([...m[1]!.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((x) => [x[1]!, x[2]!])));
const [light, darkAuto, dark] = blocks as Record<string, string>[];

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
};

const NOTES = ['week', 'wish', 'look', 'bank'];
const TEXT = [
  ['ink', 'bg'], ['ink', 'surface'], ['ink', 'sunk'], ['muted', 'bg'], ['muted', 'surface'], ['muted', 'sunk'], ['bg', 'ink'], ['accent-ink', 'accent'],
  ...NOTES.flatMap((n) => [['ink', n], [`${n}-ink`, n]]),
];
const SHAPES = [
  ['line-strong', 'bg'], ['line-strong', 'surface'], ['ink', 'bar-soft'], ['accent', 'bg'],
  // The printed part of the band against the unprinted lines, and the rosette on the plain page.
  ...NOTES.map((n) => [`${n}-ink`, `${n}-line`]), ...NOTES.map((n) => [`${n}-ink`, 'bg']),
];

describe.each([['hell', light!], ['dunkel', dark!]])('Kontrast %s', (_, t) => {
  it.each(TEXT)('%s auf %s ≥ 7', (a, b) => expect(ratio(t[a!]!, t[b!]!)).toBeGreaterThanOrEqual(7));
  it.each(SHAPES)('%s auf %s ≥ 3', (a, b) => expect(ratio(t[a!]!, t[b!]!)).toBeGreaterThanOrEqual(3));
});
it('both dark blocks are the same', () => expect(darkAuto).toEqual(dark));
