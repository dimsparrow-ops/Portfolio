import Lenis from 'lenis';
import { gsap, ScrollTrigger, ease, dur, reduced, onReducedChange, RISE, rise, splitWords } from './motion';

/**
 * Case overlay (leoleo.studio): the panel rises over Work, keeps its own URL.
 * Story column (thegradient.com): Input / Approach / Outcomes open
 * as their media scrolls into view, and can also be toggled by click.
 */
const layer = () => document.querySelector<HTMLElement>('.case-layer')!;

let lenis: Lenis | null = null;
let triggers: ScrollTrigger[] = [];
let cleanup: (() => void)[] = [];
let isOpen = false;
let opener: HTMLElement | null = null; // where keyboard focus returns on close
// everything behind the dialog: made inert while it is open (focus trap + hidden from screen readers)
const BACKGROUND = ['#pages', '.shell', '.logo'];
const setBackgroundInert = (on: boolean) =>
  BACKGROUND.forEach((s) => document.querySelector<HTMLElement>(s)?.toggleAttribute('inert', on));
// the story column sits beside the media from 901px (global.css). Stacked above it, it doesn't follow the scroll: its
// panels would open and close out of sight and shift the media under the reader
const sideBySide = typeof window !== 'undefined' ? window.matchMedia('(min-width: 901px)') : null;
const finePointer = typeof window !== 'undefined' ? window.matchMedia('(hover: hover) and (pointer: fine)') : ({ matches: false } as MediaQueryList);

export const caseIsOpen = () => isOpen;

function setAcc(item: HTMLElement, open: boolean, instant = false) {
  const panel = item.querySelector<HTMLElement>('.acc-panel')!;
  const btn = item.querySelector<HTMLElement>('.acc-btn')!;
  if (item.classList.contains('is-open') === open && !instant) return;
  item.classList.toggle('is-open', open);
  btn.setAttribute('aria-expanded', String(open));
  panel.inert = !open; // collapsed text is not read out
  gsap.killTweensOf(panel);
  if (instant) {
    gsap.set(panel, { height: open ? 'auto' : 0 });
    return;
  }
  gsap.to(panel, { height: open ? 'auto' : 0, duration: dur.base, ease: ease.ui });
  const ps = panel.querySelectorAll('p, .metric'); // the Outcomes panel also carries the metric rows
  if (open && ps.length) gsap.fromTo(ps, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: dur.base, ease: ease.out, delay: 0.08, stagger: 0.04 });
}

function wire(article: HTMLElement, scroller: HTMLElement) {
  const items = Array.from(article.querySelectorAll<HTMLElement>('.acc-item'));
  items.forEach((it) => (it.querySelector<HTMLElement>('.acc-panel')!.inert = !it.classList.contains('is-open')));
  const openOnly = (key: string) => items.forEach((it) => setAcc(it, it.dataset.acc === key));

  items.forEach((it) => {
    const btn = it.querySelector<HTMLElement>('.acc-btn')!;
    const on = () => setAcc(it, !it.classList.contains('is-open'));
    btn.addEventListener('click', on);
    cleanup.push(() => btn.removeEventListener('click', on));
  });

  // one deterministic rule instead of enter/leave events per group: the open item is the last group whose top has
  // crossed the reading line. Top of the case = Input; the very bottom = the last group (it may be too short to ever reach the line).
  const groups = Array.from(article.querySelectorAll<HTMLElement>('.media-group')).filter((g) => g.dataset.section);
  let current = groups[0]?.dataset.section ?? 'input';
  const sync = () => {
    if (!groups.length || !sideBySide?.matches) return;
    const visible = groups.filter((g) => g.offsetHeight > 0);
    if (!visible.length) return;
    const top = scroller.getBoundingClientRect().top;
    const line = top + scroller.clientHeight * 0.62;
    let key = visible[0].dataset.section!;
    if (scroller.scrollTop >= 8) {
      for (const g of visible) if (g.getBoundingClientRect().top <= line) key = g.dataset.section!;
      if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) key = visible[visible.length - 1].dataset.section!;
    }
    if (key === current) return;
    current = key;
    openOnly(key);
  };
  triggers.push(ScrollTrigger.create({ scroller, start: 0, end: 'max', onUpdate: sync, onRefresh: sync }));

  // lazy images change the group heights as they load: re-measure so the open item always matches the zone on screen
  let measure = 0;
  const remeasure = () => {
    clearTimeout(measure);
    measure = window.setTimeout(() => {
      ScrollTrigger.refresh();
      sync();
    }, 60);
  };
  // (images carry width/height from the build, so only ones without them, and videos, can still change a height)
  article.querySelectorAll<HTMLImageElement>('img:not([width])').forEach((img) => !img.complete && img.addEventListener('load', remeasure, { once: true }));
  article.querySelectorAll<HTMLVideoElement>('video').forEach((v) => v.readyState < 1 && v.addEventListener('loadedmetadata', remeasure, { once: true }));
  cleanup.push(() => clearTimeout(measure));

  // media fade-up as it enters
  article.querySelectorAll<HTMLElement>('.media-group > *').forEach((m) => {
    gsap.set(m, { y: 40, opacity: 0 });
    triggers.push(
      ScrollTrigger.create({
        trigger: m,
        scroller,
        start: 'top 92%',
        once: true,
        onEnter: () => gsap.to(m, { y: 0, opacity: 1, duration: RISE.dur, ease: RISE.ease }),
      }),
    );
  });
}

