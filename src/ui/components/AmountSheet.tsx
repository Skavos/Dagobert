import { useState } from 'react';
import type { Cents } from '../../core/types';
import { centsToInput, parseCents } from '../../core/money';
import { updateSettings } from '../../db/repo';
import { useData } from '../data';
import { Button, Field, MoneyInput, Sheet } from './ui';
import { toast } from './toast';

export function AmountSheet({ title, label, hint, value, onSave, onClose }: { title: string; label: string; hint: string; value: Cents | undefined; onSave: (c: Cents | undefined) => Promise<void>; onClose: () => void }) {
  const [text, setText] = useState(value ? centsToInput(value) : '');
  const cents = parseCents(text) ?? 0;
  return (
    <Sheet title={title} onClose={onClose}>
      <form onSubmit={async (e) => { e.preventDefault(); await onSave(cents || undefined); onClose(); }}>
        <Field label={label} hint={hint}>{(id) => <MoneyInput id={id} value={text} onChange={setText} />}</Field>
        <Button type="submit" className="mt-5" disabled={cents === 0}>Speichern</Button>
      </form>
      {value !== undefined && <Button variant="text" className="mt-2" onClick={async () => { await onSave(undefined); onClose(); toast(`${title} gelöscht`, () => onSave(value)); }}>Löschen</Button>}
    </Sheet>
  );
}

/** Asked where it is useful – at the first wish – instead of during set-up. */
export function WageSheet({ onClose }: { onClose: () => void }) {
  const { settings } = useData();
  return (
    <AmountSheet title="Stundenlohn" label="Netto pro Stunde" value={settings.hourlyCents} onClose={onClose} onSave={(c) => updateSettings({ hourlyCents: c })}
      hint="Nettogehalt geteilt durch Arbeitsstunden im Monat." />
  );
}
