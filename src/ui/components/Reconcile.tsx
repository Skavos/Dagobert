import { useState } from 'react';
import type { Account, DayKey } from '../../core/types';
import { euro, parseCents } from '../../core/money';
import { reconcile } from '../../db/repo';
import { useData } from '../data';
import { Button, Field, MoneyInput } from './ui';

/** Enter the real balance; the difference becomes one booking. Repairs forgotten entries without homework. */
export function Reconcile({ account, onDone, doneLabel, forWeek }: { account: Account; forWeek?: DayKey; onDone: (changed: boolean) => void; doneLabel?: string }) {
  const { balance } = useData();
  const [text, setText] = useState('');
  const known = balance.get(account.id) ?? 0;
  const real = parseCents(text);
  const diff = real === null ? null : real - known;
  const invest = account.kind === 'invest';
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (diff === null) return;
        await reconcile(account, diff, forWeek);
        onDone(diff !== 0);
      }}
    >
      <Field label={invest ? 'Wert heute' : 'Stand heute'} hint={`Bisher in der App: ${euro(known)}${invest ? '. Alle paar Monate reicht.' : ''}`}>
        {(id) => <MoneyInput id={id} signed value={text} onChange={setText} />}
      </Field>
      <p className="mt-3 min-h-12" aria-live="polite">
        {diff === null ? '' : diff === 0 ? 'Stimmt.' : invest ? `${diff > 0 ? '+' : '−'}${euro(Math.abs(diff))} durch den Kurs. Zählt nicht als ${diff > 0 ? 'Einnahme' : 'Ausgabe'}.` : diff < 0 ? `${euro(-diff)} nicht eingetragen.` : `${euro(diff)} mehr als in der App.`}
      </p>
      <Button type="submit" className="mt-2" disabled={diff === null}>{doneLabel ?? 'Speichern'}</Button>
    </form>
  );
}
