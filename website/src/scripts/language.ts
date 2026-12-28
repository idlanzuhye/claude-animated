import { dictionaries, type Key, type Lang } from '../i18n';

let current: Lang = document.documentElement.lang === 'ms' ? 'ms' : 'en';
export const getLang = (): Lang => current;
export const translate = (key: Key): string => dictionaries[current][key];

/** Rewrites all text in place. Fires "languagechange:site" so other parts can re-measure. */
function apply(lang: Lang): void {
  current = lang;
  const dict = dictionaries[lang];
  const all = (sel: string) => document.querySelectorAll<HTMLElement>(sel);

  document.documentElement.lang = lang;
  document.title = dict['meta.title'];
  for (const [sel, value] of [
    ['meta[name="description"]', dict['meta.description']],
    ['meta[property="og:title"]', dict['meta.title']],
    ['meta[property="og:description"]', dict['meta.description']],
  ] as const) {
    document.querySelector(sel)?.setAttribute('content', value);
  }
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonical) canonical.href = new URL(lang === 'ms' ? '/ms/' : '/', canonical.href).href;

  all('[data-i18n]').forEach((el) => { el.textContent = dict[el.dataset.i18n as Key]; });
  all('[data-i18n-alt]').forEach((el) => el.setAttribute('alt', dict[el.dataset.i18nAlt as Key]));
  all('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', dict[el.dataset.i18nAria as Key]));
  // Text that comes from the config instead of the dictionaries.
  all('[data-en][data-ms]').forEach((el) => { el.textContent = (lang === 'ms' ? el.dataset.ms : el.dataset.en) ?? ''; });
  all('[data-alt-en]').forEach((el) => el.setAttribute('alt', (lang === 'ms' ? el.dataset.altMs : el.dataset.altEn) ?? ''));
  all('[data-lang]').forEach((el) => {
    if (el.dataset.lang === lang) el.setAttribute('aria-current', 'true');
    else el.removeAttribute('aria-current');
  });
  window.dispatchEvent(new CustomEvent('languagechange:site', { detail: lang }));
}

export function initLanguage(): void {
  document.addEventListener('click', (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[data-lang]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const lang = link.dataset.lang as Lang;
    if (lang === current) return;
    // Keep the visitor on the section they were reading, since text length changes the page height.
    const anchor = [...document.querySelectorAll<HTMLElement>('main > section')].find((s) => s.getBoundingClientRect().bottom > innerHeight / 3);
    const before = anchor?.getBoundingClientRect().top ?? 0;
    apply(lang);
    if (anchor && scrollY > 0) scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: 'instant' });
    try { history.replaceState(null, '', link.pathname + location.search + location.hash); } catch { /* opened as a local file */ }
  });
}
