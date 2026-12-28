import { translate } from './language';

export function initNavigation(): void {
  const header = document.querySelector<HTMLElement>('[data-header]');
  const button = document.querySelector<HTMLButtonElement>('[data-menu-button]');
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  const main = document.querySelector<HTMLElement>('main');
  const footer = document.querySelector<HTMLElement>('footer');
  if (!header || !button || !menu || !main) return;

  const isOpen = () => button.getAttribute('aria-expanded') === 'true';
  const paint = () => header.classList.toggle('is-solid', scrollY > 40 && !isOpen());

  const setMenu = (open: boolean) => {
    button.setAttribute('aria-expanded', String(open));
    button.dataset.i18nAria = open ? 'a11y.menuClose' : 'a11y.menuOpen';
    button.setAttribute('aria-label', translate(open ? 'a11y.menuClose' : 'a11y.menuOpen'));
    menu.hidden = !open;
    main.inert = open;
    if (footer) footer.inert = open;
    document.documentElement.style.overflow = open ? 'hidden' : '';
    paint();
  };

  button.addEventListener('click', () => setMenu(!isOpen()));
  menu.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-menu-link]')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { setMenu(false); button.focus(); } });
  matchMedia('(min-width: 1280px)').addEventListener('change', (e) => { if (e.matches && isOpen()) setMenu(false); });
  addEventListener('scroll', paint, { passive: true });
  paint();

  // Underline the section being read.
  const links = new Map([...document.querySelectorAll<HTMLElement>('[data-nav]')].map((a) => [a.dataset.nav, a]));
  const seen = new IntersectionObserver(
    (entries) => entries.forEach((en) => {
      const link = links.get(en.target.id);
      if (en.isIntersecting) link?.setAttribute('aria-current', 'location');
      else link?.removeAttribute('aria-current');
    }),
    { rootMargin: '-45% 0px -54% 0px' },
  );
  main.querySelectorAll('section[id]').forEach((s) => seen.observe(s));
}
