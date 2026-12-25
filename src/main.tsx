import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './ui/index.css';
import './ui/theme';
import { App } from './ui/App';
import { startCloudSync } from './ui/cloudSync';
import { setUpPress } from './ui/press';
import { parseShared } from './core/pause';

/** App-icon shortcuts and „Teilen → App“ arrive as a query; turn it into a route once. */
function openedWith(): void {
  const q = new URLSearchParams(location.search);
  let hash: string | null = null;
  if (q.get('neu') === 'ausgabe') hash = '#/neu';
  else if (q.get('neu') === 'wunsch') hash = '#/wunsch';
  else if (q.has('title') || q.has('text') || q.has('url')) {
    const s = parseShared({ title: q.get('title'), text: q.get('text'), url: q.get('url') });
    hash = `#/wunsch?${new URLSearchParams({ name: s.name, link: s.link ?? '' })}`;
  }
  if (hash) history.replaceState(null, '', location.pathname + hash);
}

openedWith();
setUpPress();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
void navigator.storage?.persist?.();

// The first screen comes first. After that the app saves itself to the own Nextcloud, if Klarheit is connected.
setTimeout(startCloudSync, 1500);
