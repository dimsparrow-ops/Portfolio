import Lenis from 'lenis';
import { gsap, ScrollTrigger, ease, dur, reduced, onReducedChange } from './motion';
import { initWork, type WorkApi } from './work';
import { VIEWS, type View } from './stage-layout';
import { initViews } from './views';
import { openCase, closeCase, caseIsOpen } from './case';
import { initServices } from './services';
import { initAbout } from './about';
import { initLab } from './lab';
import { initCopyEmail } from './email';
import { initLogo, type LogoApi } from './logo';
import { initTracking, track } from './track';
import { pages, type PageId } from '../data/site';

/**
 * Router: keeps the shell (logo, Say hi, nav, controls) and swaps <main class="page">.
 * Pages slide sideways in nav order; Design Lab is the exception — the previous page
 * rises and stays above as a ceiling while the dark lab opens below.
 */
const ORDER: readonly PageId[] = pages.map((p) => p.id); // site.ts: nav order sets which way a page slides

let lenis: Lenis;
let current: { id: PageId; el: HTMLElement; destroy: () => void } | null = null;
let work: WorkApi | null = null;
// Work while you are elsewhere: its live page is kept, never torn down, because building the stage again (WebGL, every
// cover decoded and uploaded) froze the slide back for ~300ms. In the Lab it is the ceiling, and climbing back brings it
// down as it was; from About and Services it slides in with its intro played again. Off screen it does not render
let parked: { el: HTMLElement; work: WorkApi; destroy: () => void } | null = null;
let busy = false;
let openSlug: string | null = null; // the case last opened
let stageSlug: string | null = null; // the case opened from the Work stage as it stands; null when the visit started on a case

// phones have the spiral only, no switcher (global.css hides it); the stored view waits for a wider window
const phone = window.matchMedia('(max-width: 767px)');
// the Work view, kept for the session; anything else stored (an old 'grid') falls back to the spiral
const store = {
  get view(): View {
    if (phone.matches) return 'spiral';
    try {
      const v = sessionStorage.getItem('view') as View | null;
      return v && VIEWS.includes(v) ? v : 'spiral';
    } catch {
      return 'spiral';
    }
  },
  set view(v: View) { try { sessionStorage.setItem('view', v); } catch {} },
};

// ---------- fetching ----------
const cache = new Map<string, Promise<Document>>();
const norm = (u: string) => {
  const url = new URL(u, location.href);
  let p = url.pathname.replace(/index\.html$/, '');
  if (!p.endsWith('/')) p += '/';
  return p;
};
function load(path: string) {
  const key = norm(path);
  if (!cache.has(key)) {
    cache.set(
      key,
      fetch(key)
        .then((r) => {
          if (!r.ok) throw new Error(`${r.status} ${key}`); // go() falls back to a full load
          return r.text();
        })
        .then((t) => new DOMParser().parseFromString(t, 'text/html'))
        .catch((e) => {
          cache.delete(key);
          throw e;
        }),
    );
  }
  return cache.get(key)!;
}
const caseSlug = (path: string) => norm(path).match(/^\/work\/([^/]+)\/$/)?.[1] ?? null;
const pageOf = (path: string): PageId => {
  const p = norm(path);
  return pages.find((page) => page.href !== '/' && p.startsWith(page.href))?.id ?? 'work'; // a case's page is Work's
};

// ---------- page modules ----------
function mount(id: PageId, el: HTMLElement, entering: boolean) {
  let destroy = () => {};
  if (id === 'work') {
    const w = initWork(el, { view: store.view, onOpen: (slug) => go(`/work/${slug}/`) });
    work = w;
    destroy = () => {
      w.destroy();
      if (work === w) work = null;
    };
  } else if (id === 'services') destroy = initServices(el);
  else if (id === 'about') destroy = initAbout(el);
  else if (id === 'lab') {
    load(labReturn).catch(() => {}); // warm the page we climb back to so the ascent starts with no fetch delay
    destroy = initLab(el, entering, () => go(labReturn, true, 'ascend'));
  }
  current = { id, el, destroy };
}

