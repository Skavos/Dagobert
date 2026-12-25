import { useState } from 'react';
import { ChevronRight, Eye, EyeOff, X } from 'lucide-react';
import type { Account, AccountKind } from '../../core/types';
import { euro, euroRound, parseCents, centsToInput } from '../../core/money';
import { goalProgress, goalWords, purposeOf, type Purpose } from '../../core/stats';
import { db } from '../../db/db';
import { newId, updateSettings } from '../../db/repo';
import { useData } from '../data';
import { go, useRoute } from '../router';
import { Band } from '../components/Note';
import { AddButton, Button, Chip, Field, Figure, IconButton, MoneyInput, More, RowLink, Section, Sheet, TabPage, TextInput } from '../components/ui';
import { AccountIcon } from '../components/icons';
import { Reconcile } from '../components/Reconcile';
import { toast } from '../components/toast';
import { GoalSheet } from './SettingsScreen';

const KIND: Record<AccountKind, string> = { giro: 'Girokonto', cash: 'Bargeld', savings: 'Sparen', invest: 'Aktien' };

/** What money is for, not at which bank it is. „Alltag“ on purpose: „frei“ or „verfügbar“ would invite spending. */
const PURPOSES: { key: keyof Purpose; title: string }[] = [{ key: 'daily', title: 'Alltag' }, { key: 'saved', title: 'Gespart' }, { key: 'invested', title: 'Aktien' }];

/** Where an empty account is listed. */
const home = (a: Account): keyof Purpose => (a.kind === 'invest' ? 'invested' : a.kind === 'savings' && a.savedCents === undefined ? 'saved' : 'daily');

