import { useEffect, useRef, useState } from 'react';
import { CalendarDays, Delete, MessageSquareText, Trash2, X } from 'lucide-react';
import type { Tx, TxType, Worth } from '../../core/types';
import { centsToInput, euro, euroRound, parseCents, pressKey, type Key } from '../../core/money';
import { groupOf, spendOf } from '../../core/stats';
import { addDays, dayLabel, shortDay, weekStart } from '../../core/time';
import { deleteTx, newId, saveTx } from '../../db/repo';
import { useData } from '../data';
import { back, go } from '../router';
import { Note } from '../components/Note';
import { Button, Chip, CHOSEN, IconButton, Segmented, Sheet } from '../components/ui';
import { AccountIcon, CategoryIcon } from '../components/icons';
import { toast } from '../components/toast';

const KEYS: Key[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'back'];
type EntryType = Exclude<TxType, 'adjust'>;

/**
 * Entering must be quick (amount, category, done), otherwise it gets skipped. The deliberate
 * friction sits before the purchase, in „Warten“ – never here. The amount is typed by hand every
 * time: no import, no repeat button, no suggestion.
 */
export function Entry({ txId, wishId }: { txId?: string; wishId?: string | null }) {
  const data = useData();
  const { categories, accounts, cats, txs, today, settings, wishes } = data;
  const [old] = useState(() => (txId ? txs.find((t) => t.id === txId) : undefined));
  const [wish] = useState(() => wishes.find((w) => w.id === wishId));
  const open = accounts.filter((a) => !a.archived || a.id === old?.accountId || a.id === old?.toAccountId);

  const [type, setType] = useState<EntryType>(old && old.type !== 'adjust' ? old.type : 'expense');
  const [amount, setAmount] = useState(old ? centsToInput(old.cents) : wish ? centsToInput(wish.cents) : '');
  const [categoryId, setCategory] = useState(old?.categoryId);
  const [accountId, setAccount] = useState(old?.accountId ?? open.find((a) => a.id === settings.lastAccountId)?.id ?? open[0]?.id ?? '');
  const [toAccountId, setTo] = useState(old?.toAccountId);
  const [day, setDay] = useState(old?.day ?? today);
  const [note, setNote] = useState(old?.note ?? wish?.name ?? '');
  const [worth, setWorth] = useState<Worth | undefined>(old?.worth);
  const [sheet, setSheet] = useState<'account' | 'to' | 'date' | 'note' | 'worth' | null>(null);
  const saving = useRef(false);

  const cents = parseCents(amount) ?? 0;
  const account = accounts.find((a) => a.id === accountId);
  const to = accounts.find((a) => a.id === toAccountId);
  const adjust = old?.type === 'adjust';

  useEffect(() => {
    if (sheet || adjust) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key === 'Backspace' ? 'back' : e.key === '.' ? ',' : e.key;
      if ((KEYS as string[]).includes(k)) {
        e.preventDefault();
        setAmount((v) => pressKey(v, k as Key));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheet, adjust]);

  if (txId && !old) {
    return <main className="mx-auto max-w-lg p-5"><p className="py-8">Diese Buchung gibt es nicht mehr.</p><Button onClick={() => go('/', { replace: true })}>Zum Start</Button></main>;
  }

  const visible = categories.filter((c) => !c.archived || c.id === old?.categoryId);
  const spendCats = visible.filter((c) => c.group !== 'income');
  const incomeCats = visible.filter((c) => c.group === 'income');

  const missing =
    cents <= 0 ? 'Betrag eingeben' : type === 'transfer' ? (!to ? 'Zielkonto wählen' : to.id === accountId ? 'Zwei verschiedene Konten wählen' : null) : !cats.has(categoryId ?? '') ? 'Kategorie wählen' : null;

  const remove = async () => {
    if (!old) return;
    const undo = await deleteTx(old.id);
    back();
    toast('Buchung gelöscht', undo);
  };

  const save = async () => {
    if (missing || saving.current) return;
    saving.current = true;
    const tx: Tx = {
      id: old?.id ?? newId(),
      type,
      cents,
      day,
      createdAt: old?.createdAt ?? Date.now(),
      accountId,
      ...(type === 'transfer' ? { toAccountId: toAccountId! } : { categoryId: categoryId! }),
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(worth && type === 'expense' ? { worth } : {}),
      ...(old?.recurringId ? { recurringId: old.recurringId } : {}),
      ...(old?.forWeek && type === 'transfer' ? { forWeek: old.forWeek } : {}),
      ...(old?.wishId ?? wish?.id ? { wishId: (old?.wishId ?? wish?.id)! } : {}),
    };
    const saved = await saveTx(tx);
    if (wish) go('/', { replace: true });
    else back();
    toast(saved.toSaved && !old?.toSaved ? `${old ? 'Gespeichert' : 'Eingetragen'}, zählt als gespart` : old ? 'Gespeichert' : feedback(tx), old ? () => saveTx(old) : () => deleteTx(tx.id));
  };

  /** Makes the sum visible at the moment it grows – no judgement, just the number. */
  const feedback = (tx: Tx): string => {
    const group = groupOf(tx, cats);
    if (tx.type !== 'expense' || group === 'fixed') return 'Eingetragen';
    const monday = weekStart(today);
    const same = [...txs, tx].filter((t) => t.categoryId === tx.categoryId && t.day >= monday && t.day < addDays(monday, 7));
    const times = same.filter((t) => t.type === 'expense').length;
    if (tx.day < monday || times < 2) return 'Eingetragen';
    return `${cats.get(tx.categoryId!)?.name} diese Woche: ${times}-mal, ${euroRound(Math.max(0, same.reduce((a, t) => a + spendOf(t, cats), 0)))}`;
  };

  if (adjust) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 pb-6">
        <Header onRemove={remove} />
        <p className="mt-8 font-num text-5xl">{euro(old.cents)}</p>
        <p className="mt-3 text-muted">{account?.kind === 'invest' ? 'Kursänderung' : 'Nicht eingetragen'}, {account?.name}, {dayLabel(old.day, today)}</p>
        <div className="flex-1" />
        <Button variant="outline" onClick={() => back()}>Zurück</Button>
      </main>
    );
  }

  return (
    <main data-tone={type === 'expense' ? 'week' : type === 'income' ? 'look' : 'bank'} className="mx-auto flex h-dvh max-w-lg flex-col overflow-y-auto overflow-x-clip px-5 pb-[max(12px,env(safe-area-inset-bottom))]">
      <Note tone={type === 'expense' ? 'week' : type === 'income' ? 'look' : 'bank'} className="shrink-0">
      <Header {...(old ? { onRemove: remove } : {})}>
        <Segmented
          label="Art der Buchung"
          value={type}
          onChange={(t) => { setType(t); if (t === 'expense' && cats.get(categoryId ?? '')?.group === 'income') setCategory(undefined); }}
          options={[{ value: 'expense', label: 'Ausgabe' }, { value: 'income', label: 'Einnahme' }, { value: 'transfer', label: 'Umbuchen' }]}
        />
      </Header>

      <output aria-label="Betrag" className={`block pb-4 pt-4 font-num text-[min(3.75rem,15.5vw)] leading-none ${amount ? 'text-note-ink' : 'opacity-60'}`}>
        {(amount || '0').replace(/^\d+/, (s) => Number(s).toLocaleString('de-DE'))} €
      </output>
      </Note>

      <div className="-mx-1 min-h-36 flex-1 overflow-y-auto py-2">
        {type === 'transfer' ? (
          <div className="space-y-3 px-1 pt-2">
            <PickRow label="Von" value={account?.name} onClick={() => setSheet('account')} />
            <PickRow label="Nach" value={to?.name} onClick={() => setSheet('to')} />
          </div>
        ) : type === 'expense' ? (
          <Grid items={spendCats} value={categoryId} onPick={setCategory} label="Kategorie" />
        ) : (
          <>
            <Grid items={incomeCats} value={categoryId} onPick={setCategory} label="Einnahme" />
            <h2 className="mb-1 mt-3 px-2 text-sm font-semibold text-muted">Erstattung für</h2>
            <Grid items={spendCats} value={categoryId} onPick={setCategory} label="Erstattung für" />
          </>
        )}
      </div>

      <div className="-mx-5 flex shrink-0 gap-2 overflow-x-auto px-5 py-2 [scrollbar-width:none]">
        <Chip className="shrink-0 !px-3.5" onClick={() => setSheet('date')}><CalendarDays size={18} aria-hidden />{day === today ? 'Heute' : day === addDays(today, -1) ? 'Gestern' : shortDay(day)}</Chip>
        {type !== 'transfer' && <Chip className="shrink-0 !px-3.5" onClick={() => setSheet('account')}>{account && <AccountIcon kind={account.kind} size={18} />}{account?.name}</Chip>}
        <Chip className="max-w-48 shrink-0 !px-3.5" onClick={() => setSheet('note')}><MessageSquareText size={18} className="shrink-0" aria-hidden /><span className="truncate">{note || 'Notiz'}</span></Chip>
        {old && type === 'expense' && <Chip className="shrink-0 !px-3.5" onClick={() => setSheet('worth')}>{worth ? { yes: 'Gelohnt', mixed: 'Geht so', no: 'Nicht gelohnt' }[worth] : 'Gelohnt?'}</Chip>}
      </div>

      <div className="-mx-5 mb-3 grid shrink-0 grid-cols-3 border-t border-line">
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            aria-label={k === 'back' ? 'Letzte Ziffer löschen' : k === ',' ? 'Komma' : k}
            onClick={() => setAmount((v) => pressKey(v, k))}
            className="key flex h-[clamp(44px,6.4dvh,56px)] items-center justify-center border-b border-r border-line font-num text-2xl active:bg-sunk nth-[3n]:border-r-0"
          >
            {k === 'back' ? <Delete size={24} strokeWidth={1.75} aria-hidden /> : <span>{k}</span>}
          </button>
        ))}
      </div>
      <Button className="shrink-0" disabled={!!missing} onClick={save}>{missing ?? (old ? 'Speichern' : `${euro(cents)} eintragen`)}</Button>

      {(sheet === 'account' || sheet === 'to') && (
        <Sheet title={sheet === 'to' ? 'Nach' : type === 'transfer' ? 'Von' : 'Konto'} onClose={() => setSheet(null)}>
          <div className="space-y-2">
            {open.map((a) => (
              <Chip key={a.id} on={a.id === (sheet === 'to' ? toAccountId : accountId)} className="w-full !justify-start" onClick={() => { (sheet === 'to' ? setTo : setAccount)(a.id); setSheet(null); }}>
                <AccountIcon kind={a.kind} />{a.name}
              </Chip>
            ))}
          </div>
        </Sheet>
      )}
      {sheet === 'date' && (
        <Sheet title="Datum" onClose={() => setSheet(null)}>
          <div className="grid grid-cols-2 gap-2">
            {[0, 1, 2, 3].map((n) => {
              const d = addDays(today, -n);
              return <Chip key={n} on={d === day} onClick={() => { setDay(d); setSheet(null); }}>{n < 2 ? dayLabel(d, today) : dayLabel(d, today).split(',')[0]}</Chip>;
            })}
          </div>
          <label className="mt-4 block text-[0.9375rem] font-semibold">Anderer Tag
            <input type="date" max={today} value={day} onChange={(e) => e.target.value && e.target.value <= today && setDay(e.target.value)} className="mt-1.5 min-h-13 w-full rounded-[3px] border-[1.5px] border-line-strong bg-surface px-4 font-normal" />
          </label>
          <Button className="mt-5" onClick={() => setSheet(null)}>Fertig</Button>
        </Sheet>
      )}
      {sheet === 'note' && (
        <Sheet title="Notiz" onClose={() => setSheet(null)}>
          <form onSubmit={(e) => { e.preventDefault(); setSheet(null); }}>
            <input autoFocus aria-label="Notiz" value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} placeholder="Zum Beispiel Mittagessen" className="min-h-13 w-full rounded-[3px] border-[1.5px] border-line-strong bg-surface px-4 placeholder:text-muted" />
            <Button type="submit" className="mt-4">Fertig</Button>
          </form>
        </Sheet>
      )}
      {sheet === 'worth' && (
        <Sheet title="Hat es sich gelohnt?" onClose={() => setSheet(null)}>
          <div className="grid grid-cols-3 gap-2">
            {(['yes', 'mixed', 'no'] as const).map((w) => (
              <Chip key={w} on={worth === w} onClick={() => { setWorth(worth === w ? undefined : w); setSheet(null); }}>{{ yes: 'Ja', mixed: 'Geht so', no: 'Nein' }[w]}</Chip>
            ))}
          </div>
        </Sheet>
      )}
    </main>
  );
}

