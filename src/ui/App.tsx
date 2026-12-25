import { ChartNoAxesColumn, Hourglass, House, Plus, WalletCards } from 'lucide-react';
import { ToastHost } from './components/toast';
import { DataProvider, useData } from './data';
import { go, useRoute } from './router';
import { isReady } from '../core/pause';
import { Home } from './screens/Home';
import { Entry } from './screens/Entry';
import { Welcome } from './screens/Welcome';
import { Wishes, WishNew, WishDecide } from './screens/Wishes';
import { Review } from './screens/Review';
import { Accounts } from './screens/Accounts';
import { Bookings } from './screens/Bookings';
import { RecurringScreen } from './screens/RecurringScreen';
import { SettingsScreen, CategoriesScreen } from './screens/SettingsScreen';
import { WeekCheck } from './screens/WeekCheck';
import { SetAside } from './screens/SetAside';

const TABS = [
  { path: '', label: 'Start', Icon: House, tone: 'week' },
  { path: 'warten', label: 'Wünsche', Icon: Hourglass, tone: 'wish' },
  null,
  { path: 'rueckblick', label: 'Rückblick', Icon: ChartNoAxesColumn, tone: 'look' },
  { path: 'konten', label: 'Konten', Icon: WalletCards, tone: 'bank' },
] as const;

function Nav({ active }: { active: string }) {
  const { wishes, now } = useData();
  const ready = wishes.some((w) => isReady(w, now));
  return (
    <nav aria-label="Hauptnavigation" className="fixed inset-x-0 bottom-0 z-20 border-t-[1.5px] border-ink bg-bg pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid h-17 max-w-lg grid-cols-5">
        {TABS.map((t) =>
          t ? (
            <button
              key={t.path}
              type="button"
              aria-current={active === t.path ? 'page' : undefined}
              onClick={() => active !== t.path && go(`/${t.path}`, { replace: active !== '' })}
              data-tone={t.tone}
              className={`flex h-full flex-col items-center justify-center gap-1 text-[min(0.875rem,3.7vw)] ${active === t.path ? 'bg-note font-bold text-note-ink' : 'text-muted active:bg-sunk'}`}
            >
              <t.Icon size={24} strokeWidth={active === t.path ? 2.25 : 1.75} aria-hidden />
              <span>{t.label}{t.path === 'warten' && ready && <span className="sr-only">, bereit zur Entscheidung</span>}</span>
            </button>
          ) : (
            <button key="plus" type="button" aria-label="Ausgabe eintragen" onClick={() => go('/neu')} className="key flex h-full items-center justify-center bg-accent text-accent-ink active:opacity-80">
              <Plus size={32} aria-hidden />
            </button>
          ),
        )}
      </div>
    </nav>
  );
}

function Screens() {
  const { settings, accounts } = useData();
  const { path, query } = useRoute();
  const [a = '', b] = path;

  if (!settings.onboarded || accounts.length === 0) return <Welcome />;
  switch (a) {
    case 'neu': return <Entry key={query.toString()} wishId={query.get('wunsch')} />;
    case 'buchung': return <Entry key={b} txId={b} />;
    case 'wunsch': return b ? <WishDecide key={b} id={b} /> : <WishNew name={query.get('name') ?? ''} link={query.get('link') ?? ''} />;
    case 'buchungen': return <Bookings categoryId={query.get('kategorie')} month={query.get('monat')} accountId={query.get('konto')} fixedOnly={query.has('fixkosten')} />;
    case 'fixkosten': return <RecurringScreen />;
    case 'einstellungen': return <SettingsScreen />;
    case 'kategorien': return <CategoriesScreen />;
    case 'woche': return <WeekCheck />;
    case 'zuruecklegen': return <SetAside cents={Math.max(0, Math.round(Number(query.get('betrag')) || 0))} fallback={query.get('von') === 'wunsch' ? '/warten' : '/'} forWeek={/^\d{4}-\d{2}-\d{2}$/.test(query.get('woche') ?? '') ? query.get('woche')! : undefined} />;
  }
  const tab = ['warten', 'rueckblick', 'konten'].includes(a) ? a : '';
  return (
    <>
      {tab === '' && <Home />}
      {tab === 'warten' && <Wishes />}
      {tab === 'rueckblick' && <Review />}
      {tab === 'konten' && <Accounts />}
      <Nav active={tab} />
    </>
  );
}

export function App() {
  return (
    <DataProvider>
      <Screens />
      <ToastHost />
    </DataProvider>
  );
}