// ---------- nav indicator ----------
function updateNav(id: PageId, animate: boolean) {
  const nav = document.querySelector<HTMLElement>('.nav')!;
  const ind = nav.querySelector<HTMLElement>('.nav-indicator')!;
  // the Lab is reached from Work's cases / design lab switch, so Work stays lit there
  const link = nav.querySelector<HTMLElement>(`[data-nav="${id === 'lab' ? 'work' : id}"]`)!;
  nav.querySelectorAll('[data-nav]').forEach((a) => a.removeAttribute('aria-current'));
  link.setAttribute('aria-current', 'page');
  const props = { x: link.offsetLeft, width: link.offsetWidth };
  if (animate) gsap.to(ind, { ...props, duration: 0.7, ease: ease.spring });
  else gsap.set(ind, props);
}

// ---------- transitions ----------
// both pages go fixed for the move: the old one keeps showing where it was scrolled to, the new one joins #pages above
// it (below, for the Lab's descent) and the window jumps to the top. Returns where the old page was scrolled to
function beginTransit(oldEl: HTMLElement, newEl: HTMLElement, newOnTop: boolean) {
  const y = window.scrollY;
  oldEl.classList.add('is-transit');
  oldEl.scrollTop = y;
  oldEl.style.zIndex = newOnTop ? '1' : '2';
  newEl.classList.add('is-transit');
  newEl.style.zIndex = newOnTop ? '2' : '1';
  document.getElementById('pages')!.appendChild(newEl);
  lenis.scrollTo(0, { immediate: true, force: true });
  return y;
}

function slide(oldEl: HTMLElement, newEl: HTMLElement, dir: 1 | -1) {
  beginTransit(oldEl, newEl, true);
  return gsap
    .timeline()
    .fromTo(newEl, { xPercent: 100 * dir }, { xPercent: 0, duration: dur.page, ease: ease.inOut }, 0)
    .to(oldEl, { xPercent: -30 * dir, duration: dur.page, ease: ease.inOut }, 0)
    .add(() => {
      oldEl.remove();
      oldEl.classList.remove('is-transit'); // Work comes back as this same element
      gsap.set(oldEl, { clearProps: 'transform,zIndex' });
      newEl.classList.remove('is-transit');
      gsap.set(newEl, { clearProps: 'transform,zIndex' });
    });
}

/** Reverse of descend: the page you came from drops back down over the lab. */
function ascend(labEl: HTMLElement, newEl: HTMLElement) {
  beginTransit(labEl, newEl, true);
  newEl.style.overflow = 'hidden';
  // pick up from the pulled-down ceiling so the incoming page starts exactly where it hangs (no jump)
  const ceiling = labEl.querySelector<HTMLElement>('[data-ceiling]');
  const pulled = ceiling ? Number(gsap.getProperty(ceiling, 'y')) || 0 : 0;
  if (ceiling) gsap.killTweensOf(ceiling);
  return gsap
    .timeline()
    .fromTo(newEl, { yPercent: -50, y: pulled }, { yPercent: 0, y: 0, duration: dur.page, ease: ease.inOut }, 0)
    .fromTo(newEl, { borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }, { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, duration: dur.page, ease: ease.inOut }, 0)
    .to(labEl, { yPercent: 30, duration: dur.page, ease: ease.inOut }, 0)
    .add(() => {
      labEl.remove();
      newEl.classList.remove('is-transit');
      gsap.set(newEl, { clearProps: 'transform,zIndex,overflow,borderBottomLeftRadius,borderBottomRightRadius' });
    });
}

