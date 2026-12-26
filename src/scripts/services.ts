import { gsap, ease, dur, reduced, rise, splitWords, typer, hoverLabel, type Destroy } from './motion';

/**
 * Touch, and any phone-wide window: a tap on a service opens its box under the list and it stays there, until the same service is tapped again,
 * another one takes it over, or a tap lands outside. The lines become buttons (no mailto of their own): the box's pink
 * button is what opens mail. global.css keeps the room under the list free, so the list never moves.
 */
function initTap(list: HTMLElement, desc: HTMLElement, items: HTMLElement[], write: (text: string) => void): Destroy {
  const GAP = 12; // px between the list and the box
  const beside = window.matchMedia('(max-height: 500px) and (orientation: landscape)'); // a phone on its side: the box goes right of the list (global.css)
  const ac = new AbortController();
  const on = { signal: ac.signal };
  const links = items.map((it) => it.querySelector<HTMLElement>('a')!);
  const send = desc.querySelector<HTMLElement>('.svc-send')!;
  let open = -1;
  const was = links.map((a) => ({ href: a.getAttribute('href')!, label: a.getAttribute('aria-label')! }));
  const verb = desc.querySelector<HTMLElement>('[data-svc-verb]')!;
  verb.textContent = 'tap';
  desc.classList.add('is-tap'); // global.css: parked under the list, its button live
  gsap.set(desc, { scale: 0.6, autoAlpha: 0, transformOrigin: '50% 0%' });
  const place = () => {
    const r = list.getBoundingClientRect();
    desc.style.top = `${Math.round(beside.matches ? r.top : r.bottom + GAP)}px`;
  };
  const set = (i: number) => {
    if (i === open) return;
    open = i;
    const shown = i >= 0;
    list.classList.toggle('is-hovering', shown);
    items.forEach((it, n) => it.classList.toggle('is-hover', n === i));
    links.forEach((a, n) => a.setAttribute('aria-expanded', String(n === i)));
    desc.classList.toggle('is-on', shown);
    desc.setAttribute('aria-hidden', String(!shown));
    send.tabIndex = shown ? 0 : -1;
    if (shown) {
      place();
      write(items[i].dataset.text ?? '');
    }
    gsap.to(desc, shown
      ? { autoAlpha: 1, scale: 1, duration: dur.base, ease: ease.out, overwrite: 'auto' }
      : { autoAlpha: 0, scale: 0.6, duration: 0.3, ease: ease.ui, overwrite: 'auto' });
  };
  links.forEach((a, i) => {
    a.removeAttribute('href');
    a.setAttribute('role', 'button');
    a.setAttribute('aria-expanded', 'false');
    a.setAttribute('aria-label', `${a.textContent}. ${items[i].dataset.text ?? ''}`); // the typed copy is not announced
    a.tabIndex = 0;
    const toggle = () => set(open === i ? -1 : i);
    a.addEventListener('click', toggle, on);
    a.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      e.stopPropagation(); // Enter is also the site-wide Say hi key
      toggle();
    }, on);
  });
  document.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (!t.closest('.svc-item a') && !desc.contains(t)) set(-1);
  }, on);
  window.addEventListener('resize', () => open >= 0 && place(), on);
  return () => {
    set(-1);
    ac.abort();
    gsap.killTweensOf(desc);
    // back to plain mail links, for the hover version
    gsap.set(desc, { clearProps: 'all' });
    desc.classList.remove('is-tap');
    verb.textContent = 'click';
    links.forEach((a, i) => {
      a.href = was[i].href;
      a.setAttribute('aria-label', was[i].label);
      ['role', 'aria-expanded', 'tabindex'].forEach((n) => a.removeAttribute(n));
    });
  };
}

/** Services (leoleo.studio): big list, hovered line shifts, preview follows cursor. */
export function initServices(root: HTMLElement): Destroy {
  const list = root.querySelector<HTMLElement>('[data-svc-list]')!;
  const desc = root.querySelector<HTMLElement>('[data-svc-desc]')!;
  // typed live on hover; the box grows line by line with the text
  const { write, kill } = typer(desc.querySelector<HTMLElement>('[data-svc-typed]')!);
  const items = Array.from(list.querySelectorAll<HTMLElement>('.svc-item'));
  const spans = items.map((it) => it.querySelector<HTMLElement>('span')!);
  // same masked word rise as About: line by line, words inside each line
  const words = spans.map(splitWords);
  if (!reduced) {
    gsap.set(words.flat(), { yPercent: 110 });
    const tl = gsap.timeline({ delay: 0.1 });
    words.forEach((line, i) => tl.to(line, rise(line, 0.3), i * 0.09));
  }
  // hover needs a mouse and room beside it; otherwise taps. Picked again when the window crosses the line
  const hovers = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)');
  let stop: Destroy;
  const start = () => (stop = hovers.matches ? initHover(list, desc, items, spans, write) : initTap(list, desc, items, write));
  const swap = () => {
    stop();
    kill();
    start();
  };
  start();
  hovers.addEventListener('change', swap);
  return () => {
    hovers.removeEventListener('change', swap);
    stop();
    kill();
    gsap.killTweensOf([...spans, ...words.flat()]);
  };
}

/** Mouse: the hovered line shifts and the box rides the pointer. */
function initHover(list: HTMLElement, desc: HTMLElement, items: HTMLElement[], spans: HTMLElement[], write: (text: string) => void): Destroy {
  const ABOVE = 90; // px the box hangs above the pointer
  const tag = hoverLabel(desc, (y) => y - ABOVE);
  const ac = new AbortController();
  const on = { signal: ac.signal };
  items.forEach((it, i) => {
    const span = spans[i];
    const enter = () => {
      if (it.classList.contains('is-hover')) return;
      list.classList.add('is-hovering');
      it.classList.add('is-hover');
      write(it.dataset.text ?? '');
      // overwrite: a quick flick in and out would otherwise leave this longer show tween running past the hide
      gsap.to(span, { x: 28, duration: dur.base, ease: ease.out, overwrite: 'auto' });
      tag.show();
    };
    const leave = () => {
      it.classList.remove('is-hover');
      list.classList.remove('is-hovering');
      gsap.to(span, { x: 0, duration: dur.base, ease: ease.out, overwrite: 'auto' });
      tag.hide();
    };
    // keyboard: focusing a line shows the same preview, parked beside it with its top 24px above the line
    const link = it.querySelector<HTMLElement>('a')!;
    const onFocus = () => {
      if (!link.matches(':focus-visible')) return;
      const r = span.getBoundingClientRect();
      tag.follow(r.right, r.top - 24 + ABOVE);
      enter();
    };
    it.addEventListener('pointerenter', enter, on);
    it.addEventListener('pointerleave', leave, on);
    link.addEventListener('focus', onFocus, on);
    link.addEventListener('blur', leave, on);
  });
  window.addEventListener('pointermove', (e) => tag.follow(e.clientX, e.clientY), on);
  return () => {
    ac.abort();
    tag.kill();
    list.classList.remove('is-hovering');
    items.forEach((it) => it.classList.remove('is-hover'));
    desc.classList.remove('is-on');
    gsap.killTweensOf(spans);
    gsap.set(spans, { x: 0 });
    gsap.set(desc, { clearProps: 'all' });
  };
}
