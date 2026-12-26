import Lenis from 'lenis';
import { gsap, ScrollTrigger, ease, dur, reduced, onReducedChange, finePointer, RISE, rise, riseOnScroll, splitWords, hoverLabel, stagger, roomyHover, saveData } from './motion';

/**
 * Case overlay (leoleo.studio): the panel rises over Work, keeps its own URL.
 * Story column (thegradient.com): Input / Approach / Outcomes open
 * as their media scrolls into view, and can also be toggled by click.
 */
const layer = () => document.querySelector<HTMLElement>('.case-layer')!;
/** The dialog's own scroller: while two cases change places, the leaving one's ghost stands before it in the layer. */
const sheetOf = (L: HTMLElement) => L.querySelector<HTMLElement>('.case-scroller:not(.is-ghost)')!;

let lenis: Lenis | null = null;
let triggers: ScrollTrigger[] = [];
let cleanup: (() => void)[] = [];
let isOpen = false;
let opener: HTMLElement | null = null; // where keyboard focus returns on close
let entrance: gsap.core.Timeline | null = null; // the sheet rising; killed if the case is left before it lands
let ghost: HTMLElement | null = null; // the case being left, in a sheet of its own while the next one comes in
// everything behind the dialog: made inert while it is open (focus trap + hidden from screen readers)
const BACKGROUND = ['#pages', '.shell', '.logo'];
const setBackgroundInert = (on: boolean) =>
  BACKGROUND.forEach((s) => document.querySelector<HTMLElement>(s)?.toggleAttribute('inert', on));
// the story column sits beside the media from 901px (global.css). Stacked above it, it doesn't follow the scroll: its
// panels would open and close out of sight and shift the media under the reader
const sideBySide = window.matchMedia('(min-width: 901px)');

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
    btn.addEventListener('click', () => setAcc(it, !it.classList.contains('is-open')));
  });

  // one deterministic rule instead of enter/leave events per group: the open item is the last group whose top has
  // crossed the reading line. Top of the case = Input; the very bottom = the last group (it may be too short to ever reach the line).
  const groups = Array.from(article.querySelectorAll<HTMLElement>('.media-group')).filter((g) => g.dataset.section);
  let current = groups[0]?.dataset.section ?? 'input';
  // the shown groups and their tops in the scroller's content, measured on refresh (open, resize, a late image), so a
  // scroll frame only compares numbers. The accordion sits in the other column and never moves them
  let shown: HTMLElement[] = [];
  let tops: number[] = [];
  const measureGroups = () => {
    shown = groups.filter((g) => g.offsetHeight > 0);
    const base = scroller.getBoundingClientRect().top - scroller.scrollTop;
    tops = shown.map((g) => g.getBoundingClientRect().top - base);
  };
  const sync = () => {
    if (!shown.length || !sideBySide.matches) return;
    const st = scroller.scrollTop;
    const line = st + scroller.clientHeight * 0.62;
    let key = shown[0].dataset.section!;
    if (st >= 8) {
      tops.forEach((t, i) => t <= line && (key = shown[i].dataset.section!));
      if (st + scroller.clientHeight >= scroller.scrollHeight - 4) key = shown[shown.length - 1].dataset.section!;
    }
    if (key === current) return;
    current = key;
    openOnly(key);
  };
  const onRefresh = () => {
    measureGroups();
    sync();
  };
  triggers.push(ScrollTrigger.create({ scroller, start: 0, end: 'max', onUpdate: sync, onRefresh }));
  measureGroups();

  // lazy images change the group heights as they load: re-measure so the open item always matches the zone on screen
  let measure = 0;
  const remeasure = () => {
    clearTimeout(measure);
    measure = window.setTimeout(() => {
      ScrollTrigger.refresh();
      sync();
    }, 60);
  };
  // (media carries width/height from the build, so only what lacks them can still change a height)
  article.querySelectorAll<HTMLImageElement>('img:not([width])').forEach((img) => !img.complete && img.addEventListener('load', remeasure, { once: true }));
  article.querySelectorAll<HTMLVideoElement>('video:not([width])').forEach((v) => v.readyState < 1 && v.addEventListener('loadedmetadata', remeasure, { once: true }));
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

