import { ArrowRight, Repeat } from 'lucide-react';
import type { Tx } from '../../core/types';
import { euro } from '../../core/money';
import { isRefund } from '../../core/stats';
import { dayLabel, nearDay } from '../../core/time';
import { useData } from '../data';
import { go } from '../router';
import { AccountIcon, CategoryIcon } from './icons';

const WORTH = { yes: 'hat sich gelohnt', mixed: 'geht so', no: 'nicht gelohnt' } as const;

/**
 * The second line only says what is not obvious: the category if the title is a note, the account if
 * it is not the usual one. Repeating „Girokonto“ on every row made the list hard to scan.
 */
function TxRow({ tx, withDay }: { tx: Tx; withDay: boolean }) {
  const { cats, accounts, today } = useData();
  const usual = accounts.find((a) => !a.archived)?.id;
  const cat = cats.get(tx.categoryId ?? '');
  const acc = accounts.find((a) => a.id === tx.accountId);
  const to = accounts.find((a) => a.id === tx.toAccountId);
  const refund = isRefund(tx, cats);
  const adjust = tx.type === 'adjust';

  const title = tx.note || (adjust ? (acc?.kind === 'invest' ? 'Wertänderung' : 'Nicht eingetragen') : tx.type === 'transfer' ? 'Umbuchung' : (cat?.name ?? 'Ohne Kategorie'));
  const day = withDay ? nearDay(tx.day, today) : null;
  const other = tx.accountId !== usual ? acc?.name : null;
  const detail = [day, ...(tx.type === 'transfer' ? [] : adjust ? [acc?.name] : [tx.note ? cat?.name : null, refund ? 'Erstattung' : null, other, tx.worth ? WORTH[tx.worth] : null])].filter(Boolean).join(', ');
  const plus = tx.type === 'income' || (adjust && tx.cents > 0);
  const amount = `${plus ? '+' : tx.type === 'expense' ? '−' : ''}${adjust && tx.cents < 0 ? `−${euro(-tx.cents)}` : euro(tx.cents)}`;

  return (
    <li>
      <button type="button" onClick={() => go(`/buchung/${encodeURIComponent(tx.id)}`)} className="flex min-h-13 w-full flex-wrap items-center gap-x-3 py-2 text-left active:bg-sunk">
        <span className="flex shrink-0 text-muted">
          {cat ? <CategoryIcon icon={cat.icon} size={24} /> : acc ? <AccountIcon kind={acc.kind} size={24} /> : <CategoryIcon icon="tag" size={24} />}
        </span>
        <span className="min-w-0 flex-1 basis-[7rem]">
          <span className="block truncate font-medium">{title}</span>
          {(detail || tx.type === 'transfer' || tx.recurringId) && (
            <span className="flex flex-wrap items-center gap-x-1 text-sm text-muted">
              {detail && <span>{detail}{tx.type === 'transfer' && ','}</span>}
              {tx.type === 'transfer' && <>{acc?.name}<ArrowRight size={14} aria-label="nach" />{to?.name}</>}
              {tx.recurringId && <Repeat size={13} aria-label="automatisch gebucht" />}
            </span>
          )}
        </span>
        <span className={`tnum ml-auto shrink-0 text-[1.0625rem] font-bold ${tx.type === 'expense' ? '' : 'text-muted'}`}>{amount}</span>
      </button>
    </li>
  );
}

/** The last few, without a heading for every day. */
export function RecentTxs({ txs }: { txs: Tx[] }) {
  return <ul className="divide-y divide-line">{txs.map((t) => <TxRow key={t.id} tx={t} withDay />)}</ul>;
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
          <h2 className="mb-1 text-sm text-muted">{dayLabel(day, today)}</h2>
          <ul className="divide-y divide-line">{list.map((t) => <TxRow key={t.id} tx={t} withDay={false} />)}</ul>
        </section>
      ))}
    </>
  );
}
