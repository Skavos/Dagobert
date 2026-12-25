import { ChevronRight, DatabaseBackup, Gauge, NotebookPen, Settings as Gear, WalletCards, X, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { euro, euroRound } from '../../core/money';
import { frameWords, daysSinceEntry, toRate, weekHasRefund, weekSpend, weekToCheck, yardstick, isPriceChange } from '../../core/stats';
import { cloudCares } from '../../core/cloud';
import { isReady, wishLine } from '../../core/pause';
import { DAY_MS, weekStart } from '../../core/time';
import { updateSettings } from '../../db/repo';
import { useCloud } from '../cloudSync';
import { useData } from '../data';
import { saveBackup } from '../files';
import { go } from '../router';
import { Button, Figure, IconButton, Section, TabPage, TextLink } from '../components/ui';
import { CloudSign } from '../components/CloudSign';
import { RecentTxs } from '../components/TxList';
import { Band, Rosette } from '../components/Note';
import { PlanLine } from '../components/Plan';
import { toast } from '../components/toast';

/** Enough to see whether the last purchase is in; everything else is one tap away. */
const RECENT = 5;

export function Home() {
  const { txs, cats, accounts, today, settings, typical, sustainable } = useData();
  const monday = weekStart(today);
  const spent = weekSpend(txs, cats, monday);
  const limit = settings.weeklyLimitCents;
  const ref = yardstick(typical, sustainable);
  // „−150 €“ from the stock market looks like a purchase here; it is listed with the account.
  const recent = txs.filter((t) => t.day <= today && !isPriceChange(t, accounts)).slice(0, RECENT);

  return (
    <TabPage
      title="Diese Woche"
      tone="week"
      action={<><CloudSign onOpen={() => go('/einstellungen')} className="-mr-1" /><IconButton label="Einstellungen" onClick={() => go('/einstellungen')}><Gear size={24} strokeWidth={1.75} aria-hidden /></IconButton></>}
      hero={
        <>
          <Figure>{euro(spent)}</Figure>
          <p className="mb-3 mt-3">
            {limit ? frameWords(spent, limit, weekHasRefund(txs, cats, monday))
              : ref ? (ref.kind === 'typical' ? `Typisch sind etwa ${euroRound(ref.cents)} pro Woche` : `Dein Einkommen reicht für etwa ${euroRound(ref.cents)} pro Woche`)
              : 'für Alltag und Extras'}
          </p>
          <div className="-mx-5"><Band name={monday} value={limit ? spent / limit : undefined} /></div>
        </>
      }
    >
      <Prompt />

      <Button variant="outline" className="mt-6" onClick={() => go('/wunsch')}>Neuer Wunsch</Button>
      <PlanLine />

      <Section title="Zuletzt" action={txs.length > RECENT && <TextLink className="-mr-2 px-2" onClick={() => go('/buchungen')}>Alle Buchungen</TextLink>}>
        {recent.length ? <RecentTxs txs={recent} /> : <p className="text-muted">Noch keine Buchungen. Tippe auf +, um eine Ausgabe einzutragen.</p>}
      </Section>
    </TabPage>
  );
}

/** At most one request at a time, most useful first. */
function Prompt() {
  const d = useData();
  const cloud = useCloud();
  const { txs, wishes, now, today, settings, cats } = d;

  const ready = wishes.filter((w) => isReady(w, now)).sort((a, b) => a.decideAt - b.decideAt)[0];
  if (ready) {
    return (
      <Card onOpen={() => go(`/wunsch/${ready.id}`)} action="Entscheiden" icon={<Rosette id={ready.id} ripe={1} size={48} />}>
        <strong className="block leading-snug">Willst du es noch?</strong>{wishLine(ready)}
      </Card>
    );
  }
  const idle = daysSinceEntry(txs, now);
  if (idle !== null && idle >= 5 && now - (settings.welcomeBackAt ?? 0) > 5 * DAY_MS) {
    const seen = () => updateSettings({ welcomeBackAt: Date.now() });
    return (
      <Card onOpen={() => { void seen(); go(`/konten?pruefen=${encodeURIComponent(d.accounts.find((a) => a.id === settings.lastAccountId && !a.archived)?.id ?? d.accounts.find((a) => !a.archived)?.id ?? '')}`); }} action="Prüfen" icon={<Sign Icon={WalletCards} />} onDismiss={seen}>
        <strong className="block leading-snug">Stimmt der Kontostand?</strong>Du musst nichts nachtragen.
      </Card>
    );
  }
  const week = weekToCheck(new Date(now), today);
  if (week && (settings.checkedWeek ?? '') < week && (toRate(txs, cats, today).length > 0 || weekSpend(txs, cats, week) > 0)) {
    return (
      <Card onOpen={() => go('/woche')} action="Starten" icon={<Sign Icon={NotebookPen} />} onDismiss={() => updateSettings({ checkedWeek: week })}>
        <strong className="block leading-snug">Wochenrückblick</strong>Dauert etwa eine Minute.
      </Card>
    );
  }
  if (!settings.weeklyLimitCents && d.typical !== null && !settings.budgetHintSeen) {
    const seen = () => updateSettings({ budgetHintSeen: true });
    return (
      <Card onOpen={() => { void seen(); go('/einstellungen?budget'); }} action="Festlegen" icon={<Sign Icon={Gauge} />} onDismiss={seen}>
        <strong className="block leading-snug">Wochenbudget festlegen?</strong>Typisch sind bei dir etwa {euroRound(d.typical)}.
      </Card>
    );
  }
  if (now - (settings.backupHintAt ?? 0) < 14 * DAY_MS) return null;
  const since = settings.lastBackupAt ? now - settings.lastBackupAt : null;
  if (cloudCares(cloud)) return null;
  if ((since === null && txs.length >= 20) || (since !== null && since > 30 * DAY_MS)) {
    return (
      <Card onOpen={async () => { if (await saveBackup()) toast('Sicherung gespeichert'); }} action="Sicherung speichern" icon={<Sign Icon={DatabaseBackup} />} onDismiss={() => updateSettings({ backupHintAt: Date.now() })}>
        <strong className="block leading-snug">Sicherung</strong>{since === null ? 'Deine Daten liegen nur auf diesem Handy.' : 'Die letzte ist über einen Monat her.'}
      </Card>
    );
  }
  return null;
}

const Sign = ({ Icon }: { Icon: LucideIcon }) => <Icon size={28} strokeWidth={1.75} className="shrink-0" aria-hidden />;

/** One row instead of a block with its own button: all of it can be tapped, and the page stays one page. */
function Card({ children, action, onOpen, onDismiss, icon }: { children: ReactNode; action: string; onOpen: () => void; onDismiss?: () => unknown; icon: ReactNode }) {
  return (
    <aside className="flex items-start border-b border-line">
      <button type="button" onClick={onOpen} className="flex min-h-20 min-w-0 flex-1 items-center gap-4 py-4 text-left active:bg-sunk">
        {icon}
        <span className="min-w-0 flex-1 break-words">
          {children}
          <span className="mt-1 flex items-center gap-1 font-bold"><span className="underline decoration-[1.5px] underline-offset-4">{action}</span><ChevronRight size={18} aria-hidden /></span>
        </span>
      </button>
      {onDismiss && <IconButton label="Hinweis schließen" onClick={onDismiss} className="-mr-3 mt-1 text-muted"><X size={22} aria-hidden /></IconButton>}
    </aside>
  );
}
