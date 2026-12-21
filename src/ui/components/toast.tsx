import { useEffect, useSyncExternalStore } from 'react';

interface Toast {
  id: number;
  text: string;
  undo?: () => unknown;
}
let current: Toast | null = null;
const subs = new Set<() => void>();
const set = (t: Toast | null) => {
  current = t;
  subs.forEach((s) => s());
};

export const toast = (text: string, undo?: () => unknown): void => set({ id: Date.now(), text, ...(undo ? { undo } : {}) });

export function ToastHost() {
  const t = useSyncExternalStore((cb) => (subs.add(cb), () => void subs.delete(cb)), () => current);
  useEffect(() => {
    if (!t) return;
    const id = window.setTimeout(() => set(null), t.undo ? 7000 : 4000);
    return () => window.clearTimeout(id);
  }, [t]);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(104px+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-lg justify-center px-4">
      {t && (
        <div key={t.id} className="toast-in flex min-h-12 items-center gap-2 rounded-2xl bg-ink py-1 pl-4 pr-2 text-[0.9375rem] text-bg shadow-lg">
          <span className="py-2 pr-2">{t.text}</span>
          {t.undo && (
            <button className="pointer-events-auto min-h-11 shrink-0 rounded-xl px-3 font-semibold underline underline-offset-4" onClick={() => { void t.undo?.(); set(null); }}>
              Rückgängig
            </button>
          )}
        </div>
      )}
    </div>
  );
}
