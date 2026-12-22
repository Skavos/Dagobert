import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { Wish, WishReason } from '../../core/types';
import { euro, euroRound, parseCents } from '../../core/money';
import { defaultWait, isReady, ripeness, priceFacts, reasonInsight, reasonLabel, REASONS, waitLabel, WAIT_OPTIONS, wishStats } from '../../core/pause';
import { savingRoute } from '../../core/stats';
import { dayKey, dayLabel } from '../../core/time';
import { addWish, dropWish, extendWish, newId } from '../../db/repo';
import { db } from '../../db/db';
import { useData } from '../data';
import { go } from '../router';
import { Button, Chip, Field, Figure, MoneyInput, Section, SubPage, TabPage, TextInput, TextLink } from '../components/ui';
import { WageSheet } from '../components/AmountSheet';
import { Band, Rosette } from '../components/Note';
import { toast } from '../components/toast';

/** Not buying becomes real when the money moves – if there is a savings account for it. */
function useAfterDrop() {
  const { accounts, settings } = useData();
  return (cents: number, undo: () => Promise<unknown>) => {
    const offer = savingRoute(accounts, settings.goal?.accountId) !== null;
    go(offer ? `/zuruecklegen?betrag=${cents}&von=wunsch` : '/warten', { replace: true });
    toast('Nicht gekauft', async () => {
      await undo();
      go('/warten', { replace: true });
    });
  };
}

