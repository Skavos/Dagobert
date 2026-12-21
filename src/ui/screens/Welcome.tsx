import { useRef, useState } from 'react';
import type { Account } from '../../core/types';
import { parseCents } from '../../core/money';
import { APP_NAME } from '../../config';
import { newId, setUp } from '../../db/repo';
import { importIvyFile, restoreFile } from '../files';
import { Button, Chip, MoneyInput } from '../components/ui';
import { Coin } from '../components/Coin';
import { toast } from '../components/toast';

const LIMITS = [7_500, 10_000, 15_000, 20_000];

/** One screen, everything optional: start first, refine later. */
export function Welcome() {
  const [giro, setGiro] = useState('');
  const [cash, setCash] = useState('');
  const [limit, setLimit] = useState<number | undefined>();
  const ivy = useRef<HTMLInputElement>(null);
  const backup = useRef<HTMLInputElement>(null);

  const start = () => {
    const acc = (name: string, kind: Account['kind'], text: string, order: number): Account => ({ id: newId(), name, kind, openingCents: parseCents(text) ?? 0, order });
    void setUp([acc('Girokonto', 'giro', giro, 0), acc('Bargeld', 'cash', cash, 1)], limit ? { weeklyLimitCents: limit } : {});
  };
  const read = (fn: (f: File) => Promise<string>) => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      toast(await fn(f));
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Die Datei ließ sich nicht lesen.');
    }
  };

  return (
    <main className="mx-auto max-w-lg px-5 pb-8 pt-[max(40px,env(safe-area-inset-top))]">
      <Coin ripe={0.55} size={72} />
      <h1 className="mt-5 font-num text-4xl font-bold">{APP_NAME}</h1>
      <p className="mt-2 text-lg text-muted">Vor dem Kaufen erst warten. Danach selbst eintragen.</p>

      <h2 className="mb-3 mt-8 text-lg font-bold">Wie viel hast du gerade?</h2>
      <div className="grid grid-cols-2 gap-3">
        <div><p className="mb-1.5 text-[0.9375rem]">Girokonto</p><MoneyInput signed label="Kontostand Girokonto" value={giro} onChange={setGiro} /></div>
        <div><p className="mb-1.5 text-[0.9375rem]">Bargeld</p><MoneyInput label="Bargeld" value={cash} onChange={setCash} /></div>
      </div>

      <h2 className="mt-8 text-lg font-bold">Wie viel willst du pro Woche ausgeben?</h2>
      <p className="mb-3 text-muted">Für Essen, Alltag und Freizeit. Ohne Miete und andere Fixkosten.</p>
      <div className="grid grid-cols-4 gap-2">
        {LIMITS.map((l) => <Chip key={l} on={limit === l} className="!px-1" onClick={() => setLimit(limit === l ? undefined : l)}>{l / 100} €</Chip>)}
        <Chip on={limit === undefined} className="col-span-4" onClick={() => setLimit(undefined)}>Weiß ich noch nicht</Chip>
      </div>

      <Button className="mt-10" onClick={start}>Los geht’s</Button>
      <p className="mt-3 text-center text-sm text-muted">Alles bleibt auf diesem Gerät und lässt sich später ändern.</p>
      <div className="mt-6 border-t border-line pt-3">
        <Button variant="text" onClick={() => ivy.current?.click()}>Aus Ivy Wallet übernehmen</Button>
        <Button variant="text" onClick={() => backup.current?.click()}>Backup wiederherstellen</Button>
      </div>
      <input ref={ivy} type="file" accept=".csv,text/csv,text/comma-separated-values,text/plain" hidden onChange={read(importIvyFile)} />
      <input ref={backup} type="file" accept=".json,application/json" hidden onChange={read(restoreFile)} />
    </main>
  );
}
