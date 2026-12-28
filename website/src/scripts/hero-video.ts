import type { VideoFiles } from '../config/site';
import { translate } from './language';

/**
 * The still image is always there. The video is fetched only when motion is welcome and data
 * saving is off, and fades in once it is really playing, so any failure leaves the still in place.
 */
export function initHeroVideo(): void {
  const video = document.querySelector<HTMLVideoElement>('[data-hero-video]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-hero-toggle]');
  if (!video || !toggle) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  let userPaused = false;

  const load = () => {
    const files = JSON.parse((innerWidth < 640 ? video.dataset.mobile : video.dataset.desktop) ?? '{}') as VideoFiles;
    for (const [type, src] of [['video/webm', files.webm], ['video/mp4', files.mp4]] as const) {
      if (src) video.append(Object.assign(document.createElement('source'), { src, type }));
    }
    video.load();
  };
  const play = () => {
    if (!video.children.length) load();
    void video.play().catch(() => { /* Autoplay refused, e.g. iPhone low power mode: the still stays. */ });
  };
  const sync = () => {
    const paused = video.paused;
    toggle.toggleAttribute('data-paused', paused);
    toggle.dataset.i18nAria = paused ? 'a11y.play' : 'a11y.pause';
    toggle.setAttribute('aria-label', translate(paused ? 'a11y.play' : 'a11y.pause'));
  };

  video.addEventListener('playing', () => { video.classList.add('is-playing'); toggle.hidden = false; sync(); });
  video.addEventListener('pause', sync);
  toggle.addEventListener('click', () => {
    userPaused = !video.paused;
    if (userPaused) video.pause(); else play();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) { video.pause(); video.classList.remove('is-playing'); toggle.hidden = true; }
  });
  if (reduced.matches || saveData) return;

  const start = () => {
    new IntersectionObserver(([entry]) => {
      if (userPaused || reduced.matches) return;
      if (entry?.isIntersecting) play(); else video.pause();
    }).observe(video);
  };
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
}