/**
 * Case videos: the page asks for none of them (`preload="none"`), one loads once it is within a screen of being seen and
 * plays only while it is. Under reduced motion nothing plays by itself: controls instead.
 */
function wireVideos(slot: HTMLElement, scroller: HTMLElement) {
  const videos = Array.from(slot.querySelectorAll<HTMLVideoElement>('video'));
  if (!videos.length) return;
  if (reduced) {
    videos.forEach((v) => {
      v.preload = 'metadata';
      v.controls = true;
    });
    return;
  }
  // once, and always before play(): load() stops a video that already plays
  const fetchIt = (v: HTMLVideoElement) => {
    if (v.preload !== 'none') return;
    v.preload = 'auto';
    v.load();
  };
  const near = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      near.unobserve(e.target);
      fetchIt(e.target as HTMLVideoElement);
    }),
    { root: scroller, rootMargin: '100% 0px' },
  );
  const seen = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      const v = e.target as HTMLVideoElement;
      if (!e.isIntersecting) return v.pause();
      fetchIt(v);
      v.play().catch(() => {});
    }),
    { root: scroller, threshold: 0.1 },
  );
  videos.forEach((v) => {
    v.muted = true; // the attribute alone does not count for a video that came in through innerHTML everywhere
    near.observe(v);
    seen.observe(v);
  });
  cleanup.push(() => near.disconnect(), () => seen.disconnect());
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
      fig.dataset.label = imgs[n].dataset.chip ?? fig.dataset.label; // a slide's own chip, else the set's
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
  const acc = article.querySelector<HTMLElement>('.acc');
  const t = acc && riseOnScroll(Array.from(acc.querySelectorAll<HTMLElement>('.acc-btn .mono, .acc-item.is-open .acc-panel p')), acc, scroller);
  if (t) triggers.push(t);
  const nav = article.querySelector<HTMLElement>('[data-case-nav]');
  const n = nav && riseOnScroll(Array.from(nav.querySelectorAll<HTMLElement>(roomyHover.matches ? '.case-nav-label' : '.case-nav-label, .case-nav-title')), nav, scroller);
  if (n) triggers.push(n);
}

/**
 * Previous / Next case: on hover the label's words give way to the case's title, and its cover (playing, if it has a
 * video) rides the pointer with the Services box's motion (follow, tilt, scale in and out).
 */