function descend(oldEl: HTMLElement, labEl: HTMLElement) {
  const y = beginTransit(oldEl, labEl, false);
  oldEl.style.overflow = 'hidden';
  gsap.set(oldEl, { borderBottomLeftRadius: 32, borderBottomRightRadius: 32 });
  const body = labEl.querySelector<HTMLElement>('.lab-body')!;
  const inner = labEl.querySelector<HTMLElement>('[data-ceiling-inner]')!;
  return gsap
    .timeline()
    .to(oldEl, { yPercent: -50, duration: dur.page, ease: ease.inOut }, 0)
    .fromTo(body, { y: 120 }, { y: 0, duration: dur.page * 1.1, ease: ease.out }, 0.15)
    .add(() => {
      // the old page becomes the ceiling (its lower half stays visible above the lab)
      oldEl.classList.remove('is-transit');
      gsap.set(oldEl, { clearProps: 'transform,zIndex,overflow,borderBottomLeftRadius,borderBottomRightRadius' });
      oldEl.classList.add('is-ceiling');
      inner.innerHTML = '';
      oldEl.inert = true; // a frozen copy: no tab stops, no screen-reader noise
      inner.appendChild(oldEl);
      oldEl.scrollTop = y;
      labEl.classList.remove('is-transit');
      gsap.set(labEl, { clearProps: 'transform,zIndex' });
    });
}

let labReturn = '/';

// a failed fetch must not leave the router stuck in `busy`: fall back to a normal page load
async function go(href: string, push = true, mode?: 'ascend') {
  try {
    await navigate(href, push, mode);
  } catch (err) {
    console.error('[router] navigation failed, falling back to a full load', err);
    busy = false;
    location.href = href;
  }
}

async function navigate(href: string, push: boolean, mode?: 'ascend') {
  const url = new URL(href, location.href);
  const path = norm(url.pathname);
  const slug = caseSlug(path);
  const target = pageOf(path);
  if (busy) return;

  // case overlay over Work
  if (slug && current?.id === 'work') {
    busy = true;
    const doc = await load(path);
    const html = doc.querySelector('.case-slot')?.innerHTML ?? '';
    // depth = how many cases back Work is, so ✕ returns there however many Next were pressed; 0 = no Work entry behind
    // (the visit started on a case)
    if (!caseIsOpen()) stageSlug = slug;
    openSlug = slug;
    const depth = caseIsOpen() ? (history.state?.depth ? history.state.depth + 1 : 0) : 1;
    if (push) history.pushState({ case: slug, depth }, '', path);
    work?.pause(true);
    lenis.stop();
    openCase({ slug, html, onClose: () => back() });
    busy = false;
    return;
  }

  // closing a case back to Work
  if (!slug && target === 'work' && current?.id === 'work') {
    if (caseIsOpen()) {
      if (push) history.pushState({}, '', '/');
      // read on to another case: Work comes back with that one in front, moved there while the sheet still covers it
      if (openSlug && openSlug !== stageSlug) work?.front(openSlug);
      work?.pause(false);
      await closeCase();
      document.title = 'Dim';
      lenis.start();
    }
    return;
  }

  // same page: only handle the Say hi anchor
  if (target === current?.id && !slug) {
    if (url.hash === '#say-hi') scrollToHi(1.6);
    return;
  }

  busy = true;
  if (caseIsOpen()) {
    await closeCase();
    work?.pause(false);
    lenis.start();
  }
  const doc = await load(path);
  const fresh = doc.querySelector<HTMLElement>('main.page');
  if (!fresh || !current) {
    location.href = href;
    return;
  }
  const oldEl = current.el;
  const from = current.id;
  if (target === 'lab') labReturn = norm(location.pathname);
  if (from === 'work' && work) {
    // Work keeps moving while it leaves (it only stops listening to the pointer)
    parked = { el: oldEl, work, destroy: current.destroy };
    work.ambient(true);
    work = null;
  } else current.destroy();
  // back to Work: the parked page instead of a fresh copy (not named `back`: that would shadow back() for the case
  // overlay's onClose above, which then throws)
  if (target === 'work' && parked?.work.lost) {
    parked.destroy();
    parked = null;
  }
  const unparked = target === 'work' ? parked : null;
  const fromCeiling = !!unparked && oldEl.contains(unparked.el);
  if (unparked) {
    parked = null;
    unparked.el.inert = false;
    unparked.el.classList.remove('is-ceiling');
  }
  const newEl = unparked?.el ?? document.importNode(fresh, true);
  if (push) history.pushState({}, '', path + url.hash);
  document.title = doc.title;

  const dir: 1 | -1 = ORDER.indexOf(target) > ORDER.indexOf(from) ? 1 : -1;
  ORDER.forEach((p) => document.body.classList.toggle(`is-${p}`, p === target));
  updateNav(target, true);
  const tl =
    target === 'lab'
      ? descend(oldEl, newEl)
      : mode === 'ascend' || (from === 'lab' && !push && path === labReturn)
        ? ascend(oldEl, newEl)
        : slide(oldEl, newEl, dir);
  if (unparked) {
    current = { id: 'work', el: newEl, destroy: unparked.destroy };
    work = unparked.work;
    work.ambient(false);
    if (!fromCeiling) work.intro(0.35);
  } else {
    mount(target, newEl, true);
    if (target === 'work') work?.intro(0.35);
  }
  await tl.then();
  ScrollTrigger.refresh();
  busy = false;
  // new page: move focus into it so keyboard and screen-reader users start from the top
  newEl.tabIndex = -1;
  newEl.focus({ preventScroll: true });

  if (slug) go(path, false);
  if (url.hash === '#say-hi') setTimeout(() => scrollToHi(1.8), 150);
}

