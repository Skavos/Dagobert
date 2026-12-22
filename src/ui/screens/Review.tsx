import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { euro, euroRound } from '../../core/money';
import { change, monthSummary, toRate, weekSeries, worthRows, worthTotal, yardstick, type WeekPoint } from '../../core/stats';
import { addDays, addMonth, monthLabel, monthOf, shortDay } from '../../core/time';
import { APP_NAME } from '../../config';
import { useData } from '../data';
import { go, useRoute } from '../router';
import { Band } from '../components/Note';
import { Button, Figure, IconButton, RowLink, Section, Segmented, TabPage } from '../components/ui';
import { CategoryIcon } from '../components/icons';

type View = 'monat' | 'wochen' | 'gelohnt';
const VIEWS: { value: View; label: string }[] = [{ value: 'monat', label: 'Monat' }, { value: 'wochen', label: 'Wochen' }, { value: 'gelohnt', label: 'Gelohnt?' }];

/**
 * Three questions, one at a time: what for, how much per week, was it worth it. View and month are in
 * the address, so coming back from a category leads to where you were.
 */
export function Review() {
  const { today } = useData();
  const { query } = useRoute();
  const view = VIEWS.find((v) => v.value === query.get('ansicht'))?.value ?? 'monat';
  const asked = query.get('monat');
  const month = asked && /^\d{4}-\d{2}$/.test(asked) && asked <= monthOf(today) ? asked : monthOf(today);
  const show = (v: View, m = month) => go(`/rueckblick?ansicht=${v}&monat=${m}`, { replace: true });
  const tabs = <Segmented label="Ansicht" value={view} onChange={(v) => show(v)} options={VIEWS} />;

  if (view === 'wochen') return <Weeks tabs={tabs} />;
  if (view === 'gelohnt') return <Worthwhile tabs={tabs} />;
  return <Month tabs={tabs} month={month} onMonth={(m) => show('monat', m)} />;
}

