import { useState } from 'react';
import { updateSettings } from '../../db/repo';
import { useData } from '../data';
import { Button, Field, Sheet, TextInput } from './ui';
import { toast } from './toast';

/** One resolution, seen every time the app opens – quiet, because it is a reminder and not a task. */
export function PlanLine() {
  const { settings } = useData();
  const [open, setOpen] = useState(false);
  if (!settings.plan) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="mt-4 min-h-12 w-full py-1 text-left active:bg-sunk">
        <span className="block text-sm text-muted">Dein Vorsatz</span>
        <span className="break-words font-medium">{settings.plan}</span>
      </button>
      {open && <PlanSheet plan={settings.plan} onClose={() => setOpen(false)} />}
    </>
  );
}

function PlanSheet({ plan, onClose }: { plan: string; onClose: () => void }) {
  const [text, setText] = useState(plan);
  return (
    <Sheet title="Dein Vorsatz" onClose={onClose}>
      <form onSubmit={async (e) => { e.preventDefault(); await updateSettings({ plan: text.trim() || undefined }); onClose(); }}>
        <Field label="Wenn …, dann …">{(id) => <TextInput id={id} value={text} onChange={setText} maxLength={90} />}</Field>
        <Button type="submit" className="mt-5" disabled={!text.trim()}>Speichern</Button>
      </form>
      <Button variant="text" className="mt-2" onClick={async () => { await updateSettings({ plan: undefined }); onClose(); toast('Vorsatz entfernt', () => updateSettings({ plan })); }}>Entfernen</Button>
    </Sheet>
  );
}
