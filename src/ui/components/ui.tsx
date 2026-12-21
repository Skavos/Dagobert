import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ArrowLeft, ChevronRight, X } from 'lucide-react';
import { back } from '../router';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'outline' | 'text';
/** One filled button per screen; equal alternatives are outlined; ways out are plain text. */
export function Button({ variant = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      {...p}
      className={cx(
        'flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-semibold leading-tight',
        variant === 'primary' && 'bg-accent text-accent-ink active:opacity-85 disabled:bg-sunk disabled:text-muted',
        variant === 'outline' && 'border border-line-strong active:bg-sunk',
        variant === 'text' && 'text-accent active:bg-sunk',
        className,
      )}
    />
  );
}

export function IconButton({ label, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" aria-label={label} title={label} {...p} className={cx('flex size-12 shrink-0 items-center justify-center rounded-full active:bg-sunk', className)} />;
}

export function Chip({ on, children, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...p}
      className={cx('flex min-h-12 items-center justify-center gap-1.5 rounded-full border px-4 text-[0.9375rem]', on ? 'border-accent bg-accent-soft font-semibold' : 'border-line-strong active:bg-sunk', className)}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full bg-sunk p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx('min-h-11 flex-1 rounded-full px-2 text-[min(0.9375rem,4vw)]', o.value === value ? 'bg-surface font-semibold shadow-sm' : 'text-muted')}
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
export const inputClass = 'min-h-13 w-full rounded-2xl border border-line-strong bg-surface px-4 text-base placeholder:text-muted';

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
        <h2 id={id} className="font-num text-xl font-bold">{title}</h2>
        <IconButton label="Schließen" onClick={onClose} className="-mr-2"><X size={22} aria-hidden /></IconButton>
      </div>
      {children}
    </dialog>
  );
}

/** Screens without the bottom navigation. */
export function SubPage({ title, fallback = '/', action, children }: { title: string; fallback?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto min-h-dvh max-w-lg px-5 pb-10">
      <header className="sticky top-0 z-10 -mx-5 mb-2 flex min-h-16 items-center gap-1 bg-bg px-2 pt-[env(safe-area-inset-top)]">
        <IconButton label="Zurück" onClick={() => back(fallback)}><ArrowLeft size={24} aria-hidden /></IconButton>
        <h1 className="flex-1 font-num text-xl font-bold">{title}</h1>
        {action}
      </header>
      {children}
    </main>
  );
}

export function TabPage({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-lg px-5 pb-36 pt-[env(safe-area-inset-top)]">
      <header className="flex min-h-18 items-center justify-between">
        <h1 className="font-num text-[1.625rem] font-bold">{title}</h1>
        <div className="-mr-3 flex">{action}</div>
      </header>
      {children}
    </main>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-8">
      <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function RowLink({ children, value, onClick }: { children: ReactNode; value?: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-3 border-b border-line py-2 text-left last:border-0 active:bg-sunk">
      <span className="min-w-0 flex-1 hyphens-auto break-words">{children}</span>
      {value !== undefined && <span className="tnum text-muted">{value}</span>}
      <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
    </button>
  );
}
