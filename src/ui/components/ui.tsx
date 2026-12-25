import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ArrowLeft, ChevronDown, ChevronRight, Plus, X } from 'lucide-react';
import { back } from '../router';
import { Note, type Tone } from './Note';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'outline' | 'text';
/** One filled button per screen; equal alternatives are outlined; ways out are plain text. */
export function Button({ variant = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      {...p}
      className={cx(
        'stamp flex min-h-13 w-full items-center gap-2 rounded-[3px] py-3 text-left text-[1.0625rem] font-bold leading-tight',
        variant !== 'text' && 'px-4',
        variant === 'primary' && 'bg-accent text-accent-ink active:opacity-80 disabled:bg-sunk disabled:text-muted',
        variant === 'outline' && 'border-[1.5px] border-ink active:bg-sunk',
        variant === 'text' && 'underline decoration-[1.5px] underline-offset-4 active:bg-sunk',
        className,
      )}
    />
  );
}

export function IconButton({ label, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" aria-label={label} title={label} {...p} className={cx('flex size-12 shrink-0 items-center justify-center rounded-[3px] active:bg-ink/10', className)} />;
}

/** Chosen is not the same as „do it“: the colour of the note, while the ink stays with the main action. */
export const CHOSEN = 'bg-[var(--note,var(--sunk))] outline-[1.5px] outline-ink -outline-offset-[3px]';

export function Chip({ on, children, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...p}
      className={cx('stamp flex min-h-12 items-center justify-center gap-1.5 rounded-[3px] border-[1.5px] px-4 text-base', on ? `border-ink font-bold ${CHOSEN}` : 'border-line-strong active:bg-sunk', className)}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex overflow-hidden rounded-[3px] border-[1.5px] border-ink">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx('min-h-11 flex-1 px-2 text-[min(1rem,4.2vw)]', o.value === value ? 'bg-ink font-bold text-bg' : 'active:bg-ink/10')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.9375rem] font-semibold">{label}</label>
      {children(id)}
      {hint && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
    </div>
  );
}
export const inputClass = 'min-h-13 w-full rounded-[3px] border-[1.5px] border-line-strong bg-surface px-4 text-base placeholder:text-muted';

export function TextInput({ id, value, onChange, placeholder, autoFocus, maxLength = 80 }: { id?: string; value: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean; maxLength?: number }) {
  return <input id={id} className={inputClass} value={value} placeholder={placeholder} maxLength={maxLength} autoFocus={autoFocus} autoComplete="off" onChange={(e) => onChange(e.target.value)} />;
}

/** Amount as text; the parent parses it with parseCents. `signed` allows overdrafts. */
export function MoneyInput({ id, value, onChange, label, placeholder = '0,00', signed }: { id?: string; value: string; onChange: (v: string) => void; label?: string; placeholder?: string; signed?: boolean }) {
  return (
    <div className="relative">
      <input
        id={id}
        aria-label={label}
        className={cx(inputClass, 'tnum pr-10')}
        inputMode={signed ? 'text' : 'decimal'}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.replace(signed ? /[^\d.,-]/g : /[^\d.,]/g, '').slice(0, 13))}
      />
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted">€</span>
    </div>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={id} className="text-xl font-bold">{title}</h2>
        <IconButton label="Schließen" onClick={onClose} className="-mr-2"><X size={22} aria-hidden /></IconButton>
      </div>
      {children}
    </dialog>
  );
}

/** Screens without the bottom navigation. With a `hero` the note carries it, otherwise only the title bar. */
export function SubPage({ title, fallback = '/', tone, hero, action, children }: { title: string; fallback?: string; tone?: Tone; hero?: ReactNode; action?: ReactNode; children: ReactNode }) {
  // Outside the note, so that it stays when the page scrolls.
  const bar = (
    <header className={cx('sticky top-0 z-10 -mx-5 flex min-h-16 items-center gap-1 px-2 pt-[env(safe-area-inset-top)]', tone ? 'bg-note' : 'bg-bg')}>
      <IconButton label="Zurück" onClick={() => back(fallback)}><ArrowLeft size={24} aria-hidden /></IconButton>
      <h1 className="flex-1 text-xl font-bold leading-tight">{title}</h1>
      {action}
    </header>
  );
  return (
    <main data-tone={tone} className="mx-auto min-h-dvh max-w-lg overflow-x-clip px-5 pb-10">
      {bar}
      {tone ? <Note tone={tone} className="mb-6">{hero}</Note> : <div className="h-2" />}
      {children}
    </main>
  );
}

/** The four main screens: a note with the title and one number, everything else plain below. */
export function TabPage({ title, tone, action, hero, children }: { title: string; tone: Tone; action?: ReactNode; hero: ReactNode; children: ReactNode }) {
  return (
    <main data-tone={tone} className="mx-auto max-w-lg overflow-x-clip px-5 pb-28">
      <Note tone={tone} className="pt-[env(safe-area-inset-top)]">
        <header className="flex min-h-16 items-center justify-between">
          <h1 className="text-xl font-bold">{title}</h1>
          <div className="-mr-3 flex">{action}</div>
        </header>
        {hero}
      </Note>
      {children}
    </main>
  );
}

/** The one big number of a screen. */
export function Figure({ children }: { children: ReactNode }) {
  return <p className="break-words font-num text-[min(3.75rem,15.5vw)] leading-none text-note-ink">{children}</p>;
}

export function Section({ title, action, first, children }: { title: string; action?: ReactNode; first?: boolean; children: ReactNode }) {
  return (
    <section className={first ? 'mt-4' : 'mt-10'}>
      <div className="mb-1 flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Something new, at the end of a list. */
export function AddButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-3 border-t border-line text-left font-bold active:bg-sunk"><Plus size={24} aria-hidden />{children}</button>;
}

/** Rarely needed things stay out of sight until they are asked for. */
export function More({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group mt-10 border-t border-line">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 font-bold active:bg-sunk [&::-webkit-details-marker]:hidden">
        <span className="flex-1">{title}</span>
        <ChevronDown size={20} className="shrink-0 text-muted group-open:rotate-180" aria-hidden />
      </summary>
      {children}
    </details>
  );
}

export function TextLink({ children, onClick, className }: { children: ReactNode; onClick: () => void; className?: string }) {
  return <button type="button" onClick={onClick} className={cx('min-h-12 font-bold underline decoration-[1.5px] underline-offset-4 active:bg-sunk', className)}>{children}</button>;
}

export function RowLink({ children, value, onClick }: { children: ReactNode; value?: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-3 border-b border-line py-2 text-left last:border-0 active:bg-sunk">
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
        <span className="min-w-0 flex-1 basis-[8rem] hyphens-auto break-words">{children}</span>
        {value !== undefined && <span className="tnum ml-auto text-muted">{value}</span>}
      </span>
      <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
    </button>
  );
}
