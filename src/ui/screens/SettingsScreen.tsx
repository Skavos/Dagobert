import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Plus } from 'lucide-react';
import type { Category, CategoryGroup, Settings } from '../../core/types';
import { GROUP_LABEL } from '../../core/categories';
import { centsToInput, euro, euroRound, parseCents } from '../../core/money';
import { cloudText } from '../../core/cloud';
import { dayKey, dayLabel } from '../../core/time';
import { APP_NAME } from '../../config';
import { useCloud } from '../cloudSync';
import { db } from '../../db/db';
import { eraseAll, loadAll, newId, replaceAll, updateSettings } from '../../db/repo';
import { useData } from '../data';
import { importIvyFile, restoreFile, saveBackup, saveCsv } from '../files';
import { go, useRoute } from '../router';
import { getTheme, setTheme, type ThemeChoice } from '../theme';
import { Button, Chip, CHOSEN, Field, IconButton, inputClass, MoneyInput, More, RowLink, Section, Segmented, Sheet, SubPage, TextInput, TextLink } from '../components/ui';
import { AmountSheet, WageSheet } from '../components/AmountSheet';
import { CATEGORY_ICONS, CategoryIcon, ICON_LABEL } from '../components/icons';
import { toast } from '../components/toast';

type Edit = 'limit' | 'hourly' | 'erase' | 'restore' | null;

export function SettingsScreen() {
  const { settings, today, typical, sustainable } = useData();
  const ask = useRoute().query.has('budget');
  const [edit, setEdit] = useState<Edit>(ask ? 'limit' : null);
  const [theme, pickTheme] = useState<ThemeChoice>(getTheme);
  const cloud = useCloud();
  const [safe, setSafe] = useState<boolean | null>(null);
  const ivy = useRef<HTMLInputElement>(null);
  const backup = useRef<HTMLInputElement>(null);
  useEffect(() => void navigator.storage?.persisted?.().then(setSafe), []);

  const read = (fn: (f: File) => Promise<string>) => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const before = await loadAll();
    try {
      toast(await fn(f), () => replaceAll(before));
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Die Datei ließ sich nicht lesen.');
    }
  };

  return (
    <SubPage title="Einstellungen">
      <Section first title="Geld">
        <RowLink value={settings.weeklyLimitCents ? euroRound(settings.weeklyLimitCents) : undefined} onClick={() => setEdit('limit')}>Wochenbudget</RowLink>
        <RowLink value={settings.hourlyCents ? euro(settings.hourlyCents) : undefined} onClick={() => setEdit('hourly')}>Stundenlohn</RowLink>
        <RowLink onClick={() => go('/kategorien')}>Kategorien</RowLink>
      </Section>

      <Section title="Sicherung">
        <p className="text-muted">{cloudText(cloud, 'Dagobert', 'Deine Daten liegen nur auf diesem Gerät.')}{cloud.at === undefined && (settings.lastBackupAt ? ` Letzte Sicherung: ${dayLabel(dayKey(new Date(settings.lastBackupAt)), today)}.` : ' Es gibt noch keine Sicherung.')}{safe === false && ' Installiere die App auf dem Startbildschirm, damit der Browser nichts löscht.'}</p>
        <Button className="mt-4" onClick={async () => { if (await saveBackup()) toast('Sicherung gespeichert'); }}>Sicherung speichern</Button>
      </Section>

      <Section title="Darstellung">
        <Segmented label="Darstellung" value={theme} onChange={(t) => { pickTheme(t); setTheme(t); }} options={[{ value: 'system', label: 'Automatisch' }, { value: 'light', label: 'Hell' }, { value: 'dark', label: 'Dunkel' }]} />
      </Section>
      <More title="Importieren, exportieren, löschen">
        <RowLink onClick={() => setEdit('restore')}>Sicherung laden</RowLink>
        <RowLink onClick={() => ivy.current?.click()}>Aus Ivy Wallet übernehmen</RowLink>
        <RowLink onClick={() => void saveCsv()}>Als Tabelle exportieren (CSV)</RowLink>
        <RowLink onClick={() => setEdit('erase')}>Alles löschen</RowLink>
      </More>
      <p className="mt-8 text-sm text-muted">{APP_NAME} {__APP_VERSION__}</p>

      <input ref={ivy} type="file" accept=".csv,text/csv,text/comma-separated-values,text/plain" hidden onChange={read(importIvyFile)} />
      <input ref={backup} type="file" accept=".json,application/json,.txt,text/plain" hidden onChange={read(restoreFile)} />

      {edit === 'limit' && (
        <AmountSheet title="Wochenbudget" label="Pro Woche" value={settings.weeklyLimitCents} onClose={() => setEdit(null)} onSave={(c) => updateSettings({ weeklyLimitCents: c })}
          hint={`Für Alltag und Extras, ohne Fixkosten.${typical !== null ? ` Typisch sind bei dir etwa ${euroRound(typical)}.` : ''}${sustainable !== null ? ` Dein Einkommen reicht für etwa ${euroRound(sustainable)}, wenn alle Fixkosten eingetragen sind.` : ''}`} />
      )}
      {edit === 'hourly' && <WageSheet onClose={() => setEdit(null)} />}
      {edit === 'restore' && (
        <Sheet title="Sicherung laden" onClose={() => setEdit(null)}>
          <p className="mb-5">Die Sicherung ersetzt alles, was jetzt in der App ist.</p>
          <Button onClick={() => { setEdit(null); backup.current?.click(); }}>Datei auswählen</Button>
          <Button variant="text" className="mt-2" onClick={() => setEdit(null)}>Abbrechen</Button>
        </Sheet>
      )}
      {edit === 'erase' && (
        <Sheet title="Alles löschen?" onClose={() => setEdit(null)}>
          <p className="mb-5">Alle Buchungen, Wünsche und Konten werden gelöscht. Ohne Sicherung sind sie weg.</p>
          <Button onClick={() => setEdit(null)}>Abbrechen</Button>
          <Button variant="outline" className="mt-3" onClick={async () => { const d = await loadAll(); await eraseAll(); go('/', { replace: true }); toast('Alles gelöscht', () => replaceAll(d)); }}>Alles löschen</Button>
        </Sheet>
      )}
    </SubPage>
  );
}