/** Case videos: no autoplay under reduced motion (controls instead); otherwise only the visible ones play. */
function wireVideos(slot: HTMLElement, scroller: HTMLElement) {
  const videos = Array.from(slot.querySelectorAll<HTMLVideoElement>('video'));
  if (!videos.length) return;
  if (reduced) {
    videos.forEach((v) => {
      v.removeAttribute('autoplay');
      v.pause();
      v.controls = true;
    });
    return;
  }
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => (e.isIntersecting ? (e.target as HTMLVideoElement).play().catch(() => {}) : (e.target as HTMLVideoElement).pause())),
    { root: scroller, threshold: 0.1 },
  );
  videos.forEach((v) => io.observe(v));
  cleanup.push(() => io.disconnect());
}

/** Screen notes: the image's bottom edge lifts by exactly the note's height on hover, so each figure gets it as --note-h. */
function wireNotes(article: HTMLElement) {
  const notes = Array.from(article.querySelectorAll<HTMLElement>('.case-fig.has-note .fig-note'));
  if (!notes.length) return;
  const ro = new ResizeObserver((entries) =>
    entries.forEach((e) => {
      const note = e.target as HTMLElement;
      note.parentElement!.style.setProperty('--note-h', `${Math.ceil(note.offsetHeight)}px`);
    }),
  );
  notes.forEach((n) => ro.observe(n));
  cleanup.push(() => ro.disconnect());
}

/** Slideshows: the active segment's 8s fill (CSS) ends → next slide. Off screen the fill pauses; under reduced motion it never advances on its own. */
function wireSlides(article: HTMLElement, scroller: HTMLElement) {
  const shows = Array.from(article.querySelectorAll<HTMLElement>('.case-slides'));
  if (!shows.length) return;
  const io = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('is-paused', !e.isIntersecting)), { root: scroller, threshold: 0.25 });
  shows.forEach((fig) => {
    const imgs = Array.from(fig.querySelectorAll<HTMLImageElement>('.slides-stack img'));
    const segs = Array.from(fig.querySelectorAll<HTMLButtonElement>('.slides-seg'));
    const notes = Array.from(fig.querySelectorAll<HTMLElement>('.fig-note.is-stack p'));
    if (segs.length < 2) return;
    fig.classList.add('is-paused');
    io.observe(fig);
    // press and hold on the image freezes the show; letting go (or the pointer leaving) lets it run on
    const hold = (on: boolean) => fig.classList.toggle('is-held', on);
    const stack = fig.querySelector<HTMLElement>('.slides-stack')!;
    stack.addEventListener('pointerdown', (e) => e.button === 0 && hold(true));
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => stack.addEventListener(t, () => hold(false)));
    stack.addEventListener('contextmenu', (e) => e.preventDefault());
    const show = (n: number) => {
      [...imgs, ...notes].forEach((el, k) => {
        const i = k < imgs.length ? k : k - imgs.length;
        el.classList.toggle('is-on', i === n);
        if (i === n) el.removeAttribute('aria-hidden');
        else el.setAttribute('aria-hidden', 'true');
      });
      segs.forEach((s, i) => {
        s.classList.toggle('is-on', i === n);
        if (i === n) s.setAttribute('aria-current', 'true');
        else s.removeAttribute('aria-current');
      });
    };
    segs.forEach((s, i) => {
      s.addEventListener('click', () => show(i));
      s.addEventListener('animationend', () => !reduced && show((i + 1) % segs.length));
    });
  });
  cleanup.push(() => io.disconnect());
}

/**
 * Compare: drag the line (or click anywhere on the pair) to show more of one image or the other; the handle is a
 * slider for keys and screen readers. --pos is where the line sits, from the left. The first time the pair is well in
 * view the line nudges right and left once so it reads as draggable (never under reduced motion, or after a touch).
 */
