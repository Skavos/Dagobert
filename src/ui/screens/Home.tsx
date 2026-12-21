import { Settings as Gear, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { euro, euroRound } from '../../core/money';
import { frameWords, daysSinceEntry, toRate, weekSpend, weekToCheck, yardstick } from '../../core/stats';
import { isReady, wishLine } from '../../core/pause';
import { addDays, DAY_MS, shortDay, weekStart } from '../../core/time';
import { updateSettings } from '../../db/repo';
import { useData } from '../data';
import { go } from '../router';
import { Button, Figure, IconButton, Section, TabPage } from '../components/ui';
import { TxList } from '../components/TxList';
import { Band, Rosette } from '../components/Note';
import { PlanLine } from '../components/Plan';

export function Home() {
  const { txs, cats, today, settings, typical, sustainable } = useData();
  const monday = weekStart(today);
  const spent = weekSpend(txs, cats, monday);
  const limit = settings.weeklyLimitCents;
  const ref = yardstick(typical, sustainable);
  const recent = txs.filter((t) => t.day >= addDays(today, -6) && t.day <= today).slice(0, 12);

  return (
    <TabPage
      title="Diese Woche"
      tone="week"
      action={<IconButton label="Einstellungen" onClick={() => go('/einstellungen')}><Gear size={24} strokeWidth={1.75} aria-hidden /></IconButton>}
      hero={
        <>
          <Figure>{euro(spent)}</Figure>
          <p className="mb-3 mt-3">
            {limit ? frameWords(spent, limit)
              : ref ? (ref.kind === 'typical' ? `Eine typische Woche kostet dich etwa ${euroRound(ref.cents)}.` : `Dein Einkommen reicht für etwa ${euroRound(ref.cents)} pro Woche.`)
              : `Alltag und Extras seit Montag, ${shortDay(monday)}`}
          </p>
          <div className="-mx-5"><Band value={limit ? spent / limit : undefined} /></div>
        </>
      }
    >
      <Prompt />

      <Button variant="outline" className="mt-6" onClick={() => go('/wunsch')}>Ich überlege, etwas zu kaufen</Button>
      <PlanLine />

      <Section title="Zuletzt" action={txs.length > 0 && <button type="button" onClick={() => go('/buchungen')} className="-mr-2 min-h-12 px-2 font-bold underline decoration-[1.5px] underline-offset-4">Alle</button>}>
        {recent.length ? <TxList txs={recent} /> : <p className="text-muted">Noch nichts eingetragen. Mit dem + trägst du deine nächste Ausgabe ein.</p>}
      </Section>
    </TabPage>
  );
}

/** At most one request at a time, most useful first. */
function Prompt() {
  const d = useData();
  const { txs, wishes, now, today, settings, cats } = d;

  const ready = wishes.filter((w) => isReady(w, now)).sort((a, b) => a.decideAt - b.decideAt)[0];
  if (ready) {
    return (
      <Card onOpen={() => go(`/wunsch/${ready.id}`)} action="Entscheiden" icon={<Rosette id={ready.id} ripe={1} size={64} />}>
        <strong className="block text-lg leading-snug">Willst du es noch?</strong>{wishLine(ready)}
      </Card>
    );
  }
  const idle = daysSinceEntry(txs, now);
  if (idle !== null && idle >= 5 && now - (settings.welcomeBackAt ?? 0) > 5 * DAY_MS) {
    const seen = () => updateSettings({ welcomeBackAt: Date.now() });
    return (
      <Card onOpen={() => { void seen(); go('/konten'); }} action="Kontostand prüfen" onDismiss={seen}>
        <strong className="block text-lg leading-snug">Schön, dass du wieder da bist.</strong>Du musst nichts nachtragen. Prüfe nur kurz deinen Kontostand.
      </Card>
    );
  }
  const week = weekToCheck(new Date(now), today);
  if (week && (settings.checkedWeek ?? '') < week && (toRate(txs, cats, today).length > 0 || weekSpend(txs, cats, week) > 0)) {
    return (
      <Card onOpen={() => go('/woche')} action="Zurückblicken" onDismiss={() => updateSettings({ checkedWeek: week })}>
        <strong className="block text-lg leading-snug">Wochenrückblick</strong>Was hat sich gelohnt? Dauert etwa eine Minute.
      </Card>
    );
  }
  if (!settings.weeklyLimitCents && d.typical !== null && !settings.budgetHintSeen) {
    const seen = () => updateSettings({ budgetHintSeen: true });
    return (
      <Card onOpen={() => { void seen(); go('/einstellungen?budget'); }} action="Wochenbudget festlegen" onDismiss={seen}>
        <strong className="block text-lg leading-snug">Jetzt kennst du deine Wochen.</strong>Eine typische kostet etwa {euroRound(d.typical)}. Willst du dir ein Budget setzen?
      </Card>
    );
  }
  if (now - (settings.backupHintAt ?? 0) < 14 * DAY_MS) return null;
  const since = settings.lastBackupAt ? now - settings.lastBackupAt : null;
  if ((since === null && txs.length >= 20) || (since !== null && since > 30 * DAY_MS)) {
    return (
      <Card onOpen={() => go('/einstellungen')} action="Backup machen" onDismiss={() => updateSettings({ backupHintAt: Date.now() })}>
        <strong className="block text-lg leading-snug">Backup</strong>Deine Daten liegen nur auf diesem Handy.
      </Card>
    );
  }
  return null;
}

function Card({ children, action, onOpen, onDismiss, icon }: { children: ReactNode; action: string; onOpen: () => void; onDismiss?: () => unknown; icon?: ReactNode }) {
  return (
    <aside className="mt-6 border-b border-line pb-6">
      <div className="flex items-center gap-4">
        {icon}
        <p className="min-w-0 flex-1 break-words">{children}</p>
        {onDismiss && <IconButton label="Ausblenden" onClick={onDismiss} className="-mr-3 -mt-2 self-start text-muted"><X size={22} aria-hidden /></IconButton>}
      </div>
      <Button className="mt-4" onClick={onOpen}>{action}</Button>
    </aside>
  );
}
