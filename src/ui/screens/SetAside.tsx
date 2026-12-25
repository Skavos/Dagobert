import { useState } from 'react';
import { centsToInput, euro, parseCents } from '../../core/money';
import { goalProgress, goalWords, savingRoute } from '../../core/stats';
import { deleteTx, newId, saveTx } from '../../db/repo';
import { useData } from '../data';
import { go } from '../router';
import { Band } from '../components/Note';
import { Button, Field, MoneyInput, SubPage } from '../components/ui';
import { toast } from '../components/toast';

/**
 * Money that was not spent only counts once it has moved: offered right after dropping a wish and
 * after a week below the budget. Never tied to buying (rounding up can make people spend more).
 */
export function SetAside({ cents: offered, fallback, forWeek }: { cents: number; fallback: string; forWeek?: string | undefined }) {
  const { accounts, settings, balance, today } = useData();
  const [text, setText] = useState(centsToInput(offered));
  const route = savingRoute(accounts, settings.goal?.accountId);
  const cents = parseCents(text) ?? 0;
  const leave = () => go(fallback, { replace: true });
  if (!route) return <SubPage title="Zurücklegen" fallback={fallback}><p className="mb-6">Dafür brauchst du ein Konto der Art Sparen.</p><Button onClick={() => go('/konten', { replace: true })}>Zu den Konten</Button></SubPage>;

  const { goal } = settings;
  const forGoal = goal && goal.accountId === route.to.id ? goal : null;
  const saved = goalProgress(route.to, balance.get(route.to.id) ?? 0);
  const save = async () => {
    const { id } = await saveTx({ id: newId(), type: 'transfer', cents, day: today, createdAt: Date.now(), accountId: route.from.id, toAccountId: route.to.id, ...(forWeek ? { forWeek } : {}) });
    leave();
    toast(`${euro(cents)} zurückgelegt`, async () => (await deleteTx(id), undefined));
  };

  return (
    <SubPage title="Zurücklegen" fallback={fallback} tone="bank">
      <Field label="Betrag" hint={`Von ${route.from.name} nach ${route.to.name}`}>{(id) => <MoneyInput id={id} value={text} onChange={setText} />}</Field>
      {forGoal && !settings.hideBalances && cents > 0 && (
        <div className="mt-6">
          <Band from={saved / forGoal.cents} value={(saved + cents) / forGoal.cents} />
          <p className="mt-2" aria-live="polite">Sparziel {forGoal.name}, danach {goalWords(saved + cents, forGoal.cents).replace(/^./, (c) => c.toLowerCase())}</p>
        </div>
      )}
      <p className="mt-6">Überweise das Geld auch in deiner Bank-App.</p>
      <div className="mt-6 space-y-3">
        <Button disabled={cents <= 0} onClick={save}>{cents > 0 ? `${euro(cents)} zurücklegen` : 'Betrag eingeben'}</Button>
        <Button variant="text" onClick={leave}>Überspringen</Button>
      </div>
    </SubPage>
  );
}