function wireCompare(article: HTMLElement, scroller: HTMLElement) {
  const figs = Array.from(article.querySelectorAll<HTMLElement>('.case-compare'));
  if (!figs.length) return;
  const nudges = new Map<Element, () => void>();
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      nudges.get(e.target)?.();
    }),
    { root: scroller, threshold: 0.6 },
  );
  const tweens: ReturnType<typeof gsap.timeline>[] = [];
  figs.forEach((fig) => {
    const box = fig.querySelector<HTMLElement>('.compare')!;
    const handle = box.querySelector<HTMLElement>('.compare-handle')!;
    const [chipA, chipB] = Array.from(box.querySelectorAll<HTMLElement>('.compare-chip'));
    const [nameA, nameB] = [chipA.textContent ?? '', chipB.textContent ?? ''];
    let pos = 50;
    let touched = false;
    const set = (p: number) => {
      pos = Math.min(100, Math.max(0, p));
      box.style.setProperty('--pos', `${pos}%`);
      chipA.classList.toggle('is-off', pos < 18);
      chipB.classList.toggle('is-off', pos > 82);
      handle.setAttribute('aria-valuenow', String(Math.round(pos)));
      handle.setAttribute('aria-valuetext', pos >= 98 ? `${nameA} only` : pos <= 2 ? `${nameB} only` : `${Math.round(pos)}% ${nameA}, ${100 - Math.round(pos)}% ${nameB}`);
    };
    const at = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      return ((e.clientX - r.left) / r.width) * 100;
    };
    const stopNudge = () => {
      touched = true;
      tl?.kill();
      box.classList.remove('is-live');
    };
    let drag: number | null = null;
    box.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      stopNudge();
      drag = e.pointerId;
      box.setPointerCapture(e.pointerId);
      set(at(e)); // a click glides there (no .is-live yet); moving the pointer follows it frame by frame
    });
    box.addEventListener('pointermove', (e) => {
      if (drag !== e.pointerId) return;
      box.classList.add('is-live');
      set(at(e));
    });
    const end = (e: PointerEvent) => {
      if (drag !== e.pointerId) return;
      drag = null;
      box.classList.remove('is-live');
    };
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
    box.addEventListener('dragstart', (e) => e.preventDefault());
    handle.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 25 : 5;
      const to = { ArrowLeft: pos - step, ArrowDown: pos - step, ArrowRight: pos + step, ArrowUp: pos + step, PageDown: pos - 25, PageUp: pos + 25, Home: 0, End: 100 }[e.key];
      if (to == null) return;
      e.preventDefault();
      stopNudge();
      set(to);
    });
    let tl: ReturnType<typeof gsap.timeline> | null = null;
    nudges.set(fig, () => {
      if (reduced || touched) return;
      const o = { p: pos };
      tl = gsap.timeline({ delay: 0.3, onStart: () => box.classList.add('is-live'), onComplete: () => box.classList.remove('is-live') })
        .to(o, { p: 62, duration: 0.6, ease: 'sine.inOut', onUpdate: () => set(o.p) })
        .to(o, { p: 40, duration: 0.9, ease: 'sine.inOut', onUpdate: () => set(o.p) })
        .to(o, { p: 50, duration: 0.6, ease: 'sine.inOut', onUpdate: () => set(o.p) });
      tweens.push(tl);
    });
    set(pos);
    io.observe(fig);
  });
  cleanup.push(() => {
    io.disconnect();
    tweens.forEach((t) => t.kill());
  });
}

/** Same masked word rise as About: head words ride the sheet in, the story column rises as it scrolls into view. */
function wireText(article: HTMLElement, scroller: HTMLElement) {
  const onScroll = (els: HTMLElement[], at: Element) => {
    const words = els.flatMap(splitWords);
    if (!words.length) return;
    gsap.set(words, { yPercent: 110 });
    triggers.push(ScrollTrigger.create({ trigger: at, scroller, start: 'top 92%', once: true, onEnter: () => gsap.to(words, rise(words)) }));
  };
  const acc = article.querySelector<HTMLElement>('.acc');
  if (acc) onScroll(Array.from(acc.querySelectorAll<HTMLElement>('.acc-btn .mono, .acc-item.is-open .acc-panel p')), acc);
}