function scrollToHi(duration: number) {
  lenis.resize();
  ScrollTrigger.refresh();
  lenis.scrollTo(document.documentElement.scrollHeight - window.innerHeight, { duration, force: true });
}

function back() {
  const depth = history.state?.depth;
  if (depth) history.go(-depth);
  else go('/', true);
}

// ---------- loader ----------
/** `logo` takes the mark over and flies it to the corner; null (a visit that starts on a case, which covers it) = it just shrinks away. */
function runLoader(logo: LogoApi | null): Promise<void> {
  const html = document.documentElement;
  if (html.classList.contains('is-loaded')) return Promise.resolve();
  const loader = document.querySelector<HTMLElement>('.loader')!;
  const pct = loader.querySelector<HTMLElement>('.loader-pct')!;
  const bar = loader.querySelector<HTMLElement>('.loader-bar')!;
  const mark = loader.querySelector<HTMLElement>('.loader-mark')!;
  const meta = loader.querySelectorAll<HTMLElement>('.loader-meta > span');
  const ready = Promise.all([
    document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => addEventListener('load', r, { once: true })),
    document.fonts?.ready ?? Promise.resolve(),
  ]);
  const p = { v: 0 };
  return new Promise((resolve) => {
    const show = () => {
      pct.textContent = `${Math.round(p.v)}%`;
      bar.style.transform = `scaleX(${p.v / 100})`;
    };
    // count to 90 while loading, finish once everything is ready (min ~1.4s total)
    const first = gsap.to(p, { v: 90, duration: 0.8, ease: ease.inOut, onUpdate: show });
    Promise.all([ready, first.then()]).then(() => {
      gsap
        .timeline({ onComplete: () => html.classList.add('is-loaded') })
        .to(p, { v: 100, duration: 0.35, ease: ease.ui, onUpdate: show })
        .to(meta, { yPercent: -120, duration: 0.5, ease: ease.in, stagger: 0.05 }, '+=0.1')
        .to(bar, { scaleY: 0, transformOrigin: 'bottom', duration: 0.3, ease: ease.ui }, '<')
        .add(() => logo && settle(mark), '<')
        .to(mark, logo ? { duration: 0.6 } : { scale: 0, rotateY: 90, duration: 0.6, ease: ease.inOut }, '<')
        .add(() => logo?.arrive(mark), '-=0.2')
        .fromTo(loader, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.0, ease: ease.inOut }, '-=0.15')
        .add(() => resolve(), '-=0.75');
      try { sessionStorage.setItem('seen', '1'); } catch {}
    });
  });
}

