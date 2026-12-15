import { finePointer } from './motion';

/**
 * Email links that copy the address instead of opening a mail app.
 * A link marked `data-copy-email` (a `mailto:` href) copies its address on a click with a fine pointer
 * (most desktops have no mail app set up) and flashes "copied ✓" in its label; on touch the mailto opens
 * as usual (a phone always has one). The label is the element the attribute's value selects, else the
 * link's own `[data-copy-label]`, else the link. If the clipboard refuses, the mailto opens instead.
 * One delegated listener for the whole site, set up once by `boot`.
 */
const COPIED = 'copied ✓';
const FLASH = 1500;
const timers = new WeakMap<HTMLElement, number>();
let live: HTMLElement | null = null;

function announce(text: string) {
  if (!live) {
    live = document.createElement('div');
    live.className = 'sr-only';
    live.setAttribute('aria-live', 'polite');
    document.body.append(live);
  }
  live.textContent = '';
  requestAnimationFrame(() => live && (live.textContent = text));
}

function flash(link: HTMLElement, label: HTMLElement) {
  // the label may sit in another link than the one clicked: mark that one
  const box = label.closest<HTMLElement>('a') ?? link;
  const was = timers.get(label);
  if (was) clearTimeout(was);
  else label.dataset.copyWas = label.textContent ?? '';
  label.textContent = COPIED;
  box.classList.add('is-copied');
  timers.set(
    label,
    window.setTimeout(() => {
      timers.delete(label);
      box.classList.remove('is-copied');
      // something else (the Say hi key's own swap) may have rewritten it meanwhile: leave that alone
      if (label.textContent === COPIED) label.textContent = label.dataset.copyWas ?? '';
      delete label.dataset.copyWas;
    }, FLASH),
  );
}

export function initCopyEmail() {
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[data-copy-email][href^="mailto:"]');
    if (!link || !finePointer() || !navigator.clipboard) return;
    e.preventDefault();
    const address = decodeURIComponent(link.href.slice('mailto:'.length).split('?')[0]);
    const sel = link.dataset.copyEmail;
    const label = (sel && document.querySelector<HTMLElement>(sel)) || link.querySelector<HTMLElement>('[data-copy-label]') || link;
    navigator.clipboard.writeText(address).then(
      () => {
        flash(link, label);
        announce(`${address} copied`);
      },
      () => (location.href = link.href),
    );
  });
}
