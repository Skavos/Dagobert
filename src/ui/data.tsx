import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { Cents, Data, DayKey } from '../core/types';
import { balances, catMap, sustainableWeek, typicalWeek, type CatMap } from '../core/stats';
import { dayKey } from '../core/time';
import { bookDue, loadAll } from '../db/repo';

export interface AppData extends Data {
  cats: CatMap;
  balance: Map<string, Cents>;
  typical: Cents | null;
  sustainable: Cents | null;
  now: number;
  today: DayKey;
}

const Ctx = createContext<AppData | null>(null);

export function useData(): AppData {
  const d = use(Ctx);
  if (!d) throw new Error('useData outside DataProvider');
  return d;
}

/** Everything is held in memory: a few thousand small rows, one person. */
export function DataProvider({ children }: { children: ReactNode }) {
  const [now, setNow] = useState(() => Date.now());
  const data = useLiveQuery(loadAll, []);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== 'visible') return;
      setNow(Date.now());
      void bookDue();
    };
    tick();
    const id = window.setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const today = dayKey(new Date(now));
  const value = useMemo(() => {
    if (!data) return null;
    const cats = catMap(data.categories);
    return { ...data, cats, balance: balances(data.accounts, data.txs), typical: typicalWeek(data.txs, cats, today), sustainable: sustainableWeek(data.recurring, data.accounts), now, today };
  }, [data, now, today]);

  return value && <Ctx value={value}>{children}</Ctx>;
}
