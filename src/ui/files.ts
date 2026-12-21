import { readBackup, writeBackup, writeCsv } from '../core/backup';
import { decodeText } from '../core/csv';
import { readIvy } from '../core/ivy';
import { dayKey } from '../core/time';
import { applyIvy, loadAll, replaceAll, updateSettings } from '../db/repo';
import { DB_NAME } from '../config';

function download(file: File): void {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** To the share sheet (Google Drive, Nextcloud …) if possible, otherwise a download. False = cancelled. */
async function hand(file: File): Promise<boolean> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
    }
  }
  download(file);
  return true;
}

export async function saveBackup(): Promise<boolean> {
  const now = new Date();
  const ok = await hand(new File([writeBackup(await loadAll(), now)], `${DB_NAME}-backup-${dayKey(now)}.json`, { type: 'application/json' }));
  if (ok) await updateSettings({ lastBackupAt: now.getTime() });
  return ok;
}

export async function saveCsv(): Promise<void> {
  await hand(new File([writeCsv(await loadAll())], `${DB_NAME}-${dayKey(new Date())}.csv`, { type: 'text/csv' }));
}

export async function restoreFile(f: File): Promise<string> {
  await replaceAll(readBackup(await f.text()));
  return 'Backup wiederhergestellt';
}

export async function importIvyFile(f: File): Promise<string> {
  const { accounts, categories } = await loadAll();
  const im = readIvy(decodeText(new Uint8Array(await f.arrayBuffer())), { accounts, categories }, dayKey(new Date()));
  if (!im.txs.length && !im.recurring.length) throw new Error('In der Datei stehen keine Buchungen.');
  const n = await applyIvy(im);
  const left = [im.planned && `${im.planned} geplante`, im.skipped && `${im.skipped} nicht lesbare`].filter(Boolean).join(' und ');
  return `${n.txs} Buchungen${n.recurring ? ` und ${n.recurring} regelmäßige` : ''} übernommen${left ? `, ${left} ausgelassen` : ''}`;
}
