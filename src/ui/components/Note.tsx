import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { band, rosette, seed } from '../../core/guilloche';

export type Tone = 'week' | 'wish' | 'look' | 'bank';

/** A coloured note across the full width. There is one per screen, at the top, with its one number. */
export function Note({ tone, children, className = '' }: { tone: Tone; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // The browser's status bar continues the note.
  useLayoutEffect(() => {
    const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const before = metas.map((m) => m.content);
    const colour = ref.current && getComputedStyle(ref.current).backgroundColor;
    if (colour) metas.forEach((m) => (m.content = colour));
    return () => metas.forEach((m, i) => (m.content = before[i]!));
  }, [tone]);
  return <div ref={ref} data-tone={tone} className={`relative -mx-5 bg-note px-5 ${className}`}>{children}</div>;
}

const W = 360;
const H = 30;
const LINES = band(W, H, 9);

/** What each band showed last while the app has been open. */
const printed = new Map<string, number>();
const share = (v: number | undefined) => Math.min(1, Math.max(0, v ?? 0));

/**
 * The wave band is the scale: what is used up is printed in ink. Without a value it is only the
 * edge of the note. The words next to it say the same for everyone who does not see it.
 *
 * It prints on from `from`, or from what the band called `name` showed last. So a purchase and money
 * put aside can be seen moving; a band that did not change stands still.
 */
export function Band({ value, name, from }: { value?: number | undefined; name?: string; from?: number }) {
  const part = share(value);
  const ink = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(() => share(from ?? (name && value !== undefined ? printed.get(name) : undefined) ?? value));
  useLayoutEffect(() => {
    // The old state has to be laid out once, or there is nothing to move from.
    ink.current?.getBoundingClientRect();
    setShown(part);
    if (name && value !== undefined) printed.set(name, part);
  }, [part, name, value]);
  const waves = (stroke: string, width: number) => (
    <svg className="block h-7.5 w-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" fill="none" stroke={stroke} strokeWidth={width}>
      {LINES.map((d, i) => <path key={i} d={d} vectorEffect="non-scaling-stroke" />)}
    </svg>
  );
  return (
    <div aria-hidden className="relative overflow-hidden">
      {waves('var(--note-line)', 0.9)}
      {(part > 0 || shown > 0) && (
        <>
          <div ref={ink} className="print absolute inset-0" style={{ clipPath: `inset(0 ${100 - shown * 100}% 0 0)` }}>{waves('var(--note-ink)', 1.9)}</div>
          <div className="print absolute inset-y-0 -left-0.5 w-full border-l-2 border-note-ink" style={{ translate: `${shown * 100}% 0` }} />
        </>
      )}
    </div>
  );
}

/**
 * Every wish has its own rosette. It draws itself while the wish waits (`ripe` 0 to 1) and is
 * complete when it is time to decide.
 */
export function Rosette({ id, ripe, size = 48, className = '' }: { id: string; ripe: number; size?: number; className?: string }) {
  const big = size > 80;
  const d = useMemo(() => rosette(seed(id), big ? 7 : 3), [id, big]);
  const w = (100 / size) * (big ? 1 : 1.25);
  return (
    <svg aria-hidden className={`shrink-0 ${className}`} width={size} height={size} viewBox="0 0 100 100" fill="none" strokeLinejoin="round">
      <path d={d} stroke="var(--note-line, var(--line-strong))" strokeWidth={w * 0.6} opacity="0.7" />
      <path d={d} className="draw" stroke="var(--note-ink, var(--ink))" strokeWidth={w * 1.2} pathLength={1} strokeDasharray={`${ripe} 1`} opacity={ripe > 0.005 ? 1 : 0} />
    </svg>
  );
}
