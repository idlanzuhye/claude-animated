/**
 * Optional analytics. Nothing is sent unless a provider is set in src/config/site.ts.
 * Every event is also dispatched as "eyzii:track" on window, so another tool can listen in.
 */
import { site } from '../config/site';

export function track(event: string, props: Record<string, string> = {}): void {
  window.dispatchEvent(new CustomEvent('eyzii:track', { detail: { event, ...props } }));
  const provider = site.analytics.provider as string;
  if (provider === 'plausible') window.plausible?.(event, { props });
  if (provider === 'ga4') (window as Window & { gtag?: (...a: unknown[]) => void }).gtag?.('event', event, props);
}

export function initAnalytics(): void {
  document.addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-track]');
    if (!el) return;
    const props: Record<string, string> = { language: document.documentElement.lang };
    if (el.dataset.trackPlace) props.place = el.dataset.trackPlace;
    if (el.dataset.trackPackage) props.package = el.dataset.trackPackage;
    const event = el.dataset.track!;
    track(event, props);
    if (event !== 'whatsapp_click' && el.getAttribute('href')?.startsWith('https://wa.me/')) track('whatsapp_click', props);
  });
  window.addEventListener('languagechange:site', (e) => track('language_select', { language: String((e as CustomEvent).detail) }));
}
