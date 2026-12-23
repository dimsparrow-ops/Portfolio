import { gsap, ScrollTrigger, ease, reduced, finePointer, RISE, rise, riseOnScroll, splitWords, type Destroy } from './motion';
import { initFlock } from './flock';
import type { Vinyl } from '../data/site';

/** About: the word reveals, the Listening to deck, the AI flock, SUMMON ME and the Say hi key. */
export function initAbout(root: HTMLElement): Destroy {
  const offs = [initSummon(root), initFlock(root)];
  const deck = initDeck(root);
  // the reveals split the words only now: initDeck rewrites the track text, which would wipe the masks
  offs.push(deck.stop, initReveals(root, deck.burst), initSayHiKey(root));
  return () => offs.forEach((off) => off());
}

/** SUMMON ME (soscalemedia.se): sits under the content, fitted to the width; its letters rise as it is uncovered. */
function initSummon(root: HTMLElement): Destroy {
  const hi = root.querySelector<HTMLElement>('.hi')!;
  const word = root.querySelector<HTMLElement>('[data-hi]')!;
  const letters = Array.from(word.querySelectorAll<HTMLElement>('span:not(.sp)'));

  // fit the word to the viewport width
  let fitRaf = 0;
  const fit = () => {
    if (!word.isConnected) return; // fonts can settle after the page has gone
    word.style.fontSize = '30vw';
    const first = word.firstElementChild!.getBoundingClientRect();
    const last = word.lastElementChild!.getBoundingClientRect();
    const w = last.right - first.left;
    const target = window.innerWidth - 2 * parseFloat(getComputedStyle(hi).paddingLeft);
    word.style.fontSize = `${(30 * target) / w}vw`;
  };
  fit();
  document.fonts?.ready.then(fit);
  // one measure per frame while resizing (each fit() forces layout)
  const onResize = () => {
    cancelAnimationFrame(fitRaf);
    fitRaf = requestAnimationFrame(fit);
  };
  const ac = new AbortController();
  window.addEventListener('resize', onResize, { signal: ac.signal });

  // letters rise as the section is uncovered
  gsap.set(letters, { yPercent: 30, scaleY: 0.4 });
  let risen = false; // dock stays idle until the rise ends, so the two never fight over scale
  const trigger = ScrollTrigger.create({
    trigger: hi,
    start: 'top 70%',
    once: true,
    onEnter: () =>
      // no overwrite: 'auto' here, it would kill the dock's quickTo tweens on the same letters
      gsap.to(letters, {
        yPercent: 0, scaleY: 1, duration: 0.9, ease: 'elastic.out(1, 0.5)', stagger: 0.04,
        onComplete: () => (risen = true),
      }),
  });

  // dock magnification (macOS Dock): the letter under the pointer shoots up (+75%), a tight falloff lifts its
  // neighbours only a little (~+10%) and the rest stay put
  const to = letters.map((l) => ({
    sy: gsap.quickTo(l, 'scaleY', { duration: 0.35, ease: 'power3' }),
    sx: gsap.quickTo(l, 'scaleX', { duration: 0.35, ease: 'power3' }),
  }));
  const lift = (x: number) => {
    if (!risen) return;
    letters.forEach((l, i) => {
      const r = l.getBoundingClientRect();
      const d = (x - (r.left + r.width / 2)) / (r.width * 0.7);
      const inf = Math.exp(-d * d);
      to[i].sy(1 + 0.75 * inf);
      to[i].sx(1 + 0.08 * inf);
    });
  };
  // return through the same quickTo tweens (overwriting them would kill the dock for good)
  const onLeave = () => to.forEach((t) => (t.sy(1), t.sx(1)));
  let hold = 0;
  if (!reduced) {
    const on = { passive: true, signal: ac.signal };
    hi.addEventListener('pointermove', (e) => e.pointerType !== 'touch' && lift(e.clientX), on);
    hi.addEventListener('pointerleave', (e) => e.pointerType !== 'touch' && onLeave(), on);
    // a finger: held down it keeps its letter up, sliding runs along the word. Touch events, as in flock.ts: pointer
    // events are cancelled once the page scrolls. A quick tap still lifts the letter before it drops
    const touch = (e: TouchEvent) => {
      clearTimeout(hold);
      lift(e.touches[0].clientX);
    };
    const untouch = () => {
      clearTimeout(hold);
      hold = window.setTimeout(onLeave, 200);
    };
    hi.addEventListener('touchstart', touch, on);
    hi.addEventListener('touchmove', touch, on);
    hi.addEventListener('touchend', untouch, on);
    hi.addEventListener('touchcancel', untouch, on);
  }
  return () => {
    trigger.kill();
    ac.abort();
    clearTimeout(hold);
    cancelAnimationFrame(fitRaf);
    gsap.killTweensOf(letters);
  };
}