function Header({ children, onRemove }: { children?: React.ReactNode; onRemove?: () => void }) {
  return (
    <header className="-mx-3 flex shrink-0 items-center gap-1 pt-[max(8px,env(safe-area-inset-top))]">
      <h1 className="sr-only">{onRemove ? 'Buchung bearbeiten' : 'Neue Buchung'}</h1>
      <IconButton label="Abbrechen" onClick={() => back()}><X size={24} aria-hidden /></IconButton>
      <div className="flex-1">{children}</div>
      {onRemove ? <IconButton label="Buchung löschen" onClick={onRemove}><Trash2 size={22} strokeWidth={1.75} aria-hidden /></IconButton> : <span className="w-2" />}
    </header>
  );
}

function PickRow({ label, value, onClick }: { label: string; value: string | undefined; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-4 rounded-[3px] border-[1.5px] border-line-strong px-4 text-left active:bg-sunk">
      <span className="w-12 text-muted">{label}</span>
      <span className={value ? 'font-semibold' : 'text-muted'}>{value ?? 'Konto wählen'}</span>
    </button>
  );
}

/** Fixed positions (the order from the settings), so the thumb learns them. */
function Grid({ items, value, onPick, label }: { items: { id: string; name: string; icon: string }[]; value: string | undefined; onPick: (id: string) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-4 gap-1">
      {items.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={c.id === value}
          onClick={() => onPick(c.id)}
          className={`stamp flex min-h-17 flex-col items-center justify-center gap-1 rounded-[3px] px-0.5 py-1.5 text-center text-[min(0.875rem,3.6vw)] ${c.id === value ? `font-bold ${CHOSEN}` : 'active:bg-sunk'}`}
        >
          <CategoryIcon icon={c.icon} />
          <span className="line-clamp-2 w-full hyphens-auto break-words leading-tight">{c.name}</span>
        </button>
      ))}
    </div>
  );
}