/** The mark stops swaying and turns to face you, so the flat logo can take its place unseen. */
function settle(mark: HTMLElement) {
  const svg = mark.querySelector('svg')!;
  const now = getComputedStyle(svg).transform;
  svg.style.animation = 'none';
  svg.animate([{ transform: now }, { transform: 'none' }], { duration: reduced ? 0 : 380, easing: 'cubic-bezier(0.215, 0.61, 0.355, 1)' });
}

// ---------- boot ----------
export function boot() {
  initCopyEmail();
  initTracking();
  const logo = initLogo();
  lenis = new Lenis({ lerp: 0.1, smoothWheel: !reduced });
  onReducedChange((r) => (lenis.options.smoothWheel = !r));
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.on('scroll', ScrollTrigger.update);
  history.scrollRestoration = 'manual';

  const el = document.querySelector<HTMLElement>('main.page')!;
  const id = (el.dataset.page as PageId) || 'work';
  const slug = caseSlug(location.pathname);
  const skipIntro = document.documentElement.classList.contains('skip-intro');
  if (id === 'work') lenis.stop();
  mount(id, el, false); // the build already set body.is-<page>; navigate sets it from then on
  updateNav(id, false);
  requestAnimationFrame(() => ScrollTrigger.refresh());
  if (slug) {
    work?.pause(true);
    lenis.stop();
  }

  const fly = !slug && !skipIntro; // the mark flies in only when the loader is seen and no case covers the corner
  if (!fly) logo.settle();
  runLoader(fly ? logo : null).then(() => {
    if (id === 'work') work?.intro(skipIntro ? 0 : 0.1);
    if (id === 'work' && !slug) lenis.start();
    if (slug) {
      openSlug = slug;
      openCase({ slug, onClose: () => back() });
    }
    if (location.hash === '#say-hi') setTimeout(() => scrollToHi(1.8), 300);
  });

  // links
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-route]');
    if (!a || a.target === '_blank') return;
    e.preventDefault();
    go(a.href);
  });
  // prefetch on intent
  document.addEventListener('pointerover', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-route], a.card');
    if (a) load(a.href).catch(() => {});
  });
  window.addEventListener('popstate', () => go(location.href, false));

  // work controls
  const setView = (v: View) => (work ?? parked?.work)?.setView(v);
  const showView = initViews(document.querySelector<HTMLElement>('.ctrl--view')!, store.view, (v) => {
    store.view = v;
    setView(v);
  });
  phone.addEventListener('change', () => {
    showView(store.view);
    setView(store.view);
  });
  // the indicator follows its tab's box: one measure per frame while resizing
  let navRaf = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(navRaf);
    navRaf = requestAnimationFrame(() => updateNav(current?.id ?? 'work', false));
  });

  // the ↳ on the Say hi keycap is the Enter key: pressing Enter presses the button
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || caseIsOpen()) return;
    const a = document.activeElement as HTMLElement | null;
    if (a && a !== document.body && a.closest('a, button, input, textarea, select, [contenteditable]')) return;
    const key = document.querySelector<HTMLAnchorElement>('.nav .sayhi-btn');
    if (!key) return;
    e.preventDefault();
    key.classList.add('is-pressed');
    setTimeout(() => {
      key.classList.remove('is-pressed');
      if (key.href.startsWith('mailto:')) {
        track('email', { page: location.pathname });
        location.href = key.href; // on SUMMON ME the key is "email me"
      } else go(key.href);
    }, 140);
  });
}