function wireNav(article: HTMLElement) {
  const nav = article.querySelector<HTMLElement>('[data-case-nav]');
  const peek = layer().querySelector<HTMLElement>('[data-case-peek]');
  if (!nav || !peek || !roomyHover.matches) return; // touch or a narrow window: an arrow and the title always show (global.css)
  nav.classList.add('is-mouse');
  const slots = Array.from(peek.querySelectorAll<HTMLElement>('.case-peek-slot'));
  const clips = slots.map((s) => s.querySelector('video')!);
  const ac = new AbortController();
  const on = { signal: ac.signal };

  const zones = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a')).map((a) => {
    const text = a.querySelector<HTMLElement>('.case-nav-text')!;
    const label = text.querySelector<HTMLElement>('.case-nav-label')!;
    const title = text.querySelector<HTMLElement>('.case-nav-title')!;
    const split = Array.from(label.querySelectorAll<HTMLElement>('.wi')); // wireText has split it for the rise
    const zone = { a, text, label, title, labelWords: split.length ? split : splitWords(label), titleWords: splitWords(title) };
    gsap.set(zone.titleWords, { yPercent: 110 });
    text.style.setProperty('--w', `${label.offsetWidth}px`);
    if (a.dataset.cover) new Image().src = a.dataset.cover; // warm, so the first hover has it
    return zone;
  });
  const swap = (z: (typeof zones)[number], named: boolean) => {
    z.text.style.setProperty('--w', `${(named ? z.title : z.label).offsetWidth}px`);
    const move = { duration: dur.base, ease: ease.out, stagger: stagger.word, overwrite: true };
    gsap.to(z.labelWords, { yPercent: named ? -110 : 0, ...move });
    gsap.to(z.titleWords, { yPercent: named ? 0 : 110, ...move });
  };

  let tag: ReturnType<typeof hoverLabel> | null = null; // made on the first hover: the last case's cover may still be fading out
  const make = () => {
    zones.forEach(({ a }, i) => {
      slots[i].querySelector('img')!.src = a.dataset.cover ?? '';
      clips[i].classList.remove('is-live');
      if (a.dataset.video) clips[i].src = a.dataset.video;
      else clips[i].removeAttribute('src');
    });
    // it hangs over the zone's top edge and answers the pointer's height only a little, so it never covers the arrow
    return hoverLabel(peek, (py, h) => {
      const r = nav.getBoundingClientRect();
      return r.top + 28 - h - gsap.utils.clamp(0, r.height, r.bottom - py) * 0.25;
    });
  };
  const show = (i: number, x: number, y: number) => {
    const z = zones[i];
    swap(z, true);
    if (!z.a.dataset.cover) return;
    tag ??= make();
    const fresh = tag.gone;
    peek.classList.toggle('is-snap', fresh);
    peek.classList.toggle('is-next', i === 1);
    tag.follow(x, y, fresh);
    tag.show();
    if (z.a.dataset.video && !reduced && !saveData) clips[i].play().catch(() => {}); // refused: the still stays
  };
  const hide = (i: number) => {
    swap(zones[i], false);
    clips[i].pause();
    tag?.hide();
  };
  clips.forEach((v) => v.addEventListener('playing', () => v.classList.add('is-live'), on));
  zones.forEach(({ a }, i) => {
    a.addEventListener('pointerenter', (e) => show(i, e.clientX, e.clientY), on);
    a.addEventListener('pointermove', (e) => tag?.on && tag.follow(e.clientX, e.clientY), on);
    a.addEventListener('pointerleave', () => hide(i), on);
    // keyboard: the same preview, parked above the zone's middle
    a.addEventListener('focus', () => {
      if (!a.matches(':focus-visible')) return;
      const r = a.getBoundingClientRect();
      show(i, r.left + r.width / 2, r.top + r.height / 2);
    }, on);
    a.addEventListener('blur', () => hide(i), on);
  });
  const stop = () => {
    ac.abort();
    clips.forEach((v) => v.pause());
    gsap.killTweensOf(zones.flatMap((z) => [...z.labelWords, ...z.titleWords]));
    if (!tag) return;
    tag.kill();
    tag.hide();
    tag = null;
  };
  // the window got narrow (or lost its mouse) with the case open: over to the tiles, the title in place. They stay
  // until the next case, so nothing has to be split and hidden again halfway
  roomyHover.addEventListener('change', () => {
    stop();
    nav.classList.remove('is-mouse');
    gsap.set(zones.flatMap((z) => [...z.labelWords, ...z.titleWords]), { yPercent: 0 });
  }, on);
  cleanup.push(stop);
}

/** Which side the case `slug` is on from the open one: 1 = its next, -1 = its previous, 0 = not a neighbour (a longer jump in the browser's history). */
function sideOf(slot: HTMLElement, slug: string) {
  const at = Array.from(slot.querySelectorAll<HTMLAnchorElement>('[data-case-nav] a')).findIndex((a) => a.pathname.split('/')[2] === slug);
  return at < 0 ? 0 : at ? 1 : -1;
}

/** Case to case: the open case moves into a sheet of its own, scrolled and standing where it was. */
function leaveBehind(scroller: HTMLElement, slot: HTMLElement) {
  ghost?.remove();
  ghost = document.createElement('div');
  ghost.className = 'case-scroller is-ghost';
  ghost.inert = true;
  const st = scroller.scrollTop;
  const sheet = document.createElement('div');
  sheet.className = 'case-sheet';
  sheet.append(...Array.from(slot.childNodes));
  ghost.append(scroller.querySelector('.case-close')!.cloneNode(true), sheet);
  scroller.before(ghost);
  ghost.scrollTop = st;
  gsap.set(ghost, { x: gsap.getProperty(scroller, 'x') }); // left halfway through its own slide, it goes on from there
}