export function openCase(opts: { html?: string; animate?: boolean; onClose: () => void }) {
  const L = layer();
  const scroller = L.querySelector<HTMLElement>('.case-scroller')!;
  const slot = L.querySelector<HTMLElement>('.case-slot')!;
  const backdrop = L.querySelector<HTMLElement>('.case-backdrop')!;
  if (opts.html != null) slot.innerHTML = opts.html;
  const article = slot.querySelector<HTMLElement>('.case');
  if (!article) return;

  isOpen = true;
  const active = document.activeElement as HTMLElement | null;
  opener = active && active !== document.body && active.matches(':focus-visible') ? active : null;
  setBackgroundInert(true);
  L.classList.add('is-open');
  L.setAttribute('aria-hidden', 'false');
  scroller.scrollTop = 0;

  lenis = new Lenis({ wrapper: scroller, content: slot, lerp: 0.1, smoothWheel: !reduced });
  const raf = (t: number) => lenis?.raf(t * 1000);
  gsap.ticker.add(raf);
  lenis.on('scroll', ScrollTrigger.update);
  // while the sheet moves, the media takes no hover: images sliding under a still pointer would each lift their edge
  // and fade their note in and out (a clip-path transition on a big image, every one it passes)
  // Only while it visibly moves: Lenis's easing tail keeps firing sub-pixel scrolls for about a second, and blocking
  // through it made the note lag. Moving the pointer means the reader is aiming at something, so it gives hover back.
  let still = 0;
  const release = () => {
    clearTimeout(still);
    article.classList.remove('is-scrolling');
  };
  const onMove = (l: Lenis) => {
    if (!finePointer.matches) return;
    if (Math.abs(l.velocity) < 2) return release();
    article.classList.add('is-scrolling');
    clearTimeout(still);
    still = window.setTimeout(release, 100);
  };
  lenis.on('scroll', onMove);
  scroller.addEventListener('pointermove', release, { passive: true });
  cleanup.push(() => {
    release();
    scroller.removeEventListener('pointermove', release);
  });
  const unwatch = onReducedChange((r) => lenis && (lenis.options.smoothWheel = !r));
  cleanup.push(() => gsap.ticker.remove(raf), unwatch);

  const closeEls = L.querySelectorAll<HTMLElement>('[data-case-close]');
  const onClose = () => opts.onClose();
  closeEls.forEach((el) => el.addEventListener('click', onClose));
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && opts.onClose();
  window.addEventListener('keydown', onKey);
  cleanup.push(() => {
    closeEls.forEach((el) => el.removeEventListener('click', onClose));
    window.removeEventListener('keydown', onKey);
  });

  const tl = gsap.timeline({ onComplete: () => ScrollTrigger.refresh() });
  if (opts.animate === false) {
    gsap.set(backdrop, { opacity: 1 });
    gsap.set(scroller, { y: 0 });
  } else {
    tl.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: dur.base, ease: ease.ui }, 0)
      .fromTo(scroller, { y: '105%' }, { y: 0, duration: dur.overlayIn, ease: ease.out }, 0);
    if (!reduced) {
      const meta = article.querySelector<HTMLElement>('.case-meta');
      const titleWords = splitWords(article.querySelector<HTMLElement>('.case-title')!);
      const headWords = Array.from(article.querySelectorAll<HTMLElement>('.case-meta, .case-link')).flatMap(splitWords);
      gsap.set([...titleWords, ...headWords], { yPercent: 110 });
      if (meta) gsap.set(meta, { opacity: 0 }); // its "·" separators are pseudo-elements, so the row fades in with the words
      tl.to(titleWords, rise(titleWords), 0.25)
        .to(headWords, rise(headWords), 0.35)
        .to(meta ?? [], { opacity: 1, duration: dur.base, ease: ease.ui }, 0.35);
      wireText(article, scroller);
    }
  }
  wire(article, scroller);
  wireVideos(slot, scroller);
  wireNotes(article);
  wireSlides(article, scroller);
  wireCompare(article, scroller);
  document.title = `${article.dataset.title} — Dim`;
  setTimeout(() => scroller.querySelector<HTMLElement>('.case-close')?.focus({ preventScroll: true, focusVisible: false } as FocusOptions), 50);
}

export function closeCase(animate = true): Promise<void> {
  if (!isOpen) return Promise.resolve();
  isOpen = false;
  const L = layer();
  const scroller = L.querySelector<HTMLElement>('.case-scroller')!;
  const backdrop = L.querySelector<HTMLElement>('.case-backdrop')!;
  const slot = L.querySelector<HTMLElement>('.case-slot')!;
  return new Promise((resolve) => {
    const done = () => {
      triggers.forEach((t) => t.kill());
      triggers = [];
      cleanup.forEach((f) => f());
      cleanup = [];
      lenis?.destroy();
      lenis = null;
      slot.innerHTML = '';
      setBackgroundInert(false);
      L.classList.remove('is-open');
      L.setAttribute('aria-hidden', 'true');
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      opener = null;
      resolve();
    };
    if (!animate) return done();
    gsap
      .timeline({ onComplete: done })
      .to(scroller, { y: '105%', duration: dur.overlayOut, ease: ease.inOut }, 0)
      .to(backdrop, { opacity: 0, duration: dur.overlayOut * 0.8, ease: ease.ui }, 0.1);
  });
}
