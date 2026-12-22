import { useState } from 'react';
import type { Every, Recurring } from '../../core/types';
import { centsToInput, euro, euroRound, parseCents } from '../../core/money';
import { EVERY_LABEL, following, monthlyReserve, yearly, yearlyCosts } from '../../core/recurring';
import { shortDay } from '../../core/time';
import { db } from '../../db/db';
import { bookDue, newId } from '../../db/repo';
import { useData } from '../data';
import { go, useRoute } from '../router';
import { AddButton, Button, Chip, Field, Figure, inputClass, MoneyInput, Segmented, Sheet, SubPage, TextInput } from '../components/ui';
import { CategoryIcon, TransferIcon } from '../components/icons';
import { toast } from '../components/toast';

/** The big number is the costs, so salary and saving are not mixed in with them. */
const GROUPS: { type: Recurring['type']; title: string }[] = [{ type: 'expense', title: 'Fixkosten' }, { type: 'transfer', title: 'Umbuchungen' }, { type: 'income', title: 'Einnahmen' }];

export function RecurringScreen() {
  const { recurring, cats, accounts, today } = useData();
  const saving = useRoute().query.get('sparen');
  const [edit, setEdit] = useState<Partial<Recurring> | null>(() =>
    saving ? { type: 'transfer', name: 'Sparen', toAccountId: saving, accountId: accounts.find((a) => a.kind === 'giro' && !a.archived)?.id ?? accounts[0]!.id, every: 'month', anchor: today } : null,
  );
  const total = yearlyCosts(recurring);
  const reserve = monthlyReserve(recurring);
  const rows = [...recurring].sort((a, b) => yearly(b) - yearly(a));
  const close = () => {
    setEdit(null);
    if (saving) go('/fixkosten', { replace: true });
  };

  return (
    <SubPage
      title="Regelmäßige Buchungen"
      fallback="/konten"
      tone="bank"
      hero={total > 0 && <div className="pb-5"><Figure>{euroRound(total)}</Figure><p className="mt-3">Fixkosten im Jahr, {euroRound(total / 12)} im Monat</p></div>}
    >
      {reserve > 0 && <p className="mb-6">Für jährliche und vierteljährliche Rechnungen {euroRound(reserve)} im Monat zurücklegen.</p>}
      {rows.length === 0 && <p className="mb-4 text-muted">Trag Miete, Abos und Gehalt einmal ein. Danach bucht die App sie automatisch.</p>}
      {GROUPS.map(({ type, title }) => {
        const list = rows.filter((r) => r.type === type);
        return list.length > 0 && (
          <section key={type} className="mb-8">
            <h2 className="mb-1 text-xl font-bold">{title}</h2>
            <ul className="divide-y divide-line">
              {list.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => setEdit(r)} className="flex min-h-14 w-full flex-wrap items-center gap-x-3 py-2 text-left active:bg-sunk">
                    <span className="text-muted">{r.type === 'transfer' ? <TransferIcon /> : <CategoryIcon icon={cats.get(r.categoryId ?? '')?.icon} size={24} />}</span>
                    <span className="min-w-0 flex-1 basis-[8rem]"><span className="block truncate font-medium">{r.name}</span><span className="text-sm text-muted">{r.paused ? 'Pausiert' : `${EVERY_LABEL[r.every]}, nächste am ${shortDay(r.next)}`}</span></span>
                    <span className="tnum ml-auto text-right"><span className="block text-[1.0625rem] font-bold">{r.type === 'income' ? '+' : r.type === 'expense' ? '−' : ''}{euro(r.cents)}</span>{r.every !== 'year' && r.type === 'expense' && <span className="text-sm text-muted">{euroRound(yearly(r))} im Jahr</span>}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <AddButton onClick={() => setEdit({})}>Neue regelmäßige Buchung</AddButton>
      {edit && <Editor r={edit} onClose={close} />}
    </SubPage>
  );
}

function Editor({ r, onClose }: { r: Partial<Recurring>; onClose: () => void }) {
  const { categories, accounts, today, settings } = useData();
  const [type, setType] = useState<Recurring['type']>(r.type ?? 'expense');
  const [name, setName] = useState(r.name ?? '');
  const [amount, setAmount] = useState(r.cents ? centsToInput(r.cents) : '');
  const [every, setEvery] = useState<Every>(r.every ?? 'month');
  const [next, setNext] = useState(r.next ?? r.anchor ?? today);
  const [accountId, setAccount] = useState(r.accountId ?? settings.lastAccountId ?? accounts[0]!.id);
  const [toAccountId, setTo] = useState(r.toAccountId ?? '');
  const [categoryId, setCategory] = useState(r.categoryId ?? '');
  const cents = parseCents(amount) ?? 0;
  const list = categories.filter((c) => (!c.archived || c.id === r.categoryId) && (type === 'income' ? c.group === 'income' : c.group !== 'income'));
  const usable = accounts.filter((a) => !a.archived || a.id === r.accountId || a.id === r.toAccountId);
  const cat = list.find((c) => c.id === categoryId);
  const ok = name.trim() && cents > 0 && next && (type === 'transfer' ? toAccountId && toAccountId !== accountId : cat);

  const save = async () => {
    // A changed date is a new rhythm; otherwise the original day of month is kept (31st!).
    const anchor = r.id && r.anchor && next === r.next && every === r.every ? r.anchor : next;
    await db.recurring.put({
      id: r.id ?? newId(), name: name.trim(), type, cents, accountId, every, anchor, next,
      ...(type === 'transfer' ? { toAccountId } : { categoryId }), ...(r.paused ? { paused: true } : {}), ...(r.checkedAt ? { checkedAt: r.checkedAt } : {}),
    });
    const n = await bookDue();
    onClose();
    toast(n > 0 ? `Gespeichert, ${n === 1 ? 'eine Buchung' : `${n} Buchungen`} eingetragen` : 'Gespeichert');
  };
  const pause = async () => {
    // Nothing is booked retroactively for the time it was paused.
    let n = r.next!;
    while (r.paused && n < today) n = following(r as Recurring, n);
    await db.recurring.put({ ...(r as Recurring), next: n, paused: !r.paused });
    onClose();
    toast(r.paused ? `Läuft wieder, nächste am ${shortDay(n)}` : 'Pausiert, wird nicht mehr eingetragen', () => db.recurring.put(r as Recurring));
  };
  const remove = async () => {
    await db.recurring.delete(r.id!);
    onClose();
    toast('Regelmäßige Buchung gelöscht', () => db.recurring.put(r as Recurring));
  };

  return (
    <Sheet title={r.id ? 'Regelmäßige Buchung bearbeiten' : 'Neue regelmäßige Buchung'} onClose={onClose}>
      <div className="space-y-5">
        <Segmented label="Art" value={type} onChange={setType} options={[{ value: 'expense', label: 'Ausgabe' }, { value: 'income', label: 'Einnahme' }, { value: 'transfer', label: 'Umbuchen' }]} />
        <Field label="Name">{(id) => <TextInput id={id} value={name} onChange={setName} maxLength={40} placeholder={type === 'income' ? 'Zum Beispiel Gehalt' : type === 'transfer' ? 'Zum Beispiel Aktien' : 'Zum Beispiel Miete'} />}</Field>
        <Field label="Betrag">{(id) => <MoneyInput id={id} value={amount} onChange={setAmount} />}</Field>
        <div role="group" aria-label="Wie oft" className="grid grid-cols-2 gap-2">{(Object.keys(EVERY_LABEL) as Every[]).map((e) => <Chip key={e} on={e === every} className="!px-2" onClick={() => setEvery(e)}>{EVERY_LABEL[e]}</Chip>)}</div>
        <Field label={r.id ? 'Nächste Buchung' : 'Erste Buchung'}>{(id) => <input id={id} type="date" value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} />}</Field>
        <Field label={type === 'transfer' ? 'Von' : 'Konto'}>{(id) => <select id={id} value={accountId} onChange={(e) => setAccount(e.target.value)} className={inputClass}>{usable.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>}</Field>
        {type === 'transfer' ? (
          <Field label="Nach">{(id) => <select id={id} value={toAccountId} onChange={(e) => setTo(e.target.value)} className={inputClass}><option value="">Bitte wählen</option>{usable.filter((a) => a.id !== accountId).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>}</Field>
        ) : (
          <Field label="Kategorie">{(id) => <select id={id} value={cat ? categoryId : ''} onChange={(e) => setCategory(e.target.value)} className={inputClass}><option value="">Bitte wählen</option>{[...list].sort((a, b) => Number(b.group === 'fixed') - Number(a.group === 'fixed')).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</Field>
        )}
        {type === 'transfer' && !r.id && <p className="text-sm text-muted">Richte den Dauerauftrag auch bei deiner Bank ein.</p>}
        <Button disabled={!ok} onClick={save}>Speichern</Button>
        {r.id && <div className="grid grid-cols-2 gap-2"><Button variant="text" onClick={pause}>{r.paused ? 'Fortsetzen' : 'Pausieren'}</Button><Button variant="text" onClick={remove}>Löschen</Button></div>}
      </div>
    </Sheet>
  );
}
