import type { Key } from '../i18n';
import { getLang, translate } from './language';

interface Activity { id: string; type: 'enquiry' | 'confirmed'; at: string }
const SEEN = 'eyzii:seen-bookings';

const isActivity = (x: unknown): x is Activity => {
  const a = x as Partial<Activity> | null;
  return !!a && typeof a.id === 'string' && (a.type === 'enquiry' || a.type === 'confirmed') && typeof a.at === 'string' && !Number.isNaN(Date.parse(a.at));
};
const readSeen = (): string[] => { try { return JSON.parse(localStorage.getItem(SEEN) ?? '[]') as string[]; } catch { return []; } };
const markSeen = (id: string) => { try { localStorage.setItem(SEEN, JSON.stringify([...readSeen(), id].slice(-50))); } catch { /* private mode */ } };

function ago(at: string): string {
  const minutes = Math.round((Date.parse(at) - Date.now()) / 60000);
  const f = new Intl.RelativeTimeFormat(getLang(), { numeric: 'auto' });
  if (minutes > -60) return f.format(minutes, 'minute');
  if (minutes > -1440) return f.format(Math.round(minutes / 60), 'hour');
  return f.format(Math.round(minutes / 1440), 'day');
}

/** Shows at most one real, recent, unseen booking event per visit. Any problem means silence. */
export async function initBookingToast(): Promise<void> {
  const region = document.querySelector<HTMLElement>('[data-toast-region]');
  const toast = region?.querySelector<HTMLElement>('[data-toast]');
  if (!region || !toast) return;
  const text = toast.querySelector<HTMLElement>('[data-toast-text]')!;
  const time = toast.querySelector<HTMLElement>('[data-toast-time]')!;

  let event: Activity | undefined;
  let demo = false;
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('demo') === 'bookings') {
    demo = true;
    event = { id: 'demo', type: 'enquiry', at: new Date().toISOString() };
  } else if (region.dataset.feed) {
    try {
      const res = await fetch(region.dataset.feed, { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { events?: unknown };
      const maxAge = Number(region.dataset.maxAge) * 3600_000;
      const seen = readSeen();
      event = (Array.isArray(data.events) ? data.events : [])
        .filter(isActivity)
        .filter((a) => { const age = Date.now() - Date.parse(a.at); return age >= 0 && age <= maxAge && !seen.includes(a.id); })
        .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
    } catch { return; }
  }
  if (!event) return;
  const shown = event;

  const paint = () => {
    text.textContent = translate(`toast.${shown.type}` as Key);
    time.textContent = demo ? translate('toast.demo') : ago(shown.at);
  };
  const close = () => { toast.hidden = true; };
  toast.querySelector('[data-toast-close]')?.addEventListener('click', close);
  window.addEventListener('languagechange:site', paint);
  setTimeout(() => {
    paint();
    toast.hidden = false;
    if (!demo) markSeen(shown.id);
    let hide = window.setTimeout(close, 9000);
    toast.addEventListener('pointerenter', () => clearTimeout(hide));
    toast.addEventListener('pointerleave', () => { hide = window.setTimeout(close, 3000); });
    toast.addEventListener('focusin', () => clearTimeout(hide));
  }, 5000);
}
