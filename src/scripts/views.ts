import { gsap, dur, ease, stagger } from './motion';
import { track } from './track';
import { VIEWS, type View } from './stage-layout';

const GAP = 16; // px between the names when they are all out
const STEP = 32; // px, an arrow's box; its icon is centred in it, so the first box hangs 8px past the gutter
const HANG = 8;
const SHIFT = 20; // px a name slides when the arrows change it
const QUICK = 0.2; // s, the arrows' fade (--dur-micro)
const INTENT = 100; // ms on the name before it opens: a pointer on its way to an arrow only crosses it

/**
 * Work's view switcher (laurent.fyi): at rest the view's name between two arrows, which step through the views and stay
 * put as the name changes (the slot is as wide as the longest one). Pointing at the name, or tabbing to it, takes the
 * arrows away and lays all the names out in a row; leaving folds it. On touch a tap on the name does it.
 * Everything is placed from here by transform; global.css (.ctrl--view) only sets the look.
 * `pick` gets the view chosen; the returned function shows a view that was set elsewhere.
 */
export function initViews(root: HTMLElement, start: View, pick: (v: View) => void) {
  const names = VIEWS.map((v) => root.querySelector<HTMLButtonElement>(`[data-view="${v}"]`)!);
  const [prev, next] = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-step]'));
  let at = VIEWS.indexOf(start);
  let open = false;
  let intent = 0;

  // from: which side the new name comes in from (1 = right), 0 = no step, everything eases to its place
  const place = (from = 0, instant = false) => {
    const w = names.map((n) => n.offsetWidth);
    const slot = Math.max(...w);
    if (!slot) return; // phones: hidden (global.css)
    const inset = STEP - HANG;
    const move = { duration: instant ? 0 : dur.base, ease: ease.out, overwrite: true };
    let x = 0;
    names.forEach((n, i) => {
      const mid = inset + (slot - w[i]) / 2;
      const on = i === at;
      n.classList.toggle('is-active', on);
      n.setAttribute('aria-pressed', String(on));
      n.tabIndex = open || on ? 0 : -1;
      if (from && on) gsap.set(n, { x: mid + SHIFT * from });
      // folded, the other names wait under the one shown; a step sends the old one off the far side
      const to = open ? x : on ? mid : mid - SHIFT * from;
      gsap.to(n, { x: to, autoAlpha: open || on ? 1 : 0, ...move, delay: open && !on ? stagger.word * Math.abs(i - at) : 0 });
      x += w[i] + GAP;
    });
    [prev, next].forEach((b, i) => {
      b.tabIndex = open ? -1 : 0;
      gsap.to(b, { x: i ? inset + slot : -HANG, autoAlpha: open ? 0 : 1, ...move, duration: instant ? 0 : QUICK });
    });
    root.style.width = `${open ? x - GAP : inset + slot + STEP}px`; // the box that keeps it open
  };

  const setOpen = (o: boolean) => {
    clearTimeout(intent);
    if (o === open) return;
    open = o;
    place();
  };
  const choose = (i: number, from = 0) => {
    if (i === at) return;
    at = i;
    place(from);
    pick(VIEWS[i]);
  };

  names.forEach((n, i) => {
    n.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch' || open) return;
      clearTimeout(intent);
      intent = window.setTimeout(() => setOpen(true), INTENT);
    });
    n.addEventListener('focus', () => n.matches(':focus-visible') && setOpen(true));
    let touch = false;
    n.addEventListener('pointerdown', (e) => (touch = e.pointerType === 'touch'));
    n.addEventListener('click', () => {
      if (!open) return setOpen(true);
      choose(i);
      if (touch) setOpen(false);
    });
  });
  [prev, next].forEach((b, i) => {
    const d = i ? 1 : -1;
    b.addEventListener('click', () => {
      choose((at + d + VIEWS.length) % VIEWS.length, d);
      track('view', { view: VIEWS[at] });
    });
  });
  root.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    clearTimeout(intent);
    if (!names.some((n) => n.matches(':focus-visible'))) setOpen(false);
  });
  root.addEventListener('focusout', (e) => {
    if (!root.contains(e.relatedTarget as Node | null) && !root.matches(':hover')) setOpen(false);
  });
  document.addEventListener('pointerdown', (e) => {
    if (open && !root.contains(e.target as Node)) setOpen(false);
  });

  place(0, true);
  void document.fonts.ready.then(() => place(0, true)); // the names are measured
  return (v: View) => {
    at = VIEWS.indexOf(v);
    place(0, true);
  };
}