/**
 * One reveal language for the whole page (lorenzodossi.com): words rise out of their own masks, with one timing for
 * everything that appears here: intro, Listening to (divider, text, record), timeline (RISE, shared with Services).
 */
function initReveals(root: HTMLElement, burst: () => void): Destroy {
  if (reduced) return () => {};
  const triggers: ScrollTrigger[] = [];
  const iw = splitWords(root.querySelector<HTMLElement>('[data-words]')!);
  gsap.fromTo(iw, { yPercent: 110 }, { ...rise(iw, 1.2), delay: 0.1 });
  const now = root.querySelector<HTMLElement>('.now');
  if (now) {
    // divider draws left to right, the sleeve is set down, then the record slides out of it already spinning
    const words = Array.from(now.querySelectorAll<HTMLElement>('.now-label, .track p')).flatMap(splitWords);
    const line = now.querySelector<HTMLElement>('.now-line')!;
    const deckEl = now.querySelector<HTMLElement>('.deck')!;
    const vinyl = now.querySelector<HTMLElement>('.vinyl')!;
    const slot = parseFloat(getComputedStyle(deckEl).getPropertyValue('--slot')) || 48;
    gsap.set(words, { yPercent: 110 });
    gsap.set(line, { scaleX: 0 });
    gsap.set(deckEl, { opacity: 0, y: 32, rotate: -5, transformOrigin: '0% 100%' });
    gsap.set(vinyl, { opacity: 0, x: -slot, rotate: -240 });
    triggers.push(
      ScrollTrigger.create({
        trigger: now,
        start: 'top 92%',
        once: true,
        onEnter: () => {
          gsap
            .timeline({ defaults: { ease: RISE.ease } })
            .to(line, { scaleX: 1, duration: RISE.dur }, 0)
            .to(words, rise(words), 0.1)
            .to(deckEl, { opacity: 1, y: 0, rotate: 0, duration: RISE.dur }, 0.1)
            .set(vinyl, { opacity: 1 }, 0.5) // still hidden under the sleeve here
            .to(vinyl, { x: 0, rotate: 0, duration: RISE.dur + 0.3 }, 0.5)
            .add(burst, 0.5)
            .add(() => gsap.set([deckEl, vinyl], { clearProps: 'transform,opacity' })); // hover/pulled transforms are CSS
        },
      }),
    );
  }
  // the timeline entries rise as they scroll in (long paragraphs get a tighter stagger so they never drag)
  root.querySelectorAll<HTMLElement>('.tl-item').forEach((li) => {
    const t = riseOnScroll(Array.from(li.querySelectorAll<HTMLElement>('.tl-title, .tl-when, p')), li);
    if (t) triggers.push(t);
  });
  return () => {
    triggers.forEach((t) => t.kill());
    gsap.killTweensOf(root.querySelectorAll('.wi, .now-line, .deck, .vinyl')); // reveal tweens (words, divider, record)
  };
}

/** Only while SUMMON ME is uncovered, the nav's Say hi key becomes "email me" (mailto: opens the mail app, never copies)
 *  and the theme switch hides (`html.is-summon`: SUMMON ME is dark in both themes). */
