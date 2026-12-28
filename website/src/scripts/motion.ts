import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const q = <E extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<E>(s)];

export function initMotion(): void {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const mm = gsap.matchMedia();

  mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 1024px)' }, (ctx) => {
    const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
    if (!motion) return;

    // Content already on screen (e.g. after a refresh halfway down) is left alone.
    const below = (el: Element) => el.getBoundingClientRect().top > innerHeight * 0.92;

    q('[data-lines]').filter(below).forEach((el) => {
      gsap.from(q('.line > span', el), { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.12, scrollTrigger: { trigger: el, start: 'top 84%', once: true } });
    });
    q('[data-reveal]').filter(below).forEach((el) => {
      gsap.from(el, { y: 36, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    // Hero: the picture lags behind and the words lift away.
    gsap.to('[data-hero-media]', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true } });

    // About: the film set opens from a framed picture to the full width of the screen.
    q('[data-open-frame]').forEach((el) => {
      gsap.fromTo(el, { clipPath: `inset(0% ${wide ? 9 : 5}% 0% ${wide ? 9 : 5}% round 28px)` },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 20%', scrub: true } });
      gsap.fromTo(q('img', el), { scale: 1.14 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: true } });
    });

    // Services: frames rise in sequence.
    const frames = q('[data-frame]');
    if (wide && frames[0] && below(frames[0])) {
      gsap.from(frames, { y: 90, autoAlpha: 0, duration: 1.1, ease: 'power3.out', stagger: 0.09, clearProps: 'transform,opacity,visibility', scrollTrigger: { trigger: '[data-frames]', start: 'top 86%', once: true } });
    }

    // Packages: the little film strips count themselves in.
    q('[data-pack]').filter(below).forEach((el) => {
      gsap.from(q('.strip i', el), { scaleY: 0, transformOrigin: 'bottom', duration: 0.6, ease: 'power3.out', stagger: 0.07, clearProps: 'transform', scrollTrigger: { trigger: q('.strip', el)[0]!, start: 'top 92%', once: true } });
      const days = q('.days i', el);
      if (days.length) gsap.from(days, { scaleX: 0, transformOrigin: 'left', duration: 0.35, stagger: 0.07, ease: 'power2.out', scrollTrigger: { trigger: days[0]!, start: 'top 92%', once: true } });
    });

    // Why: each statement lights up as it reaches the reader.
    q('[data-value] h3').forEach((el) => {
      gsap.fromTo(el, { opacity: 0.62 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 88%', end: 'top 58%', scrub: true } });
    });

    // Portfolio: the words are projected onto the screen.
    if (document.querySelector('[data-screen]')) {
      gsap.from('[data-screen] > *', { autoAlpha: 0, duration: 1.4, ease: 'power1.inOut', stagger: 0.25, scrollTrigger: { trigger: '[data-screen]', start: 'top 72%', once: true } });
    }

    // Process: scrolling drags the playhead through the edit.
    const timeline = document.querySelector<HTMLElement>('[data-timeline]');
    if (timeline) {
      const clips = q('[data-clip]', timeline);
      const head = timeline.querySelector<HTMLElement>('[data-playhead]')!;
      const tl = gsap.timeline({ scrollTrigger: { trigger: timeline, start: wide ? 'top 78%' : 'top 70%', end: wide ? 'top 22%' : 'bottom 62%', scrub: 0.4 } });
      clips.forEach((c, i) => tl.fromTo(c, { '--fill': 0 }, { '--fill': 1, duration: 1, ease: 'none' }, i));
      if (wide) tl.fromTo(head, { x: 0 }, { x: () => timeline.clientWidth - 2, duration: clips.length, ease: 'none' }, 0);
    }
  });

  // Elite: a studio light follows the pointer.
  const elite = document.querySelector<HTMLElement>('[data-pack="elite"]');
  if (elite && matchMedia('(hover: hover)').matches) {
    elite.addEventListener('pointermove', (e) => {
      const r = elite.getBoundingClientRect();
      elite.style.setProperty('--mx', `${e.clientX - r.left}px`);
      elite.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  }

  const refresh = () => ScrollTrigger.refresh();
  window.addEventListener('languagechange:site', refresh);
  void document.fonts.ready.then(refresh);
}