export function Accounts() {
  const { accounts, balance, settings } = useData();
  const [edit, setEdit] = useState<Account | 'new' | null>(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const ask = useRoute().query.get('pruefen');
  const [check, setCheck] = useState<Account | null>(() => accounts.find((a) => a.id === ask) ?? null);
  const away = accounts.filter((a) => a.archived);
  const shown = accounts.filter((a) => !a.archived);
  const hidden = settings.hideBalances;
  const show = (c: number) => (hidden ? '••••' : euro(c));
  const parts = shown.map((a) => ({ a, all: balance.get(a.id) ?? 0, ...purposeOf(a, balance.get(a.id) ?? 0) }));
  const total = parts.reduce((s, p) => s + p.all, 0);
  const daily = parts.reduce((s, p) => s + p.daily, 0);
  // An account that is partly saved appears in both places, and every place adds up.
  const groups = PURPOSES.map(({ key, title }) => {
    const rows = parts.filter((p) => p[key] !== 0 || (p.all === 0 && key === home(p.a)));
    return { key, title, rows, sum: rows.reduce((s, p) => s + p[key], 0) };
  }).filter((g) => g.rows.length > 0);
  const split = groups.length > 1;
  const goal = settings.goal;
  const saved = goal?.accountId ? goalProgress(accounts.find((a) => a.id === goal.accountId), balance.get(goal.accountId) ?? 0) : null;

  return (
    <TabPage
      title="Konten"
      tone="bank"
      hero={
        <>
          <Figure>{show(split ? daily : total)}</Figure>
          <p className="mb-3 mt-3">{split ? 'für den Alltag' : shown.length > 1 ? 'auf allen Konten zusammen' : shown[0]?.name}</p>
          <div className="-mx-5"><Band /></div>
        </>
      }
      action={<IconButton label={hidden ? 'Beträge zeigen' : 'Beträge verbergen'} onClick={() => updateSettings({ hideBalances: !hidden })}>{hidden ? <EyeOff size={24} strokeWidth={1.75} aria-hidden /> : <Eye size={24} strokeWidth={1.75} aria-hidden />}</IconButton>}
    >
      {groups.map((g, n) => {
        const list = (
          <ul className="divide-y divide-line">
            {g.rows.map((p) => (
              <li key={p.a.id}>
                <button type="button" onClick={() => setCheck(p.a)} className="flex min-h-14 w-full flex-wrap items-center gap-x-3 py-2 text-left active:bg-sunk">
                  <span className="text-muted"><AccountIcon kind={p.a.kind} size={24} /></span>
                  <span className="min-w-0 flex-1 basis-[7rem]">
                    <span className="block truncate font-medium">{p.a.name}</span>
                    {g.key === 'daily' && p.daily !== p.all && <span className="block text-sm text-muted">von {show(p.all)} auf dem Konto</span>}
                  </span>
                  <span className="tnum ml-auto text-[1.0625rem] font-bold">{show(p[g.key])}</span>
                  <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        );
        // The sum of the first group is the big number above.
        return split ? <Section key={g.key} first={n === 0} title={g.title} action={g.key !== 'daily' && g.rows.length > 1 && <span className="tnum mr-8 text-muted">{show(g.sum)}</span>}>{list}</Section> : <div key={g.key}>{list}</div>;
      })}
      {split && <p className="mt-6 flex min-h-12 items-center justify-between gap-3 border-t border-line text-muted"><span>Alles zusammen</span><span className="tnum mr-8">{show(total)}</span></p>}

      <Section title="Geplant">
        {goal ? (
          <button type="button" onClick={() => setGoalOpen(true)} className="block w-full border-b border-line pb-4 pt-3 text-left active:bg-sunk">
            <span className="flex items-center gap-3"><span className="min-w-0 flex-1 truncate">Sparziel {goal.name}</span><ChevronRight size={20} className="shrink-0 text-muted" aria-hidden /></span>
            <span className="mb-2 block text-sm text-muted">{hidden ? '••••' : saved === null ? euroRound(goal.cents) : goalWords(saved, goal.cents)}</span>
            {saved !== null && <Band name="goal" value={hidden ? undefined : saved / goal.cents} />}
          </button>
        ) : <RowLink onClick={() => setGoalOpen(true)}>Sparziel</RowLink>}
        <RowLink onClick={() => go('/fixkosten')}>Regelmäßige Buchungen</RowLink>
      </Section>
      <div className="mt-10"><AddButton onClick={() => setEdit('new')}>Neues Konto</AddButton></div>
      {away.length > 0 && (
        <More title="Ausgeblendete Konten">
          {away.map((a) => <RowLink key={a.id} value="Einblenden" onClick={async () => { await db.accounts.update(a.id, { archived: false }); toast('Konto eingeblendet', () => db.accounts.put(a)); }}>{a.name}</RowLink>)}
        </More>
      )}
      {goalOpen && <GoalSheet settings={settings} onClose={() => setGoalOpen(false)} />}

      <SavingHint />

      {check && (
        <Sheet title={check.name} onClose={() => setCheck(null)}>
          <Reconcile account={check} onDone={(changed) => { setCheck(null); toast(changed ? 'Gespeichert' : 'Kontostand stimmt'); }} />
          <div className="mt-4">
            <RowLink onClick={() => go(`/buchungen?konto=${encodeURIComponent(check.id)}`)}>Buchungen</RowLink>
            <RowLink onClick={() => { setEdit(check); setCheck(null); }}>Konto bearbeiten</RowLink>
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
        <p className="flex-1"><strong className="block text-lg leading-snug">Automatisch sparen</strong>Mit einem Dauerauftrag aufs Sparkonto, am besten am Gehaltstag.</p>
        <IconButton label="Hinweis schließen" className="-mr-3 -mt-3 text-muted" onClick={() => updateSettings({ savingHintSeen: true })}><X size={20} aria-hidden /></IconButton>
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
  const [part, setPart] = useState(account?.savedCents !== undefined ? centsToInput(account.savedCents) : '');
  const used = !!account && (txs.some((t) => t.accountId === account.id || t.toAccountId === account.id) || recurring.some((r) => r.accountId === account.id || r.toAccountId === account.id));
  const last = accounts.filter((a) => !a.archived).length <= 1;

  const save = async () => {
    const { savedCents: _, ...rest } = account ?? { id: newId(), order: accounts.length };
    const saved = kind === 'invest' || kind === 'cash' ? 0 : Math.max(0, parseCents(part) ?? 0);
    await db.accounts.put({ ...rest, name: name.trim(), kind, openingCents: parseCents(open) ?? 0, ...(saved > 0 ? { savedCents: saved } : {}) });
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
        {!used && <Field label={kind === 'invest' ? 'Wert heute' : 'Stand heute'}>{(id) => <MoneyInput id={id} signed value={open} onChange={setOpen} />}</Field>}
        {(kind === 'giro' || kind === 'savings') && (
          <Field label="Davon gespart" hint="Der Rest zählt zum Alltag. Was du hierher umbuchst, kommt dazu.">{(id) => <MoneyInput id={id} value={part} onChange={setPart} placeholder={kind === 'giro' ? '0,00' : 'Alles'} />}</Field>
        )}
        <Button disabled={!name.trim()} onClick={save}>Speichern</Button>
        {account && !last && <Button variant="text" className="!mt-2" onClick={remove}>{used ? 'Ausblenden' : 'Löschen'}</Button>}
      </div>
    </Sheet>
  );
}
