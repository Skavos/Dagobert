import { ArrowRight, Repeat } from 'lucide-react';
import type { Tx } from '../../core/types';
import { euro } from '../../core/money';
import { isRefund } from '../../core/stats';
import { dayLabel } from '../../core/time';
import { useData } from '../data';
import { go } from '../router';
import { AccountIcon, CategoryIcon } from './icons';

const WORTH = { yes: 'hat sich gelohnt', mixed: 'geht so', no: 'nicht gelohnt' } as const;

function TxRow({ tx }: { tx: Tx }) {
  const { cats, accounts } = useData();
  const cat = cats.get(tx.categoryId ?? '');
  const acc = accounts.find((a) => a.id === tx.accountId);
  const to = accounts.find((a) => a.id === tx.toAccountId);
  const refund = isRefund(tx, cats);
  const adjust = tx.type === 'adjust';

  const title = tx.note || (adjust ? (acc?.kind === 'invest' ? 'Wertänderung' : 'Nicht eingetragen') : tx.type === 'transfer' ? 'Umbuchung' : (cat?.name ?? 'Ohne Kategorie'));
  const detail = tx.type === 'transfer' || adjust ? null : [tx.note ? cat?.name : null, refund ? 'Erstattung' : null, tx.worth ? WORTH[tx.worth] : null].filter(Boolean).join(' · ');
  const plus = tx.type === 'income' || (adjust && tx.cents > 0);
  const amount = `${plus ? '+' : tx.type === 'expense' ? '−' : ''}${adjust && tx.cents < 0 ? `−${euro(-tx.cents)}` : euro(tx.cents)}`;

  return (
    <li>
      <button type="button" onClick={() => go(`/buchung/${encodeURIComponent(tx.id)}`)} className="flex min-h-15 w-full flex-wrap items-center gap-x-3 py-2 text-left active:bg-sunk">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sunk text-muted">
          {cat ? <CategoryIcon icon={cat.icon} size={20} /> : acc ? <AccountIcon kind={acc.kind} size={20} /> : <CategoryIcon icon="tag" size={20} />}
        </span>
        <span className="min-w-0 flex-1 basis-[7rem]">
          <span className="block truncate font-medium">{title}</span>
          <span className="flex items-center gap-1 text-sm text-muted">
            {tx.type === 'transfer' ? (
              <>{acc?.name}<ArrowRight size={14} aria-label="nach" />{to?.name}</>
            ) : adjust ? acc?.name : detail || acc?.name}
            {tx.recurringId && <Repeat size={13} className="ml-1" aria-label="automatisch gebucht" />}
          </span>
        </span>
        <span className={`tnum ml-auto shrink-0 font-semibold ${tx.type === 'expense' ? '' : 'text-muted'}`}>{amount}</span>
      </button>
    </li>
  );
}

/** Bookings grouped by day, newest first (the order they are loaded in). */
export function TxList({ txs }: { txs: Tx[] }) {
  const { today } = useData();
  const days = new Map<string, Tx[]>();
  for (const t of txs) days.set(t.day, [...(days.get(t.day) ?? []), t]);
  return (
    <>
      {[...days].map(([day, list]) => (
        <section key={day} className="mt-4 first:mt-0">
          <h2 className="text-sm font-semibold text-muted">{dayLabel(day, today)}</h2>
          <ul className="divide-y divide-line">{list.map((t) => <TxRow key={t.id} tx={t} />)}</ul>
        </section>
      ))}
    </>
  );
}
