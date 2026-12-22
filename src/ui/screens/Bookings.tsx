import { useDeferredValue, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { monthOf, monthLabel } from '../../core/time';
import { euro } from '../../core/money';
import { groupOf } from '../../core/stats';
import { useData } from '../data';
import { Button, inputClass, SubPage } from '../components/ui';
import { TxList } from '../components/TxList';

const PAGE = 60;

export function Bookings({ categoryId, month, accountId, fixedOnly = false }: { categoryId: string | null; month: string | null; accountId: string | null; fixedOnly?: boolean }) {
  const { txs, cats, accounts, today } = useData();
  const [q, setQ] = useState('');
  const [n, setN] = useState(PAGE);
  const query = useDeferredValue(q.trim().toLowerCase());
  const title = (categoryId && (cats.get(categoryId)?.name ?? 'Ohne Kategorie')) || accounts.find((a) => a.id === accountId)?.name || (fixedOnly && 'Fixkosten') || (month ? 'Buchungen' : 'Alle Buchungen');

  const found = useMemo(
    () => txs.filter((t) => {
      if (month && monthOf(t.day) !== month) return false;
      if (categoryId && (categoryId === 'ohne' ? cats.has(t.categoryId ?? '') || t.type !== 'expense' : t.categoryId !== categoryId)) return false;
      if (fixedOnly && (t.type === 'transfer' || t.type === 'adjust' || groupOf(t, cats) !== 'fixed')) return false;
      if (accountId && t.accountId !== accountId && t.toAccountId !== accountId) return false;
      if (!query) return true;
      const name = accounts.find((a) => a.id === t.accountId)?.name ?? '';
      return `${t.note ?? ''} ${cats.get(t.categoryId ?? '')?.name ?? ''} ${name} ${euro(t.cents)}`.toLowerCase().includes(query);
    }),
    [txs, cats, accounts, query, month, categoryId, accountId, fixedOnly],
  );

  return (
    <SubPage title={title} fallback="/rueckblick">
      {month && <p className="-mt-1 mb-3 text-muted">{monthLabel(month, today)}</p>}
      {txs.length > 0 && <div className="relative mb-5">
        <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <input type="search" aria-label="Buchungen durchsuchen" placeholder="Notiz, Kategorie oder Betrag" value={q} onChange={(e) => { setQ(e.target.value); setN(PAGE); }} className={`${inputClass} pl-12`} />
      </div>}
      {found.length ? <TxList txs={found.slice(0, n)} /> : <p className="text-muted">{query ? 'Nichts gefunden.' : month ? 'Keine Buchungen in diesem Monat.' : 'Noch keine Buchungen.'}</p>}
      {found.length > n && <Button variant="outline" className="mt-6" onClick={() => setN(n + PAGE)}>Ältere zeigen</Button>}
    </SubPage>
  );
}