export function openCase(opts: { slug: string; html?: string; onClose: () => void }) {
  const L = layer();
  const scroller = sheetOf(L);
  const slot = L.querySelector<HTMLElement>('.case-slot')!;
  const backdrop = L.querySelector<HTMLElement>('.case-backdrop')!;
  const over = isOpen; // from another case: its sheet leaves as this one comes
  const side = over ? sideOf(slot, opts.slug) : 0;
  const from = opener;
  if (over) {
    leaveBehind(scroller, slot);
    void closeCase(false); // tears down in the same tick
  }
  if (opts.html != null) slot.innerHTML = opts.html;
  const article = slot.querySelector<HTMLElement>('.case');
  if (!article) return;

  isOpen = true;
  const active = document.activeElement as HTMLElement | null;
  opener = active && active !== document.body && active.matches(':focus-visible') ? active : null;
  // focus goes back to Work on this case's card, which is the one in front there (app.ts)
  if (over) opener = from && document.querySelector<HTMLElement>(`.card[data-case="${opts.slug}"]:not([data-repeat])`);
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
    if (!finePointer()) return;
    if (Math.abs(l.velocity) < 2) return release();
    article.classList.add('is-scrolling');
    clearTimeout(still);
    still = window.setTimeout(release, 100);
  };
  lenis.on('scroll', onMove);
  const unwatch = onReducedChange((r) => lenis && (lenis.options.smoothWheel = !r));
  cleanup.push(() => gsap.ticker.remove(raf), unwatch);

  // the scroller, the close button and the backdrop live outside the case, so their listeners must go with it
  const ac = new AbortController();
  scroller.addEventListener('pointermove', release, { passive: true, signal: ac.signal });
  L.querySelectorAll<HTMLElement>('[data-case-close]').forEach((el) => el.addEventListener('click', () => opts.onClose(), { signal: ac.signal }));
  scroller.addEventListener('click', (e) => e.target === scroller && opts.onClose(), { signal: ac.signal }); // the strip under the sheet's end
  window.addEventListener('keydown', (e) => e.key === 'Escape' && opts.onClose(), { signal: ac.signal });
  cleanup.push(() => ac.abort(), release);

  const tl = gsap
    .timeline({ onComplete: () => ScrollTrigger.refresh() })
    .fromTo(backdrop, { opacity: over ? 1 : 0 }, { opacity: 1, duration: dur.base, ease: ease.ui }, 0);
  entrance = tl;
  const dropGhost = () => {
    ghost?.remove();
    ghost = null;
  };
  if (side && ghost) {
    // Previous / Next: the two sheets turn like pages, side by side, the sheet's own margin between them. Left halfway
    // through a turn, the case goes on from where it stands, so Back in the middle of Next just turns round
    const step = side * (scroller.offsetWidth + scroller.offsetLeft);
    const turn = { duration: dur.page, ease: ease.inOut };
    tl.fromTo(scroller, { x: Number(gsap.getProperty(ghost, 'x')) + step, y: 0 }, { x: 0, ...turn }, 0).to(ghost, { x: -step, ...turn, onComplete: dropGhost }, 0);
  } else {
    tl.fromTo(scroller, { x: 0, y: '105%' }, { y: 0, duration: dur.overlayIn, ease: ease.out }, 0);
    // the case being left sinks back into the backdrop
    if (ghost) tl.to(ghost, { yPercent: -8, opacity: 0.5, duration: dur.overlayIn, ease: ease.out, onComplete: dropGhost }, 0);
  }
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
  wire(article, scroller);
  wireVideos(slot, scroller);
  wireNotes(article);
  wireSlides(article, scroller);
  wireCompare(article, scroller);
  wireNav(article);
  document.title = `${article.dataset.title} — Dim`;
  setTimeout(() => scroller.querySelector<HTMLElement>('.case-close')?.focus({ preventScroll: true, focusVisible: false } as FocusOptions), 50);
}

export function closeCase(animate = true): Promise<void> {
  if (!isOpen) return Promise.resolve();
  isOpen = false;
  entrance?.kill();
  entrance = null;
  if (animate) {
    ghost?.remove();
    ghost = null;
  }
  const L = layer();
  const scroller = sheetOf(L);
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