export function Wishes() {
  const { wishes, now } = useData();
  const open = wishes.filter((w) => w.status === 'waiting').sort((a, b) => a.decideAt - b.decideAt);
  const past = wishes.filter((w) => w.status !== 'waiting').sort((a, b) => (b.decidedAt ?? 0) - (a.decidedAt ?? 0));
  const s = wishStats(wishes);
  const insight = reasonInsight(wishes);
  const [all, setAll] = useState(false);

  return (
    <TabPage
      title="Wünsche"
      tone="wish"
      hero={
        <>
          {open.length > 0 && <Figure>{euroRound(open.reduce((sum, w) => sum + w.cents, 0))}</Figure>}
          <p className="mb-3 mt-3">
            {open.length > 0 ? (open.length === 1 ? 'Ein Wunsch wartet.' : `${open.length} Wünsche warten.`)
              : wishes.length === 0 ? 'Etwas entdeckt? Trag es hier ein, statt es gleich zu kaufen. Später fragt die App, ob du es noch willst.'
              : 'Gerade wartet nichts.'}
          </p>
          <div className="-mx-5"><Band /></div>
        </>
      }
    >
      <Button className="mt-6" onClick={() => go('/wunsch')}>Neuer Wunsch</Button>

      {open.length > 0 && (
        <ul className="mt-4 divide-y divide-line">
          {open.map((w) => (
            <li key={w.id}>
              <button type="button" onClick={() => go(`/wunsch/${w.id}`)} className="flex min-h-20 w-full flex-wrap items-center gap-x-4 py-3 text-left active:bg-sunk">
                <Rosette id={w.id} ripe={ripeness(w, now)} />
                <span className="min-w-0 flex-1 basis-[7rem]">
                  <span className="block truncate font-bold">{w.name}</span>
                  <span className="text-sm text-muted">{isReady(w, now) ? 'Willst du es noch?' : waitLabel(w, now)}</span>
                </span>
                <span className="tnum ml-auto font-semibold">{euro(w.cents)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {past.length > 0 && (
        <Section title="Entschieden">
          <p className="text-muted">
            {s.dropped} nicht gekauft{s.droppedCents > 0 && ` (${euroRound(s.droppedCents)})`}, {s.bought} gekauft
          </p>
          {insight && <p className="mt-2">Von {insight.total} Wünschen mit „{reasonLabel(insight.reason)}“ hast du {insight.dropped} nicht gekauft.</p>}
          <ul className="mt-2 divide-y divide-line">
            {past.slice(0, all ? undefined : 3).map((w) => (
              <li key={w.id} className="flex min-h-14 items-center gap-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{w.name}</span>
                  <span className="text-sm text-muted">{w.status === 'dropped' ? 'Nicht gekauft' : 'Gekauft'}</span>
                </span>
                <span className="tnum text-muted">{euro(w.cents)}</span>
              </li>
            ))}
          </ul>
          {!all && past.length > 3 && <TextLink onClick={() => setAll(true)}>Alle {past.length} zeigen</TextLink>}
        </Section>
      )}
    </TabPage>
  );
}

export function WishNew(props: { name: string; link: string }) {
  const { settings, typical } = useData();
  const [name, setName] = useState(props.name);
  const [price, setPrice] = useState('');
  const [chosen, setChosen] = useState<number | null>(null);
  const cents = parseCents(price) ?? 0;
  const days = chosen ?? defaultWait(cents);
  const ok = name.trim() !== '' && cents > 0;
  const facts = priceFacts(cents, settings, typical);
  const [askWage, setAskWage] = useState(false);
  const [reason, setReason] = useState<WishReason | null>(null);
  const afterDrop = useAfterDrop();
  const more = { ...(props.link ? { link: props.link } : {}), ...(reason ? { reason } : {}) };
  const option = WAIT_OPTIONS.find((o) => o.days === days)!;

  const wait = async () => {
    const w = await addWish(name.trim(), cents, days, more);
    go('/warten', { replace: true });
    toast(`Wartet ${option.label}`, () => db.wishes.delete(w.id));
  };
  const drop = async () => {
    const now = Date.now();
    const w: Wish = { id: newId(), name: name.trim(), cents, createdAt: now, decideAt: now, decidedAt: now, status: 'dropped', ...more };
    await db.wishes.put(w);
    afterDrop(cents, () => db.wishes.delete(w.id));
  };

  return (
    <SubPage title="Was möchtest du kaufen?" tone="wish">
      <div className="space-y-5">
        <Field label="Was">{(id) => <TextInput id={id} value={name} onChange={setName} autoFocus={!props.name} placeholder="Zum Beispiel: Kopfhörer" />}</Field>
        <Field label="Preis">{(id) => <MoneyInput id={id} value={price} onChange={setPrice} />}</Field>
      </div>
      <Facts facts={facts} />
      {cents > 0 && !settings.hourlyCents && !settings.goal && <Button variant="text" className="mt-2" onClick={() => setAskWage(true)}>Wie lange arbeite ich dafür?</Button>}
      {askWage && <WageSheet onClose={() => setAskWage(false)} />}
      {ok && (
        <>
          <h2 id="why" className="mb-2 mt-6 text-[0.9375rem] font-semibold">Warum gerade jetzt? <span className="font-normal text-muted">(freiwillig)</span></h2>
          <div role="group" aria-labelledby="why" className="grid grid-cols-2 gap-2">
            {REASONS.map((r) => <Chip key={r.value} on={r.value === reason} className="!px-2" onClick={() => setReason(reason === r.value ? null : r.value)}>{r.label}</Chip>)}
          </div>
          <h2 id="wait" className="mb-2 mt-6 text-[0.9375rem] font-semibold">Wie lange warten?</h2>
          <div role="group" aria-labelledby="wait" className="grid grid-cols-4 gap-2">
            {WAIT_OPTIONS.map((o) => <Chip key={o.days} on={o.days === days} className="!px-1" onClick={() => setChosen(o.days)}>{o.label}</Chip>)}
          </div>
          <div className="mt-8 space-y-3">
            <Button onClick={wait}>{option.label} warten</Button>
            <Button variant="outline" onClick={drop}>Doch nicht kaufen</Button>
          </div>
        </>
      )}
    </SubPage>
  );
}

/** What the price means. Concrete and short; empty as long as there is nothing true to say. */
function Facts({ facts }: { facts: string[] }) {
  return (
    <div aria-live="polite">
      {facts.length > 0 && (
        <ul className="mt-5 border-l-[6px] border-note-ink pl-4">
          {facts.map((f) => <li key={f} className="text-xl font-bold leading-snug">{f}</li>)}
        </ul>
      )}
    </div>
  );
}

export function WishDecide({ id }: { id: string }) {
  const { wishes, settings, typical, now, today } = useData();
  const [more, setMore] = useState(false);
  const afterDrop = useAfterDrop();
  const w = wishes.find((x) => x.id === id);
  if (!w || w.status !== 'waiting') {
    return <SubPage title="Wunsch" fallback="/warten"><p className="mb-6">Hier ist schon entschieden.</p><Button onClick={() => go('/warten', { replace: true })}>Zur Warteliste</Button></SubPage>;
  }
  const ready = isReady(w, now);
  const drop = async () => {
    const undo = await dropWish(w);
    afterDrop(w.cents, undo);
  };
  const buy = () => go(`/neu?wunsch=${encodeURIComponent(w.id)}`, { replace: true });
  const extend = async (days: number, label: string) => {
    await extendWish(w, days);
    go('/warten', { replace: true });
    toast(`Wartet noch ${label}`);
  };

  return (
    <SubPage
      title={ready ? 'Willst du es noch?' : 'Wartet noch'}
      fallback="/warten"
      tone="wish"
      hero={
        <div className="-mx-5 overflow-hidden px-5 pb-5">
          <Rosette id={w.id} ripe={ripeness(w, now)} size={168} className="-mb-14 -mr-12 ml-auto" />
          <p className="break-words text-xl font-bold leading-tight">{w.name}</p>
          <div className="mt-2"><Figure>{euro(w.cents)}</Figure></div>
          <p className="mt-3">{ready ? `Gewünscht: ${dayLabel(dayKey(new Date(w.createdAt)), today)}` : waitLabel(w, now)}</p>
          {w.reason && <p>Dein Grund damals: „{reasonLabel(w.reason)}“</p>}
        </div>
      }
    >
      {w.link && /^https?:/i.test(w.link) && (
        <a href={w.link} target="_blank" rel="noreferrer noopener" className="-mt-2 mb-2 flex min-h-12 items-center gap-1.5 font-bold underline decoration-[1.5px] underline-offset-4">Seite ansehen<ExternalLink size={16} aria-hidden /></a>
      )}
      <Facts facts={priceFacts(w.cents, settings, typical)} />
      <div className="mt-8 space-y-3">
        <Button variant="outline" onClick={drop}>Nein, nicht kaufen</Button>
        {ready ? <Button variant="outline" onClick={buy}>Ja, ich kaufe es</Button> : <Button variant="text" onClick={buy}>Schon gekauft</Button>}
        {ready && !more && <Button variant="text" onClick={() => setMore(true)}>Noch etwas warten</Button>}
        {ready && more && (
          <div role="group" aria-label="Noch warten" className="grid grid-cols-4 gap-2">
            {WAIT_OPTIONS.map((o) => <Chip key={o.days} className="!px-1" onClick={() => extend(o.days, o.label)}>{o.label}</Chip>)}
          </div>
        )}
      </div>
    </SubPage>
  );
}
