import { useState } from 'react';
import { centsToInput, euro, parseCents } from '../../core/money';
import { goalWords, savingRoute } from '../../core/stats';
import { deleteTx, newId, saveTx } from '../../db/repo';
import { useData } from '../data';
import { go } from '../router';
import { Button, Field, MoneyInput, SubPage } from '../components/ui';
import { toast } from '../components/toast';

/**
 * Money that was not spent only counts once it has moved: offered right after dropping a wish and
 * after a week below the budget. Never tied to buying (rounding up can make people spend more).
 */
export function SetAside({ cents: offered, fallback }: { cents: number; fallback: string }) {
  const { accounts, settings, balance, today } = useData();
  const [text, setText] = useState(centsToInput(offered));
  const route = savingRoute(accounts, settings.goal?.accountId);
  const cents = parseCents(text) ?? 0;
  const leave = () => go(fallback, { replace: true });
  if (!route) return <SubPage title="Zurücklegen" fallback={fallback}><p className="mb-6">Dafür brauchst du ein Sparkonto. Du legst es unter „Konten“ an.</p><Button onClick={() => go('/konten', { replace: true })}>Zu den Konten</Button></SubPage>;

  const { goal } = settings;
  const forGoal = goal && goal.accountId === route.to.id ? goal : null;
  const saved = Math.max(0, balance.get(route.to.id) ?? 0);
  const save = async () => {
    const id = newId();
    await saveTx({ id, type: 'transfer', cents, day: today, createdAt: Date.now(), accountId: route.from.id, toAccountId: route.to.id });
    leave();
    toast(`${euro(cents)} zurückgelegt`, () => deleteTx(id));
  };

  return (
    <SubPage title={forGoal ? `Für „${forGoal.name}“ zurücklegen?` : 'Geld zurücklegen?'} fallback={fallback}>
      <p className="mb-6 text-muted">Du hast es nicht ausgegeben. Auf dem Sparkonto bleibt es dabei.</p>
      <Field label="Betrag" hint={`Von ${route.from.name} auf ${route.to.name}`}>{(id) => <MoneyInput id={id} value={text} onChange={setText} />}</Field>
      {forGoal && !settings.hideBalances && cents > 0 && (
        <div className="mt-6">
          <div aria-hidden className="h-2 overflow-hidden rounded-full bg-bar-soft"><div className="h-full rounded-full bg-bar" style={{ width: `${Math.min(100, ((saved + cents) / forGoal.cents) * 100)}%` }} /></div>
          <p className="mt-2 text-muted" aria-live="polite">Danach {goalWords(saved + cents, forGoal.cents).replace(/^./, (c) => c.toLowerCase())}</p>
        </div>
      )}
      <p className="mt-6">Überweise den Betrag auch in deiner Bank-App. Hier wird er nur eingetragen.</p>
      <div className="mt-6 space-y-3">
        <Button disabled={cents <= 0} onClick={save}>{cents > 0 ? `${euro(cents)} zurücklegen` : 'Betrag eingeben'}</Button>
        <Button variant="text" onClick={leave}>Nein danke</Button>
      </div>
    </SubPage>
  );
}