function initSayHiKey(root: HTMLElement): Destroy {
  const key = document.querySelector<HTMLAnchorElement>('.nav .sayhi-btn');
  const label = key?.querySelector<HTMLElement>('.sayhi-label');
  const mail = root.querySelector<HTMLAnchorElement>('.hi-links a[href^="mailto:"]')?.href;
  const content = root.querySelector<HTMLElement>('.about-content');
  if (!key || !label || !mail || !content) return () => {};
  const SAY_HI = 'Say hello';
  // where the key goes; its label is swapped separately
  const point = (email: boolean) => {
    key.dataset.mode = email ? 'email' : 'hi';
    document.documentElement.classList.toggle('is-summon', email);
    if (email) {
      key.href = mail;
      key.removeAttribute('data-route');
      key.title = 'Email me (Enter)';
    } else {
      key.setAttribute('href', '/about/#say-hi');
      key.setAttribute('data-route', '');
      key.title = 'Say hello (Enter)';
    }
  };
  const setKey = (email: boolean) => {
    if ((key.dataset.mode ?? 'hi') === (email ? 'email' : 'hi')) return;
    point(email);
    const text = email ? 'email me' : SAY_HI;
    if (reduced) {
      label.textContent = text;
      return;
    }
    gsap.killTweensOf(label);
    gsap.to(label, {
      opacity: 0, y: -6, duration: 0.15, ease: ease.in,
      onComplete: () => {
        label.textContent = text;
        gsap.fromTo(label, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.3, ease: ease.out });
      },
    });
  };
  const onScroll = () => setKey(content.getBoundingClientRect().bottom < window.innerHeight * 0.6);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  return () => {
    window.removeEventListener('scroll', onScroll);
    // leaving About mid-swap or while it reads "email me": Say hello, whole, at once
    gsap.killTweensOf(label);
    if (key.dataset.mode === 'email') point(false);
    label.textContent = SAY_HI;
    gsap.set(label, { clearProps: 'opacity,transform' });
  };
}

/** "Listening to" deck (chrisandrews.xyz): the record turns slowly, faster on hover, faster still once the sleeve is pulled (click). */
function initDeck(root: HTMLElement): { stop: Destroy; burst: () => void } {
  const deck = root.querySelector<HTMLButtonElement>('[data-deck]');
  const disc = root.querySelector<HTMLElement>('[data-vinyl]');
  if (!deck || !disc) return { stop: () => {}, burst: () => {} };

  // a random record per visit, never the same one twice in a row
  const now = deck.closest<HTMLElement>('.now')!;
  try {
    const records: Vinyl[] = JSON.parse(now.dataset.records || '[]');
    if (records.length) {
      let last = -1;
      try { last = Number(sessionStorage.getItem('np-last') ?? -1); } catch {}
      const pool = records.map((_, i) => i).filter((i) => i !== last);
      const i = (pool.length ? pool : [0])[Math.floor(Math.random() * (pool.length || 1))];
      try { sessionStorage.setItem('np-last', String(i)); } catch {}
      const r = records[i];
      for (const k of ['artist', 'track', 'meta'] as const) now.querySelector(`[data-np="${k}"]`)!.textContent = r[k];
      now.querySelector<HTMLImageElement>('[data-np="sleeve"]')!.src = r.sleeve;
      disc.style.backgroundImage = r.vinyl ? `url(${r.vinyl})` : 'none';
      deck.style.setProperty('--disc', r.disc ?? '#121212');
      deck.style.setProperty('--label', r.label ?? '#3b0f2a');
    }
  } catch {}
  now.dataset.ready = '';

  let pulled = false;
  let hovered = false;
  // one 9s turn at rate 1; the rate is eased, so changing speed never jumps the angle
  const spin = reduced ? null : disc.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 9000, iterations: Infinity });
  const state = { rate: 1 };
  const setRate = (d = 0.8) =>
    spin && gsap.to(state, { rate: pulled ? 4.7 : hovered ? 2.8 : 1, duration: d, ease: ease.out, overwrite: true, onUpdate: () => (spin.playbackRate = state.rate) });
  // the record leaves the sleeve already spinning fast, then settles
  const burst = () => {
    if (!spin) return;
    state.rate = 6;
    spin.playbackRate = 6;
    setRate(2.4);
  };

  const onClick = () => {
    pulled = !pulled;
    deck.setAttribute('aria-pressed', String(pulled));
    setRate();
  };
  const ac = new AbortController();
  deck.addEventListener('click', onClick, { signal: ac.signal });
  if (finePointer()) {
    deck.addEventListener('pointerenter', () => ((hovered = true), setRate()), { signal: ac.signal });
    deck.addEventListener('pointerleave', () => ((hovered = false), setRate()), { signal: ac.signal });
  }
  const stop = () => {
    gsap.killTweensOf(state);
    spin?.cancel();
    ac.abort();
  };
  return { stop, burst };
}
