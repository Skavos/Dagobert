import { useState } from 'react';
import type { Worth } from '../../core/types';
import { euro, euroRound } from '../../core/money';
import { subscriptionToCheck, yearly } from '../../core/recurring';
import { commonNote, leftover, savingRoute, toRate, weekSpend, weekToCheck, type RateItem } from '../../core/stats';
import { addDays, dayLabel, weekStart } from '../../core/time';
import { db } from '../../db/db';
import { updateSettings } from '../../db/repo';
import { useData } from '../data';
import { go } from '../router';
import { Band } from '../components/Note';
import { Button, Chip, Figure, SubPage } from '../components/ui';
import { CategoryIcon } from '../components/icons';
import { Reconcile } from '../components/Reconcile';

const PLANS = ['Vorher einen Betrag festlegen', 'Die günstigere Variante nehmen', 'Erst einen Tag warten'];

/** About a minute: up to five questions, at most one subscription, one balance, one closing page. */
export function WeekCheck() {
  const d = useData();
  const { txs, cats, today, now, accounts, typical, wishes, settings, recurring } = d;
  const [list] = useState(() => toRate(txs, cats, today));
  const [abo] = useState(() => subscriptionToCheck(recurring, cats, now));
  const [i, setI] = useState(0);
  const [step, setStep] = useState<'abo' | 'cancel' | 'balance' | 'end'>(abo ? 'abo' : 'balance');
  const [rated, setRated] = useState<{ item: RateItem; worth: Worth }[]>([]);
  const [checked, setChecked] = useState(false);
  const [plan, setPlan] = useState<string | null>(null);
  const [week] = useState(() => weekToCheck(new Date(now), today) ?? addDays(weekStart(today), -7));
  const main = accounts.find((a) => a.id === settings.lastAccountId && !a.archived) ?? accounts.find((a) => a.kind === 'giro' && !a.archived) ?? accounts[0]!;
  const item = list[i];

  if (item) {
    const c = cats.get(item.categoryId ?? '');
    const many = item.txs.length > 1;
    const tx = item.txs[0]!;
    const rate = async (worth: Worth | null) => {
      if (worth) {
        await db.txs.bulkUpdate(item.txs.map((t) => ({ key: t.id, changes: { worth } })));
        setRated([...rated, { item, worth }]);
      }
      setI(i + 1);
    };
    return (
      <SubPage
        title="Wochenrückblick"
        tone="look"
        hero={
          <Bill
            top={`${i + 1} von ${list.length}`}
            icon={c?.icon}
            name={many ? `${item.txs.length}-mal ${commonNote(item.txs) ?? c?.name}` : (tx.note ?? c?.name)}
            amount={euro(item.cents)}
            detail={many ? 'Kleine Beträge zusammengezählt' : [tx.note ? c?.name : null, dayLabel(tx.day, today)].filter(Boolean).join(', ')}
          />
        }
      >
        <h2 className="mb-3 text-xl font-bold">Hat es sich gelohnt?</h2>
        <div className="grid grid-cols-3 gap-2">
          <Button variant="outline" className="justify-center !px-2" onClick={() => rate('yes')}>Ja</Button>
          <Button variant="outline" className="justify-center !px-2" onClick={() => rate('mixed')}>Geht so</Button>
          <Button variant="outline" className="justify-center !px-2" onClick={() => rate('no')}>Nein</Button>
        </div>
        <Button variant="text" className="mt-3" onClick={() => rate(null)}>Überspringen</Button>
      </SubPage>
    );
  }

  if (abo && step === 'abo') {
    return (
      <SubPage title="Wochenrückblick" tone="look" hero={<Bill top="Abo" icon="repeat" name={abo.name} amount={euroRound(yearly(abo))} detail="im Jahr" />}>
        <h2 className="mb-3 text-xl font-bold">Nutzt du das noch?</h2>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="justify-center" onClick={async () => { await db.recurring.update(abo.id, { checkedAt: Date.now() }); setStep('balance'); }}>Ja</Button>
          <Button variant="outline" className="justify-center" onClick={() => setStep('cancel')}>Nein</Button>
        </div>
        <Button variant="text" className="mt-3" onClick={() => setStep('balance')}>Überspringen</Button>
      </SubPage>
    );
  }
  if (abo && step === 'cancel') {
    return (
      <SubPage title="Wochenrückblick" tone="look">
        <h2 className="text-xl font-bold">{abo.name} kündigen</h2>
        <p className="mb-6 mt-1">Kündige direkt beim Anbieter. Das spart {euroRound(yearly(abo))} im Jahr.</p>
        <Button onClick={async () => { await db.recurring.update(abo.id, { paused: true }); setStep('balance'); }}>Gekündigt</Button>
        <Button variant="text" className="mt-2" onClick={() => setStep('balance')}>Später</Button>
        <p className="mt-6 text-sm text-muted">Gekündigte Abos trägt die App nicht mehr ein.</p>
      </SubPage>
    );
  }

  if (step !== 'end') {
    return (
      <SubPage title="Wochenrückblick" tone="look">
        <h2 className="text-xl font-bold">Stimmt der Kontostand?</h2>
        <p className="mb-6 mt-1">{main.name}</p>
        <Reconcile account={main} forWeek={week} doneLabel="Weiter" onDone={() => { setChecked(true); setStep('end'); }} />
        <Button variant="text" className="mt-2" onClick={() => setStep('end')}>Überspringen</Button>
      </SubPage>
    );
  }

  const spent = weekSpend(txs, cats, week);
  const from = new Date(`${week}T00:00`).getTime();
  const to = new Date(`${addDays(week, 7)}T00:00`).getTime();
  const dropped = wishes.filter((w) => w.status === 'dropped' && (w.decidedAt ?? 0) >= from && (w.decidedAt ?? 0) < to).length;
  const good = rated.filter((r) => r.worth === 'yes').reduce((a, r) => a + r.item.txs.length, 0);
  // One closing offer at most: a plan if something was regretted, otherwise the money left over.
  const regret = rated.filter((r) => r.worth === 'no').sort((a, b) => b.item.cents - a.item.cents)[0];
  const name = regret && ((regret.item.txs.length > 1 ? commonNote(regret.item.txs) : undefined) ?? cats.get(regret.item.categoryId ?? '')?.name);
  // A plan that is already there is not asked for again every week.
  const regretName = name && !settings.plan?.includes(name) ? name : undefined;
  // Forgotten entries would make the rest look bigger than it is, so the balance has to be right first.
  const rest = regretName || !checked ? null : savingRoute(accounts, settings.goal?.accountId) && leftover(d, cats, week, today);
  const finish = async (next: string) => {
    await updateSettings({ checkedWeek: week, ...(plan ? { plan } : {}) });
    go(next, { replace: true });
  };
  return (
    <SubPage
      title="Wochenrückblick"
      tone="look"
      hero={
        <>
          <Figure>{euro(spent)}</Figure>
          <p className="mb-3 mt-3">für Alltag und Extras{typical !== null && `, typisch sind etwa ${euroRound(typical)}`}</p>
          <div className="-mx-5"><Band value={settings.weeklyLimitCents ? spent / settings.weeklyLimitCents : undefined} /></div>
        </>
      }
    >
      <ul className="mt-6 space-y-2 text-lg">
        {good > 0 && <li>{good === 1 ? 'Ein Kauf hat' : `${good} Käufe haben`} sich gelohnt.</li>}
        {dropped > 0 && <li>{dropped === 1 ? 'Einen Wunsch' : `${dropped} Wünsche`} hast du nicht gekauft.</li>}
        {rest && <li>{euroRound(rest)} vom Wochenbudget sind übrig.</li>}
      </ul>
      {regretName && (
        <section className="mt-6">
          <h2 className="mb-3 text-xl font-bold">Vorsatz für {regretName}</h2>
          <div className="space-y-2">
            {PLANS.map((p) => {
              const text = `${regretName}: ${p}`;
              return <Chip key={p} on={plan === text} className="w-full !justify-start text-left" onClick={() => setPlan(plan === text ? null : text)}>{p}</Chip>;
            })}
          </div>
          <p className="mt-2 text-sm text-muted">Freiwillig. Steht danach auf dem Start.</p>
        </section>
      )}
      <div className="mt-10 space-y-3">
        {rest && <Button onClick={() => finish(`/zuruecklegen?betrag=${rest}&woche=${week}`)}>Zurücklegen</Button>}
        <Button variant={rest ? 'text' : 'primary'} onClick={() => finish('/')}>Fertig</Button>
      </div>
    </SubPage>
  );
}

/** What is being asked about: one left edge, name before price, price largest. */
function Bill({ top, icon, name, amount, detail }: { top: string; icon: string | undefined; name: string | undefined; amount: string; detail: string }) {
  return (
    <div className="pb-6">
      <p className="mb-10 flex items-center justify-between">{top}<CategoryIcon icon={icon} size={28} /></p>
      <p className="break-words text-xl font-bold leading-tight">{name}</p>
      <div className="mt-2"><Figure>{amount}</Figure></div>
      <p className="mt-3">{detail}</p>
    </div>
  );
}