export function GoalSheet({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const { accounts } = useData();
  const g = settings.goal;
  const [name, setName] = useState(g?.name ?? '');
  const [text, setText] = useState(g ? centsToInput(g.cents) : '');
  const [accountId, setAccount] = useState(g?.accountId ?? accounts.find((a) => a.kind === 'savings' && !a.archived)?.id ?? '');
  const cents = parseCents(text) ?? 0;
  return (
    <Sheet title="Sparziel" onClose={onClose}>
      <div className="space-y-5">
        <Field label="Name">{(id) => <TextInput id={id} value={name} onChange={setName} maxLength={30} placeholder="Zum Beispiel Notgroschen" />}</Field>
        <Field label="Betrag">{(id) => <MoneyInput id={id} value={text} onChange={setText} />}</Field>
        <Field label="Konto">{(id) => <select id={id} value={accountId} onChange={(e) => setAccount(e.target.value)} className={inputClass}><option value="">Kein bestimmtes Konto</option>{accounts.filter((a) => !a.archived).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>}</Field>
        <Button disabled={!name.trim() || cents === 0} onClick={async () => { await updateSettings({ goal: { name: name.trim(), cents, ...(accountId ? { accountId } : {}) } }); onClose(); }}>Speichern</Button>
        {g && <Button variant="text" className="!mt-2" onClick={async () => { await updateSettings({ goal: undefined }); onClose(); toast('Sparziel gelöscht', () => updateSettings({ goal: g })); }}>Löschen</Button>}
      </div>
    </Sheet>
  );
}

const GROUP_HINT: Record<CategoryGroup, string> = {
  extra: 'Nicht nötig. Der Wochenrückblick fragt danach.',
  daily: 'Nötig, aber unterschiedlich hoch.',
  fixed: 'Zählt nicht zur Woche.',
  income: '',
};

export function CategoriesScreen() {
  const { categories } = useData();
  const [edit, setEdit] = useState<Partial<Category> | null>(null);
  const [sorting, setSorting] = useState(false);
  const away = categories.filter((c) => c.archived);
  /** Moves one place up within the group by swapping the two order numbers. */
  const up = async (c: Category, above: Category) => {
    await db.categories.bulkPut([{ ...c, order: above.order }, { ...above, order: c.order }]);
  };
  return (
    <SubPage title="Kategorien" fallback="/einstellungen" action={<TextLink className="px-3 text-[min(1rem,4.4vw)]" onClick={() => setSorting(!sorting)}>{sorting ? 'Fertig' : 'Sortieren'}</TextLink>}>
      {(Object.keys(GROUP_LABEL) as CategoryGroup[]).map((g, n) => {
        const list = categories.filter((c) => c.group === g && !c.archived);
        return (
          <Section key={g} first={n === 0} title={GROUP_LABEL[g]} action={!sorting && <IconButton label={`Neue Kategorie in ${GROUP_LABEL[g]}`} className="-mr-3" onClick={() => setEdit({ group: g })}><Plus size={22} aria-hidden /></IconButton>}>
            {GROUP_HINT[g] && <p className="mb-1 text-sm text-muted">{GROUP_HINT[g]}</p>}
            <ul className="divide-y divide-line">
              {list.map((c, i) => (
                <li key={c.id} className="flex items-center">
                  <button type="button" disabled={sorting} onClick={() => setEdit(c)} className="flex min-h-14 flex-1 items-center gap-3 text-left active:bg-sunk"><span className="text-muted"><CategoryIcon icon={c.icon} /></span>{c.name}</button>
                  {sorting && i > 0 && <IconButton label={`${c.name} nach oben`} className="-mr-3 text-muted" onClick={() => up(c, list[i - 1]!)}><ArrowUp size={20} aria-hidden /></IconButton>}
                </li>
              ))}
            </ul>
          </Section>
        );
      })}
      {away.length > 0 && !sorting && (
        <More title="Ausgeblendete Kategorien">
          {away.map((c) => <RowLink key={c.id} value="Einblenden" onClick={async () => { await db.categories.update(c.id, { archived: false }); toast('Kategorie eingeblendet', () => db.categories.put(c)); }}>{c.name}</RowLink>)}
        </More>
      )}
      {edit && <CategoryEditor c={edit} onClose={() => setEdit(null)} />}
    </SubPage>
  );
}

function CategoryEditor({ c, onClose }: { c: Partial<Category>; onClose: () => void }) {
  const { categories, txs, recurring } = useData();
  const [name, setName] = useState(c.name ?? '');
  const [icon, setIcon] = useState(c.icon ?? 'tag');
  const [group, setGroup] = useState<CategoryGroup>(c.group ?? 'extra');
  const used = !!c.id && (txs.some((t) => t.categoryId === c.id) || recurring.some((r) => r.categoryId === c.id));
  const save = async () => {
    await db.categories.put({ id: c.id ?? newId(), order: c.order ?? Math.max(0, ...categories.map((x) => x.order)) + 1, name: name.trim(), icon, group });
    onClose();
  };
  const remove = async () => {
    if (used) await db.categories.update(c.id!, { archived: true });
    else await db.categories.delete(c.id!);
    onClose();
    toast(used ? 'Kategorie ausgeblendet' : 'Kategorie gelöscht', () => db.categories.put(c as Category));
  };
  return (
    <Sheet title={c.id ? 'Kategorie bearbeiten' : 'Neue Kategorie'} onClose={onClose}>
      <div className="space-y-5">
        <Field label="Name">{(id) => <TextInput id={id} value={name} onChange={setName} maxLength={24} autoFocus={!c.id} />}</Field>
        <div role="group" aria-label="Gruppe" className="grid grid-cols-2 gap-2">{(Object.keys(GROUP_LABEL) as CategoryGroup[]).map((g) => <Chip key={g} on={g === group} onClick={() => setGroup(g)}>{GROUP_LABEL[g]}</Chip>)}</div>
        <div role="group" aria-label="Symbol" className="grid grid-cols-6 gap-1">
          {Object.keys(CATEGORY_ICONS).map((k) => (
            <button key={k} type="button" aria-label={ICON_LABEL[k]} aria-pressed={k === icon} onClick={() => setIcon(k)} className={`flex min-h-12 items-center justify-center rounded-[3px] ${k === icon ? CHOSEN : 'active:bg-sunk'}`}><CategoryIcon icon={k} /></button>
          ))}
        </div>
        <Button disabled={!name.trim()} onClick={save}>Speichern</Button>
        {c.id && <Button variant="text" className="!mt-2" onClick={remove}>{used ? 'Ausblenden' : 'Löschen'}</Button>}
      </div>
    </Sheet>
  );
}
