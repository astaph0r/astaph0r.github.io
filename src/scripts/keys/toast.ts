/** One shared keycap toast: `[S] Portra 400`. A new toast replaces the current one. */
let timer: number | undefined;

export function toast(key: string, text: string) {
  const el = document.querySelector<HTMLElement>('[data-toast]');
  if (!el) return;
  el.querySelector('kbd')!.textContent = key;
  el.querySelector('[data-toast-text]')!.textContent = text;
  // Restart the enter animation for back-to-back toasts
  el.classList.remove('is-on');
  void el.offsetWidth;
  el.classList.add('is-on');
  clearTimeout(timer);
  timer = window.setTimeout(() => el.classList.remove('is-on'), 1400);
}
