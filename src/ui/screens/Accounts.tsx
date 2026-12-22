import { useState } from 'react';
import { ChevronRight, Eye, EyeOff, X } from 'lucide-react';
import type { Account, AccountKind } from '../../core/types';
import { euro, euroRound, parseCents, centsToInput } from '../../core/money';
import { goalWords } from '../../core/stats';
import { yearlyCosts } from '../../core/recurring';
import { db } from '../../db/db';
import { newId, updateSettings } from '../../db/repo';
import { useData } from '../data';
import { go } from '../router';
import { Band } from '../components/Note';
import { AddButton, Button, Chip, Field, Figure, IconButton, MoneyInput, RowLink, Section, Sheet, TabPage, TextInput } from '../components/ui';
import { AccountIcon } from '../components/icons';
import { Reconcile } from '../components/Reconcile';
import { toast } from '../components/toast';
import { GoalSheet } from './SettingsScreen';

const KIND: Record<AccountKind, string> = { giro: 'Girokonto', cash: 'Bargeld', savings: 'Sparen', invest: 'Depot' };

export function Accounts() {
  const { accounts, balance, settings, recurring } = useData();
  const [edit, setEdit] = useState<Account | 'new' | null>(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const [check, setCheck] = useState<Account | null>(null);
  const shown = accounts.filter((a) => !a.archived);
  const hidden = settings.hideBalances;
  const show = (c: number) => (hidden ? '••••' : euro(c));
  const total = shown.reduce((s, a) => s + (balance.get(a.id) ?? 0), 0);
  const goal = settings.goal;
  const saved = goal?.accountId ? Math.max(0, balance.get(goal.accountId) ?? 0) : null;

  return (
    <TabPage
      title="Konten"
      tone="bank"
      hero={
        <>
          <Figure>{show(total)}</Figure>
          <p className="mb-3 mt-3">{shown.length > 1 ? 'auf allen Konten zusammen' : shown[0]?.name}</p>
          <div className="-mx-5"><Band /></div>
        </>
      }
      action={<IconButton label={hidden ? 'Beträge zeigen' : 'Beträge verbergen'} onClick={() => updateSettings({ hideBalances: !hidden })}>{hidden ? <EyeOff size={24} strokeWidth={1.75} aria-hidden /> : <Eye size={24} strokeWidth={1.75} aria-hidden />}</IconButton>}
    >
      <ul className="divide-y divide-line">
        {shown.map((a) => (
          <li key={a.id}>
            <button type="button" onClick={() => setCheck(a)} className="flex min-h-17 w-full flex-wrap items-center gap-x-3 py-2 text-left active:bg-sunk">
              <span className="text-muted"><AccountIcon kind={a.kind} size={24} /></span>
              <span className="min-w-0 flex-1 basis-[7rem]"><span className="block truncate font-semibold">{a.name}</span>{a.name !== KIND[a.kind] && <span className="text-sm text-muted">{KIND[a.kind]}</span>}</span>
              <span className="tnum ml-auto text-lg font-bold">{show(balance.get(a.id) ?? 0)}</span>
            </button>
          </li>
        ))}
      </ul>
      <AddButton onClick={() => setEdit('new')}>Konto hinzufügen</AddButton>

      <Section title="Geplant">
        {goal ? (
          <button type="button" onClick={() => setGoalOpen(true)} className="block w-full border-b border-line pb-4 pt-3 text-left active:bg-sunk">
            <span className="flex items-center gap-3"><span className="min-w-0 flex-1 truncate">Sparziel {goal.name}</span><ChevronRight size={20} className="shrink-0 text-muted" aria-hidden /></span>
            <span className="mb-2 block text-sm text-muted">{hidden ? '••••' : saved === null ? euroRound(goal.cents) : goalWords(saved, goal.cents)}</span>
            {saved !== null && <Band value={hidden ? undefined : saved / goal.cents} />}
          </button>
        ) : <RowLink value="Offen" onClick={() => setGoalOpen(true)}>Sparziel</RowLink>}
        <RowLink value={recurring.length ? `${euroRound(yearlyCosts(recurring))} im Jahr` : 'Offen'} onClick={() => go('/fixkosten')}>Fixkosten und Abos</RowLink>
      </Section>
      {goalOpen && <GoalSheet settings={settings} onClose={() => setGoalOpen(false)} />}

      <SavingHint />

      {check && (
        <Sheet title={check.name} onClose={() => setCheck(null)}>
          <Reconcile account={check} onDone={(changed) => { setCheck(null); toast(changed ? 'Kontostand angepasst' : 'Kontostand stimmt'); }} />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="text" onClick={() => go(`/buchungen?konto=${encodeURIComponent(check.id)}`)}>Buchungen</Button>
            <Button variant="text" onClick={() => { setEdit(check); setCheck(null); }}>Bearbeiten</Button>
          </div>
        </Sheet>
      )}
      {edit && <AccountEditor account={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </TabPage>
  );
}

/** The one recommendation: money that has left the everyday account is no longer there to spend. */
function SavingHint() {
  const { recurring, accounts, settings } = useData();
  const savings = accounts.find((a) => a.kind === 'savings' && !a.archived);
  const saves = recurring.some((r) => r.type === 'transfer' && ['savings', 'invest'].includes(accounts.find((a) => a.id === r.toAccountId)?.kind ?? ''));
  if (saves || settings.savingHintSeen) return null;
  return (
    <aside className="mt-10 border-y border-line py-5">
      <div className="flex items-start gap-3">
        <p className="flex-1"><strong className="block text-lg leading-snug">Erst sparen, dann ausgeben</strong>Ein Dauerauftrag am Gehaltstag auf ein eigenes Sparkonto. Was dort liegt, gibst du nicht nebenbei aus.</p>
        <IconButton label="Ausblenden" className="-mr-3 -mt-3 text-muted" onClick={() => updateSettings({ savingHintSeen: true })}><X size={20} aria-hidden /></IconButton>
      </div>
      <Button
        variant="outline"
        className="mt-4"
        onClick={async () => {
          const to = savings ?? { id: newId(), name: 'Sparkonto', kind: 'savings' as const, openingCents: 0, order: accounts.length };
          if (!savings) await db.accounts.put(to);
          go(`/fixkosten?sparen=${encodeURIComponent(to.id)}`);
        }}
      >
        Einrichten
      </Button>
    </aside>
  );
}

function AccountEditor({ account, onClose }: { account: Account | null; onClose: () => void }) {
  const { accounts, txs, recurring } = useData();
  const [name, setName] = useState(account?.name ?? '');
  const [kind, setKind] = useState<AccountKind>(account?.kind ?? 'giro');
  const [open, setOpen] = useState(account ? centsToInput(account.openingCents) : '');
  const used = !!account && (txs.some((t) => t.accountId === account.id || t.toAccountId === account.id) || recurring.some((r) => r.accountId === account.id || r.toAccountId === account.id));
  const last = accounts.filter((a) => !a.archived).length <= 1;

  const save = async () => {
    await db.accounts.put({ ...(account ?? { id: newId(), order: accounts.length }), name: name.trim(), kind, openingCents: parseCents(open) ?? 0 });
    onClose();
  };
  const remove = async () => {
    if (!account) return;
    if (used) await db.accounts.update(account.id, { archived: true });
    else await db.accounts.delete(account.id);
    onClose();
    toast(used ? 'Konto ausgeblendet' : 'Konto gelöscht', () => db.accounts.put(account));
  };

  return (
    <Sheet title={account ? 'Konto bearbeiten' : 'Neues Konto'} onClose={onClose}>
      <div className="space-y-5">
        <Field label="Name">{(id) => <TextInput id={id} value={name} onChange={setName} autoFocus={!account} maxLength={40} />}</Field>
        <div role="group" aria-label="Art" className="grid grid-cols-2 gap-2">{(Object.keys(KIND) as AccountKind[]).map((k) => <Chip key={k} on={k === kind} onClick={() => setKind(k)}><AccountIcon kind={k} size={18} />{KIND[k]}</Chip>)}</div>
        {!used && <Field label="Stand heute">{(id) => <MoneyInput id={id} signed value={open} onChange={setOpen} />}</Field>}
        <Button disabled={!name.trim()} onClick={save}>Speichern</Button>
        {account && !last && <Button variant="text" className="!mt-2" onClick={remove}>{used ? 'Ausblenden' : 'Löschen'}</Button>}
      </div>
    </Sheet>
  );
}
