/** The line patterns of banknotes, as SVG paths. Pure geometry, the same input always gives the same pattern. */

const f = (n: number) => n.toFixed(1);

/** Small number from a text (FNV-1a), so that every wish keeps its own pattern. */
export function seed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** One closed curve in a 100 × 100 box; `turns` rounds make the weave, so it can be drawn in one go. */
export function rosette(n: number, turns: number): string {
  let petals = turns * 2 + 1 + (n % (turns * 2));
  while (gcd(petals, turns) !== 1) petals++;
  const depth = 0.26 + ((n >>> 8) % 5) * 0.035;
  const steps = turns * 72;
  let d = '';
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * 2 * Math.PI * turns;
    const r = 48 * (1 - depth + depth * Math.cos((petals / turns) * t));
    d += `${i ? 'L' : 'M'}${f(50 + r * Math.sin(t))} ${f(50 - r * Math.cos(t))}`;
  }
  return `${d}Z`;
}

/** A band of interwoven waves, `width` × `height`. */
export function band(width: number, height: number, lines: number): string[] {
  return Array.from({ length: lines }, (_, k) => {
    let d = '';
    for (let x = 0; x <= width; x += 3) {
      const swell = 0.62 + 0.38 * Math.cos((x / width) * Math.PI * 6);
      const y = height / 2 + (height / 2 - 1) * swell * Math.sin(x / 17 + (k / lines) * 2 * Math.PI);
      d += `${x ? 'L' : 'M'}${x} ${f(y)}`;
    }
    return d;
  });
}
