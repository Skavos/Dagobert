import { describe, expect, it } from 'vitest';
import { band, rosette, seed } from '../guilloche';

const points = (d: string) => [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
const ids = Array.from({ length: 200 }, (_, i) => `wunsch-${i}`);

describe('rosette', () => {
  it('stays the same for a wish and differs between wishes', () => {
    expect(rosette(seed('a'), 7)).toBe(rosette(seed('a'), 7));
    expect(new Set(ids.map((id) => rosette(seed(id), 7))).size).toBeGreaterThan(40);
  });

  it.each([3, 7])('fits its box and is one closed curve that never repeats a round (%i rounds)', (turns) => {
    for (const id of ids) {
      const d = rosette(seed(id), turns);
      const p = points(d);
      expect(d.match(/M/g)).toHaveLength(1);
      expect(d.endsWith('Z')).toBe(true);
      expect(p.flat().every((n) => n >= 0 && n <= 100)).toBe(true);
      // If petals and rounds shared a factor, the second round would lie on the first.
      const round = p.length / turns;
      expect(p.slice(0, round).some((q, i) => Math.hypot(q[0] - p[i + round]![0], q[1] - p[i + round]![1]) > 1)).toBe(true);
    }
  });
});

describe('band', () => {
  it('fills the width and stays within the height', () => {
    const lines = band(360, 30, 9);
    expect(new Set(lines).size).toBe(9);
    for (const d of lines) {
      const p = points(d);
      expect([p[0]![0], p.at(-1)![0]]).toEqual([0, 360]);
      expect(p.every(([, y]) => y >= 0 && y <= 30)).toBe(true);
    }
  });
});
