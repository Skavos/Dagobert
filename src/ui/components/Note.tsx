import { useId, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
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

/**
 * The wave band is the scale: what is used up is printed in ink. Without a value it is only the
 * edge of the note. The words next to it say the same for everyone who does not see it.
 */
export function Band({ value }: { value?: number | undefined }) {
  const id = useId();
  const part = Math.min(1, Math.max(0, value ?? 0));
  const paths = LINES.map((d, i) => <path key={i} d={d} vectorEffect="non-scaling-stroke" />);
  return (
    <svg aria-hidden className="block h-7.5 w-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" fill="none">
      <g stroke="var(--note-line)" strokeWidth="0.9">{paths}</g>
      {part > 0 && (
        <>
          <clipPath id={id}><rect width={W * part} height={H} /></clipPath>
          <g clipPath={`url(#${id})`} stroke="var(--note-ink)" strokeWidth="1.9">{paths}</g>
          <path d={`M${Math.min(W - 1, W * part)} 0V${H}`} stroke="var(--note-ink)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </>
      )}
    </svg>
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
