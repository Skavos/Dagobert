import { THEME_KEY } from '../config';

export type ThemeChoice = 'system' | 'light' | 'dark';
const COLORS = { light: '#f1f4f1', dark: '#0f1513' } as const;

export function getTheme(): ThemeChoice {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === 'light' || t === 'dark' ? t : 'system';
  } catch {
    return 'system';
  }
}

function paint(t: ThemeChoice) {
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  metas.forEach((m, i) => (m.content = t === 'system' ? (i === 0 ? COLORS.light : COLORS.dark) : COLORS[t]));
}

export function setTheme(t: ThemeChoice) {
  try {
    if (t === 'system') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, t);
  } catch {
    /* private mode */
  }
  if (t === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
  paint(t);
}

paint(getTheme());
