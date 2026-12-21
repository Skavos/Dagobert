import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { euro, euroRound } from '../../core/money';
import { change, monthSummary, weekSeries, worthRows, yardstick, type WeekPoint } from '../../core/stats';
import { addDays, addMonth, monthLabel, monthOf, shortDay } from '../../core/time';
import { APP_NAME } from '../../config';
import { useData } from '../data';
import { go } from '../router';
import { Band } from '../components/Note';
import { Figure, IconButton, RowLink, Section, TabPage } from '../components/ui';
import { CategoryIcon } from '../components/icons';

export function Review() {
  const data = useData();
  const { txs, cats, today, settings, typical, sustainable } = data;
  const [month, setMonth] = useState(monthOf(today));
  const s = monthSummary(data, month);
  const first = txs.length ? monthOf(txs[txs.length - 1]!.day) : month;
  const rows = s.byCategory.filter((r) => r.group !== 'fixed' && r.cents > 0);
  const max = Math.max(1, ...rows.map((r) => r.cents));
  const weeks = weekSeries(txs, cats, today, 8);
  const worth = worthRows(txs);
  const diff = change(txs, cats, today, settings.startedAt);
  const ref = yardstick(typical, sustainable);
  const line: Line | null = settings.weeklyLimitCents ? { cents: settings.weeklyLimitCents, label: 'dein Wochenbudget' } : ref && { cents: ref.cents, label: ref.kind === 'typical' ? 'eine typische Woche' : 'so weit reicht dein Einkommen' };

  return (
    <TabPage
      title="Rückblick"
      tone="look"
      action={
        <>
          <IconButton label="Vorheriger Monat" disabled={month <= first} className="disabled:opacity-35" onClick={() => setMonth(addMonth(month, -1))}><ChevronLeft size={24} aria-hidden /></IconButton>
          <IconButton label="Nächster Monat" disabled={month >= monthOf(today)} className="disabled:opacity-35" onClick={() => setMonth(addMonth(month, 1))}><ChevronRight size={24} aria-hidden /></IconButton>
        </>
      }
      hero={
        <>
          <h2 className="mb-2 font-bold" aria-live="polite">{monthLabel(month, today)}</h2>
          <Figure>{euroRound(s.open)}</Figure>
          <p className="mb-3 mt-3">für Alltag und Extras</p>
          <div className="-mx-5"><Band /></div>
        </>
      }
    >
      <dl className="mt-4 divide-y divide-line">
        <Line label="Fixkosten" cents={s.fixed} />
        <Line label="Einnahmen" cents={s.income} />
        {s.untracked !== 0 && <Line label="Nicht eingetragen" cents={s.untracked} />}
      </dl>

      {rows.length > 0 && (
        <Section title="Wofür">
          <ul>
            {rows.map((r) => {
              const c = cats.get(r.categoryId ?? '');
              return (
                <li key={r.categoryId ?? 'ohne'}>
                  <button type="button" onClick={() => go(`/buchungen?kategorie=${encodeURIComponent(r.categoryId ?? 'ohne')}&monat=${month}`)} className="flex min-h-14 w-full items-center gap-3 py-1.5 text-left active:bg-sunk">
                    <span className="text-muted"><CategoryIcon icon={c?.icon} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex justify-between gap-3"><span className="truncate">{c?.name ?? 'Ohne Kategorie'}</span><span className="tnum font-semibold">{euro(r.cents)}</span></span>
                      <span aria-hidden className="mt-1 block h-2 bg-ink" style={{ width: `${Math.max(1, (r.cents / max) * 100)}%` }} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {weeks.length > 1 && <Section title="Letzte Wochen">
        <WeekChart weeks={weeks} line={line} />
        {diff && <p className="mt-4">{diff.from === 'import' ? `Vor ${APP_NAME}` : 'In deinen ersten vier Wochen'} etwa {euroRound(diff.before)} pro Woche, zuletzt etwa {euroRound(diff.after)}.</p>}
      </Section>}

      {worth.length > 0 && (
        <Section title="Hat es sich gelohnt?">
          <ul className="divide-y divide-line">
            {worth.map((w) => (
              <li key={w.categoryId} className="flex min-h-13 items-center gap-3 py-2">
                <span className="text-muted"><CategoryIcon icon={cats.get(w.categoryId)?.icon} /></span>
                <span className="min-w-0 flex-1 truncate">{cats.get(w.categoryId)?.name}</span>
                <span className="tnum"><strong>{euroRound(w.worthCents)}</strong> von {euroRound(w.cents)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <div className="mt-8 border-t border-line"><RowLink onClick={() => go('/buchungen')}>Alle Buchungen</RowLink></div>
    </TabPage>
  );
}

interface Line {
  cents: number;
  label: string;
}

function Line({ label, cents }: { label: string; cents: number }) {
  return <div className="flex min-h-11 items-center justify-between"><dt className="text-muted">{label}</dt><dd className="tnum font-semibold">{euro(cents)}</dd></div>;
}

/** One series, so no legend; tapping a column names its week and value in the line above. */
function WeekChart({ weeks, line }: { weeks: WeekPoint[]; line: Line | null }) {
  const { today } = useData();
  const [i, setI] = useState(weeks.length - 1);
  const w = weeks[Math.min(i, weeks.length - 1)]!;
  const ref = line?.cents ?? null;
  const max = Math.max(1, ref ?? 0, ...weeks.map((x) => x.cents)) * 1.08;
  const H = 128;
  return (
    <>
      <p aria-live="polite" className="mb-3 flex items-baseline justify-between"><span className="text-muted">{shortDay(w.monday)} bis {w.monday === weeks[weeks.length - 1]!.monday ? 'heute' : shortDay(addDays(w.monday, 6))}</span><span className="tnum text-xl font-bold">{euro(w.cents)}</span></p>
      <div className="relative -mx-1" style={{ height: H }}>
        <div className="absolute inset-0 flex items-end border-b border-line-strong">
          {weeks.map((x, k) => (
            <button key={x.monday} type="button" aria-pressed={k === i} aria-label={`Woche ab ${shortDay(x.monday)}: ${euro(x.cents)}`} onClick={() => setI(k)} onMouseEnter={() => setI(k)} className="flex h-full flex-1 items-end justify-center">
              <span className="w-full max-w-7" style={{ height: Math.max(x.cents > 0 ? 3 : 0, (x.cents / max) * H), background: `var(${x === w ? '--ink' : '--bar-soft'})` }} />
            </button>
          ))}
        </div>
        {ref !== null && <div aria-hidden className="pointer-events-none absolute inset-x-0 border-t-[1.5px] border-dashed border-muted" style={{ bottom: (ref / max) * H }} />}
      </div>
      <p className="mt-1.5 flex justify-between text-xs text-muted"><span>{shortDay(weeks[0]!.monday)}</span><span>{weeks[weeks.length - 1]!.monday <= today ? 'Diese Woche' : ''}</span></p>
      {line && <p className="mt-2 text-sm text-muted">Gestrichelt: {line.label}, {euroRound(line.cents)}</p>}
    </>
  );
}
