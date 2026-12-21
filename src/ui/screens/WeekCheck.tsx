import { useState } from 'react';
import type { Worth } from '../../core/types';
import { euro, euroRound } from '../../core/money';
import { toRate, weekSpend, weekToCheck } from '../../core/stats';
import { addDays, dayLabel, weekStart } from '../../core/time';
import { db } from '../../db/db';
import { updateSettings } from '../../db/repo';
import { useData } from '../data';
import { go } from '../router';
import { Button, SubPage } from '../components/ui';
import { CategoryIcon } from '../components/icons';
import { Reconcile } from '../components/Reconcile';

/** About a minute: up to five questions, one balance, one closing sentence. */
export function WeekCheck() {
  const d = useData();
  const { txs, cats, today, now, accounts, typical, wishes, settings } = d;
  const [list] = useState(() => toRate(txs, cats, today));
  const [i, setI] = useState(0);
  const [balanced, setBalanced] = useState(false);
  const [week] = useState(() => weekToCheck(new Date(now), today) ?? addDays(weekStart(today), -7));
  const main = accounts.find((a) => a.id === settings.lastAccountId && !a.archived) ?? accounts.find((a) => a.kind === 'giro' && !a.archived) ?? accounts[0]!;
  const tx = list[i];

  const rate = async (w: Worth | null) => {
    if (w && tx) await db.txs.update(tx.id, { worth: w });
    setI(i + 1);
  };

  if (tx) {
    const c = cats.get(tx.categoryId ?? '');
    return (
      <SubPage title="Wochenrückblick">
        <p className="text-muted">{i + 1} von {list.length}</p>
        <div className="flex flex-col items-center py-12 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-sunk text-muted"><CategoryIcon icon={c?.icon} size={30} /></span>
          <p className="mt-4 max-w-full break-words text-xl font-semibold">{tx.note ?? c?.name}</p>
          <p className="font-num text-4xl font-bold">{euro(tx.cents)}</p>
          <p className="mt-1 text-muted">{[tx.note ? c?.name : null, dayLabel(tx.day, today)].filter(Boolean).join(' · ')}</p>
        </div>
        <h2 className="mb-3 text-center text-lg font-bold">Hat es sich gelohnt?</h2>
        <div className="grid grid-cols-3 gap-2">
          <Button variant="outline" className="!px-2" onClick={() => rate('yes')}>Ja</Button>
          <Button variant="outline" className="!px-2" onClick={() => rate('mixed')}>Geht so</Button>
          <Button variant="outline" className="!px-2" onClick={() => rate('no')}>Nein</Button>
        </div>
        <Button variant="text" className="mt-3" onClick={() => rate(null)}>Überspringen</Button>
      </SubPage>
    );
  }

  if (!balanced) {
    return (
      <SubPage title="Stimmt der Kontostand?">
        <p className="mb-6 text-muted">Ein Blick in deine Bank-App genügt. So fällt auf, was du vergessen hast.</p>
        <h2 className="mb-4 text-lg font-bold">{main.name}</h2>
        <Reconcile account={main} doneLabel="Weiter" onDone={() => setBalanced(true)} />
        <Button variant="text" className="mt-2" onClick={() => setBalanced(true)}>Diesmal nicht</Button>
      </SubPage>
    );
  }

  const spent = weekSpend(txs, cats, week);
  const from = new Date(`${week}T00:00`).getTime();
  const to = new Date(`${addDays(week, 7)}T00:00`).getTime();
  const dropped = wishes.filter((w) => w.status === 'dropped' && (w.decidedAt ?? 0) >= from && (w.decidedAt ?? 0) < to).length;
  const good = list.filter((l) => txs.find((t) => t.id === l.id)?.worth === 'yes').length;
  const finish = async () => {
    await updateSettings({ checkedWeek: week });
    go('/', { replace: true });
  };
  return (
    <SubPage title="Deine Woche">
      <p className="mt-6 font-num text-5xl font-bold tracking-tight">{euro(spent)}</p>
      <p className="mt-2 text-muted">für Alltag und Extras{typical !== null && `. Typisch sind etwa ${euroRound(typical)}`}.</p>
      <ul className="mt-6 space-y-2 text-lg">
        {good > 0 && <li>{good === 1 ? 'Ein Kauf hat' : `${good} Käufe haben`} sich gelohnt.</li>}
        {dropped > 0 && <li>{dropped === 1 ? 'Einen Wunsch' : `${dropped} Wünsche`} hast du losgelassen.</li>}
      </ul>
      <Button className="mt-10" onClick={finish}>Fertig</Button>
    </SubPage>
  );
}
