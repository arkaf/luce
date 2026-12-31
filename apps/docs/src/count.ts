// Counts what people do that says they mean to use Luce (functions/api/event.ts):
// a total per day, gesture and page, nothing about who. `?count=off` on any
// page stops this browser counting (the owner's own visits), `?count=on`
// starts it again; the choice stays in localStorage (`luce-count`).

const KEY = 'luce-count';

const setting = new URLSearchParams(location.search).get('count');
try {
  if (setting === 'off') localStorage.setItem(KEY, 'off');
  if (setting === 'on') localStorage.removeItem(KEY);
} catch {
  // Storage blocked: the visit counts like any other.
}

const off = () => {
  try {
    return localStorage.getItem(KEY) === 'off';
  } catch {
    return false;
  }
};

/** The page, as the counts name it: a component's slug, or home, pro, custom. */
export const page = () => {
  const parts = location.pathname.replace(/\.html$/, '').split('/').filter(Boolean);
  return parts.at(-1) ?? 'home';
};

export function count(e: 'prompt' | 'code' | 'install' | 'tab' | 'snack' | 'claude' | 'chatgpt' | 'cursor', t: string = page()) {
  if (off()) return;
  const body = JSON.stringify({ e, t });
  try {
    if (navigator.sendBeacon?.('/api/event', new Blob([body], { type: 'text/plain' }))) return;
  } catch {
    // Fall through to fetch.
  }
  fetch('/api/event', { method: 'POST', body, keepalive: true }).catch(() => {});
}

/** The Snack opened, and install commands copied by hand, on every page. */
export function countEverywhere() {
  document.addEventListener('click', (ev) => {
    const a = (ev.target as Element | null)?.closest?.('a[href^="https://snack.expo.dev/"]');
    if (a) count('snack');
  });
  document.addEventListener('copy', () => {
    const text = String(document.getSelection() ?? '');
    if (/expo install|npm install|pnpm add|yarn add|bun add/.test(text)) count('install');
  });
}
