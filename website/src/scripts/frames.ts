/** Services: on wide screens one frame is open. Hover, tap or keyboard focus opens another. */
export function initFrames(): void {
  const frames = [...document.querySelectorAll<HTMLElement>('[data-frame]')];
  const wide = matchMedia('(min-width: 1280px)');
  const button = (f: HTMLElement) => f.querySelector<HTMLButtonElement>('[data-frame-button]')!;

  const open = (target: HTMLElement) => frames.forEach((f) => {
    f.classList.toggle('is-open', f === target);
    button(f).setAttribute('aria-expanded', String(f === target));
  });
  // On small screens every description is already visible, so the buttons have nothing to do.
  const mode = () => frames.forEach((f) => {
    button(f).disabled = !wide.matches;
    if (wide.matches) button(f).setAttribute('aria-expanded', String(f.classList.contains('is-open')));
    else button(f).removeAttribute('aria-expanded');
  });
  wide.addEventListener('change', mode);
  mode();

  for (const f of frames) {
    f.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && wide.matches) open(f); });
    button(f).addEventListener('focus', () => open(f));
    button(f).addEventListener('click', () => open(f));
  }
}
