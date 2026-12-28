/** Counts to one absolute date from the config. Nothing is stored, so it can never restart itself. */
export function initCountdown(): void {
  const root = document.querySelector<HTMLElement>('[data-countdown]');
  if (!root) return;
  const end = Date.parse(root.dataset.countdown ?? '');
  const cell = (u: string) => root.querySelector<HTMLElement>(`[data-unit="${u}"]`)!;
  const cells = { days: cell('days'), hours: cell('hours'), minutes: cell('minutes'), seconds: cell('seconds') };
  let timer = 0;

  const tick = () => {
    const left = Math.floor((end - Date.now()) / 1000);
    if (!(left > 0)) {
      clearInterval(timer);
      root.remove();
      return;
    }
    const parts = { days: Math.floor(left / 86400), hours: Math.floor(left / 3600) % 24, minutes: Math.floor(left / 60) % 60, seconds: left % 60 };
    for (const k of Object.keys(parts) as (keyof typeof parts)[]) cells[k].textContent = String(parts[k]).padStart(2, '0');
    root.hidden = false;
  };
  timer = window.setInterval(tick, 1000);
  tick();
}
