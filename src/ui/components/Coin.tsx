/**
 * The one flourish of the app: a coin that turns from copper to patina while a wish waits.
 * `ripe` runs from 0 to 1; the ring shows the same value for people who do not see the colour.
 */
export function Coin({ ripe, size = 44 }: { ripe: number; size?: number }) {
  const r = 21;
  const around = 2 * Math.PI * r;
  const fill = `color-mix(in oklab, var(--coin-old) ${Math.round(ripe * 100)}%, var(--coin-new))`;
  return (
    <svg className="coin shrink-0" width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r={r} fill="none" stroke="var(--line)" strokeWidth="3" />
      <circle
        cx="24" cy="24" r={r} fill="none" stroke={fill} strokeWidth="3" strokeLinecap="round"
        strokeDasharray={`${around * ripe} ${around}`} transform="rotate(-90 24 24)" opacity={ripe > 0.01 ? 1 : 0}
      />
      <circle cx="24" cy="24" r="16" style={{ fill }} />
      <circle cx="24" cy="24" r="12" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.5" />
    </svg>
  );
}