function Month({ tabs, month, onMonth }: { tabs: ReactNode; month: string; onMonth: (m: string) => void }) {
  const data = useData();
  const { txs, cats, today } = data;
  const s = monthSummary(data, month);
  const first = txs.length ? monthOf(txs[txs.length - 1]!.day) : month;
  const rows = s.byCategory.filter((r) => r.group !== 'fixed' && r.cents > 0);
  const max = Math.max(1, ...rows.map((r) => r.cents));

  return (
    <TabPage
      title="Rückblick"
      tone="look"
      hero={
        <>
          {tabs}
          <div className="my-1 flex items-center justify-between">
            <h2 className="font-bold" aria-live="polite">{monthLabel(month, today)}</h2>
            <div className="-mr-3 flex">
              <IconButton label="Vorheriger Monat" disabled={month <= first} className="disabled:opacity-35" onClick={() => onMonth(addMonth(month, -1))}><ChevronLeft size={24} aria-hidden /></IconButton>
              <IconButton label="Nächster Monat" disabled={month >= monthOf(today)} className="disabled:opacity-35" onClick={() => onMonth(addMonth(month, 1))}><ChevronRight size={24} aria-hidden /></IconButton>
            </div>
          </div>
          <Figure>{euro(s.open)}</Figure>
          <p className="mb-3 mt-3">für Alltag und Extras</p>
          <div className="-mx-5"><Band /></div>
        </>
      }
    >
      {rows.length > 0 && (
        <Section first title="Wofür">
          <ul>
            {rows.map((r) => {
              const c = cats.get(r.categoryId ?? '');
              return (
                <li key={r.categoryId ?? 'ohne'}>
                  <button type="button" onClick={() => go(`/buchungen?kategorie=${encodeURIComponent(r.categoryId ?? 'ohne')}&monat=${month}`)} className="flex min-h-12 w-full items-center gap-3 py-1 text-left active:bg-sunk">
                    <span className="text-muted"><CategoryIcon icon={c?.icon} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex justify-between gap-3"><span className="truncate">{c?.name ?? 'Ohne Kategorie'}</span><span className="tnum text-[1.0625rem] font-bold">{euro(r.cents)}</span></span>
                      <span aria-hidden className="mt-1 block h-1 bg-ink" style={{ width: `${Math.max(1, (r.cents / max) * 100)}%` }} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section title="Außerdem">
        <dl className="divide-y divide-line">
          {/* What was kept comes first: it is what all of this is for. */}
          {s.saved !== 0 && <Line label={s.saved > 0 ? 'Zurückgelegt' : 'Vom Gesparten genommen'} cents={Math.abs(s.saved)} />}
          {s.invested > 0 && <Line label="In Aktien" cents={s.invested} />}
          <Line label="Einnahmen" cents={s.income} />
          {s.untracked !== 0 && <Line label="Nicht eingetragen" cents={s.untracked} />}
        </dl>
        <div className="border-t border-line">
          {s.fixed > 0 && <RowLink value={<strong className="text-[1.0625rem] font-bold text-ink">{euro(s.fixed)}</strong>} onClick={() => go(`/buchungen?fixkosten&monat=${month}`)}><span className="text-muted">Fixkosten</span></RowLink>}
          <RowLink onClick={() => go(`/buchungen?monat=${month}`)}>Buchungen im {monthLabel(month, today)}</RowLink>
        </div>
      </Section>
    </TabPage>
  );
}

/** Tapping a column puts its week into the big number. */
function Weeks({ tabs }: { tabs: ReactNode }) {
  const { txs, cats, today, settings, typical, sustainable } = useData();
  const weeks = weekSeries(txs, cats, today, 8);
  const [picked, pick] = useState<string | null>(null);
  const w = weeks.find((x) => x.monday === picked) ?? weeks[weeks.length - 1];
  const diff = change(txs, cats, today, settings.startedAt);
  const ref = yardstick(typical, sustainable);
  const line: Line | null = settings.weeklyLimitCents ? { cents: settings.weeklyLimitCents, label: 'Wochenbudget' } : ref && { cents: ref.cents, label: ref.kind === 'typical' ? 'eine typische Woche' : 'so weit reicht dein Einkommen' };

  return (
    <TabPage
      title="Rückblick"
      tone="look"
      hero={
        <>
          {tabs}
          <div aria-live="polite">
            <h2 className="mb-3 mt-4 font-bold">{!w || w === weeks[weeks.length - 1] ? 'Diese Woche' : `${shortDay(w.monday)} bis ${shortDay(addDays(w.monday, 6))}`}</h2>
            <Figure>{euro(w?.cents ?? 0)}</Figure>
          </div>
          <p className="mb-3 mt-3">für Alltag und Extras</p>
          <div className="-mx-5"><Band /></div>
        </>
      }
    >
      {weeks.length > 1 && w ? <div className="mt-6"><WeekChart weeks={weeks} selected={w} onPick={pick} line={line} /></div> : <p className="mt-6 text-muted">Der Vergleich beginnt ab der zweiten Woche.</p>}
      {diff && <p className="mt-6 border-t border-line pt-4">{diff.from === 'import' ? `Vor ${APP_NAME}` : 'Anfangs'} etwa {euroRound(diff.before)} pro Woche, zuletzt etwa {euroRound(diff.after)}.</p>}
    </TabPage>
  );
}

function Worthwhile({ tabs }: { tabs: ReactNode }) {
  const { txs, cats, today } = useData();
  const rows = worthRows(txs);
  const total = worthTotal(txs);
  const waiting = toRate(txs, cats, today).length > 0;

  return (
    <TabPage
      title="Rückblick"
      tone="look"
      hero={
        <>
          {tabs}
          <h2 className="mb-3 mt-4 font-bold">Bewertete Käufe</h2>
          {total.cents > 0 && <Figure>{euro(total.worthCents)}</Figure>}
          <p className="mb-3 mt-3">{total.cents > 0 ? `von ${euro(total.cents)} haben sich gelohnt` : 'Noch nichts bewertet'}</p>
          <div className="-mx-5"><Band value={total.cents > 0 ? total.worthCents / total.cents : undefined} /></div>
        </>
      }
    >
      {waiting && <Button variant="outline" className="mt-6" onClick={() => go('/woche')}>Wochenrückblick starten</Button>}
      {rows.length > 0 && (
        <Section title="Nach Kategorie">
          <ul className="divide-y divide-line">
            {rows.map((w) => (
              <li key={w.categoryId} className="flex min-h-14 items-center gap-3 py-2">
                <span className="text-muted"><CategoryIcon icon={cats.get(w.categoryId)?.icon} /></span>
                <span className="min-w-0 flex-1 truncate">{cats.get(w.categoryId)?.name}</span>
                <span className="tnum"><strong className="text-[1.0625rem] font-bold">{euro(w.worthCents)}</strong> von {euro(w.cents)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </TabPage>
  );
}

interface Line {
  cents: number;
  label: string;
}

function Line({ label, cents }: { label: string; cents: number }) {
  return <div className="flex min-h-11 items-center justify-between"><dt className="text-muted">{label}</dt><dd className="tnum text-[1.0625rem] font-bold">{euro(cents)}</dd></div>;
}

/** One series, so no legend; the big number above names the chosen week. */
function WeekChart({ weeks, selected, onPick, line }: { weeks: WeekPoint[]; selected: WeekPoint; onPick: (monday: string) => void; line: Line | null }) {
  const ref = line?.cents ?? null;
  const max = Math.max(1, ref ?? 0, ...weeks.map((x) => x.cents)) * 1.08;
  const H = 176;
  return (
    <>
      <div className="relative -mx-1" style={{ height: H }}>
        <div className="absolute inset-0 flex items-end border-b border-line-strong">
          {weeks.map((x) => (
            <button key={x.monday} type="button" aria-pressed={x === selected} aria-label={`Woche ab ${shortDay(x.monday)}: ${euro(x.cents)}`} onClick={() => onPick(x.monday)} className="flex h-full flex-1 items-end justify-center">
              <span className="w-full max-w-7" style={{ height: Math.max(x.cents > 0 ? 3 : 0, (x.cents / max) * H), background: `var(${x === selected ? '--ink' : '--bar-soft'})` }} />
            </button>
          ))}
        </div>
        {ref !== null && <div aria-hidden className="pointer-events-none absolute inset-x-0 border-t-[1.5px] border-dashed border-muted" style={{ bottom: (ref / max) * H }} />}
      </div>
      <p className="mt-1.5 flex justify-between text-xs text-muted"><span>{shortDay(weeks[0]!.monday)}</span><span>Diese Woche</span></p>
      {line && <p className="mt-2 text-sm text-muted">Gestrichelt: {line.label}, {euroRound(line.cents)}</p>}
    </>
  );
}
