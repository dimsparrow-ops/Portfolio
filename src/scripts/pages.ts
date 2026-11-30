import { gsap, ScrollTrigger, ease, dur, stagger, reduced, finePointer, RISE, rise, splitWords, typer, hoverLabel } from './motion';

type Destroy = () => void;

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
  if (!finePointer()) return () => gsap.killTweensOf([...spans, ...words.flat()]);

  const ABOVE = 90; // px the box hangs above the pointer
  const tag = hoverLabel(desc, (y) => y - ABOVE);
  const onMove = (e: PointerEvent) => tag.follow(e.clientX, e.clientY);
  const offs = items.map((it, i) => {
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
    it.addEventListener('pointerenter', enter);
    it.addEventListener('pointerleave', leave);
    link.addEventListener('focus', onFocus);
    link.addEventListener('blur', leave);
    return () => {
      it.removeEventListener('pointerenter', enter);
      it.removeEventListener('pointerleave', leave);
      link.removeEventListener('focus', onFocus);
      link.removeEventListener('blur', leave);
    };
  });
  window.addEventListener('pointermove', onMove);
  return () => {
    window.removeEventListener('pointermove', onMove);
    offs.forEach((f) => f());
    kill();
    tag.kill();
    gsap.killTweensOf([...spans, ...words.flat()]);
  };
}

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
  window.addEventListener('resize', onResize);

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
  const onMove = (e: PointerEvent) => {
    if (!risen) return;
    letters.forEach((l, i) => {
      const r = l.getBoundingClientRect();
      const d = (e.clientX - (r.left + r.width / 2)) / (r.width * 0.7);
      const inf = Math.exp(-d * d);
      to[i].sy(1 + 0.75 * inf);
      to[i].sx(1 + 0.08 * inf);
    });
  };
  // return through the same quickTo tweens (overwriting them would kill the dock for good)
  const onLeave = () => to.forEach((t) => (t.sy(1), t.sx(1)));
  const dock = finePointer() && !reduced;
  if (dock) {
    hi.addEventListener('pointermove', onMove);
    hi.addEventListener('pointerleave', onLeave);
  }
  return () => {
    trigger.kill();
    hi.removeEventListener('pointermove', onMove);
    hi.removeEventListener('pointerleave', onLeave);
    cancelAnimationFrame(fitRaf);
    window.removeEventListener('resize', onResize);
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
  // blocks below start as they scroll in; long paragraphs get a tighter stagger so they never drag
  const riseOnScroll = (els: HTMLElement[], at: Element) => {
    const words = els.flatMap(splitWords);
    gsap.set(words, { yPercent: 110 });
    triggers.push(ScrollTrigger.create({ trigger: at, start: 'top 92%', once: true, onEnter: () => gsap.to(words, rise(words)) }));
  };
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
  root.querySelectorAll<HTMLElement>('.tl-item').forEach((li) => {
    riseOnScroll(Array.from(li.querySelectorAll<HTMLElement>('.tl-when, .tl-company, .tl-role, p')), li);
  });
  return () => {
    triggers.forEach((t) => t.kill());
    gsap.killTweensOf(root.querySelectorAll('.wi, .now-line, .deck, .vinyl')); // reveal tweens (words, divider, record)
  };
}

/** Only while SUMMON ME is uncovered, the nav's Say hi key becomes "email me" (mailto). */
function initSayHiKey(root: HTMLElement): Destroy {
  const key = document.querySelector<HTMLAnchorElement>('.nav .sayhi-btn');
  const label = key?.querySelector<HTMLElement>('.sayhi-label');
  const mail = root.querySelector<HTMLAnchorElement>('.hi-links a[href^="mailto:"]')?.href;
  const content = root.querySelector<HTMLElement>('.about-content');
  if (!key || !label || !mail || !content) return () => {};
  const SAY_HI = 'Say hi';
  // where the key goes; its label is swapped separately
  const point = (email: boolean) => {
    key.dataset.mode = email ? 'email' : 'hi';
    if (email) {
      key.href = mail;
      key.removeAttribute('data-route');
      key.title = 'Email me (Enter)';
    } else {
      key.setAttribute('href', '/about/#say-hi');
      key.setAttribute('data-route', '');
      key.title = 'Say hi (Enter)';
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
    // leaving About mid-swap or while it reads "email me": Say hi, whole, at once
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
    const records: { artist: string; track: string; meta: string; sleeve: string; vinyl?: string; disc?: string; label?: string }[] = JSON.parse(now.dataset.records || '[]');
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
  const onEnter = () => ((hovered = true), setRate());
  const onLeave = () => ((hovered = false), setRate());
  deck.addEventListener('click', onClick);
  const hover = finePointer();
  if (hover) {
    deck.addEventListener('pointerenter', onEnter);
    deck.addEventListener('pointerleave', onLeave);
  }
  const stop = () => {
    gsap.killTweensOf(state);
    spin?.cancel();
    deck.removeEventListener('click', onClick);
    if (hover) {
      deck.removeEventListener('pointerenter', onEnter);
      deck.removeEventListener('pointerleave', onLeave);
    }
  };
  return { stop, burst };
}

/**
 * AI timeline item, "murmuration" (studioblunt.com experiments): on hover its letters lift off the page as a flock.
 * A small grey square chases the pointer; letters within reach scatter from it, swirling round it, and spring back home.
 * The DOM text stays put (transparent while the flock flies) and a fixed canvas draws the letters, measured per glyph.
 */
function initFlock(root: HTMLElement): Destroy {
  const item = root.querySelector<HTMLElement>('[data-ai]');
  if (!item || !finePointer() || reduced) return () => {};

  const R = 120; // px the square scares letters from
  const K = 0.014; // spring home, per 60fps frame
  const DAMP = 0.9;
  const PUSH = 2.2;
  const SWIRL = 0.9; // sideways share of the push: letters stream round the square instead of straight away
  const SQ = 12; // the square's side

  type P = { ch: string; g: number; w: number; hx: number; hy: number; x: number; y: number; vx: number; vy: number; s: number };
  type G = { font: string; color: string; lift: number };
  let ps: P[] = [];
  let gs: G[] = [];

  const cv = document.createElement('canvas');
  cv.className = 'flock';
  cv.setAttribute('aria-hidden', 'true');
  const ctx = cv.getContext('2d')!;
  document.body.append(cv);
  let dpr = 1;
  const size = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(innerWidth * dpr);
    cv.height = Math.round(innerHeight * dpr);
  };

  // every glyph of the label and the copy: its box (relative to the item), font and colour
  const measure = () => {
    ps = [];
    gs = [];
    const ir = item.getBoundingClientRect();
    const range = document.createRange();
    item.querySelectorAll<HTMLElement>('.tl-when, p').forEach((el) => {
      const cs = getComputedStyle(el);
      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      ctx.font = font;
      const m = ctx.measureText('Hg');
      const asc = m.fontBoundingBoxAscent;
      const box = asc + m.fontBoundingBoxDescent;
      const g = gs.push({ font, color: cs.color, lift: parseFloat(cs.fontSize) * 0.35 }) - 1;
      const upper = cs.textTransform === 'uppercase';
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
        const t = n.data;
        for (let i = 0; i < t.length; i++) {
          if (/\s/.test(t[i])) continue;
          range.setStart(n, i);
          range.setEnd(n, i + 1);
          const r = Array.from(range.getClientRects()).find((q) => q.width > 0);
          if (!r) continue;
          // the glyph's baseline sits inside its content box the way the canvas font metrics put it
          const base = r.top + (r.height - box) / 2 + asc;
          const hx = r.left - ir.left + r.width / 2;
          const hy = base - ir.top - parseFloat(cs.fontSize) * 0.35;
          ps.push({ ch: upper ? t[i].toUpperCase() : t[i], g, w: r.width, hx, hy, x: hx, y: hy, vx: 0, vy: 0, s: Math.random() < 0.5 ? -1 : 1 });
        }
      }
    });
  };

  let raf = 0;
  let last = 0;
  let inside = false;
  let px = 0; // pointer, client px
  let py = 0;
  let sx = 0; // the square, client px
  let sy = 0;
  let sa = 0; // its opacity
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    item.classList.remove('is-flock');
  };
  const frame = (now: number) => {
    const f = Math.min((now - last) / (1000 / 60), 3);
    last = now;
    const ir = item.getBoundingClientRect();
    // the square chases the pointer with a lag, like the reference's predator
    sx += (px - sx) * Math.min(0.18 * f, 1);
    sy += (py - sy) * Math.min(0.18 * f, 1);
    sa += ((inside ? 1 : 0) - sa) * Math.min(0.2 * f, 1);
    const qx = sx - ir.left;
    const qy = sy - ir.top;
    const damp = Math.pow(DAMP, f);
    let busy = sa > 0.01;
    for (const p of ps) {
      p.vx += (p.hx - p.x) * K * f;
      p.vy += (p.hy - p.y) * K * f;
      if (inside) {
        const dx = p.x - qx;
        const dy = p.y - qy;
        const d = Math.hypot(dx, dy) || 1;
        if (d < R) {
          const k = (1 - d / R) ** 2 * PUSH * f;
          const nx = dx / d;
          const ny = dy / d;
          p.vx += (nx - ny * SWIRL * p.s) * k + (Math.random() - 0.5) * k * 0.6;
          p.vy += (ny + nx * SWIRL * p.s) * k + (Math.random() - 0.5) * k * 0.6;
        }
      }
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx * f;
      p.y += p.vy * f;
      if (!busy && (Math.abs(p.x - p.hx) > 0.05 || Math.abs(p.y - p.hy) > 0.05 || Math.abs(p.vx) + Math.abs(p.vy) > 0.02)) busy = true;
    }
    if (!busy) return stop();

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.textBaseline = 'alphabetic';
    gs.forEach((g, gi) => {
      ctx.font = g.font;
      ctx.fillStyle = g.color;
      for (const p of ps) {
        if (p.g !== gi) continue;
        // letters bank into their flight and lean the further they are blown off home
        const a = Math.max(-0.8, Math.min(0.8, p.vx * 0.06 + (p.x - p.hx) * 0.004));
        const c = Math.cos(a) * dpr;
        const s = Math.sin(a) * dpr;
        ctx.setTransform(c, s, -s, c, (ir.left + p.x) * dpr, (ir.top + p.y) * dpr);
        ctx.fillText(p.ch, -p.w / 2, g.lift);
      }
    });
    if (sa > 0.01) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = gs[0]?.color ?? '#888';
      ctx.globalAlpha = sa * 0.45;
      ctx.fillRect(Math.round(sx - SQ / 2), Math.round(sy - SQ / 2), SQ, SQ);
      ctx.globalAlpha = 1;
    }
    raf = requestAnimationFrame(frame);
  };

  const enter = (e: PointerEvent) => {
    px = e.clientX;
    py = e.clientY;
    if (inside) return;
    // mid reveal the words are still down in their masks: no flock until they have landed
    if (Array.from(item.querySelectorAll('.wi')).some((w) => gsap.isTweening(w) || Number(gsap.getProperty(w, 'yPercent')) !== 0)) return;
    inside = true;
    if (!raf) {
      size();
      measure();
      sx = px;
      sy = py;
      item.classList.add('is-flock');
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  const move = (e: PointerEvent) => (inside ? ((px = e.clientX), (py = e.clientY)) : enter(e));
  const leave = () => (inside = false);
  // the page can scroll the item out from under a still pointer, with no pointerleave until the pointer moves
  const onScroll = () => {
    if (!inside) return;
    const r = item.getBoundingClientRect();
    if (px < r.left || px > r.right || py < r.top || py > r.bottom) leave();
  };
  // the layout under the flock changed: land every letter at once
  const onResize = () => raf && stop();
  item.addEventListener('pointerenter', enter);
  item.addEventListener('pointermove', move);
  item.addEventListener('pointerleave', leave);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);

  return () => {
    stop();
    item.removeEventListener('pointerenter', enter);
    item.removeEventListener('pointermove', move);
    item.removeEventListener('pointerleave', leave);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    cv.remove();
  };
}

/** Design Lab: the previous page hangs above as a "ceiling"; scrolling descends into the dark. */
export function initLab(root: HTMLElement, entering: boolean, onAscend: () => void): Destroy {
  const triggers: ScrollTrigger[] = [];
  const ceiling = root.querySelector<HTMLElement>('[data-ceiling]')!;
  const inner = root.querySelector<HTMLElement>('[data-ceiling-inner]')!;

  // descending, the ceiling drifts up and shrinks (a parallax, so not under reduced motion)
  if (!reduced)
    triggers.push(
      ScrollTrigger.create({
        trigger: ceiling,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        animation: gsap
          .timeline()
          .fromTo(inner, { yPercent: 0, scale: 1 }, { yPercent: -35, scale: 0.94, ease: 'none' }, 0)
          // corners round off the further you descend (32 = the SUMMON ME corner, up to 96)
          .fromTo(ceiling, { borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }, { borderBottomLeftRadius: 96, borderBottomRightRadius: 96, ease: 'none' }, 0),
      }),
    );

  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-lab-item]'));
  gsap.set(items, { y: 50, opacity: 0 });
  triggers.push(
    ...ScrollTrigger.batch(items, {
      start: 'top 95%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 0.7, ease: ease.out, stagger: 0.04 }),
    }),
  );
  const head = root.querySelectorAll('.lab-head > *');
  if (entering) gsap.from(head, { y: 30, opacity: 0, duration: 0.7, ease: ease.out, stagger: stagger.item, delay: 0.3 });

  // pull up at the very top to climb back to the page you came from
  const PULL = 140;
  let pull = 0;
  let done = false;
  let idle: number | undefined;
  const show = () => {
    const k = Math.min(pull / PULL, 1);
    gsap.to(ceiling, { y: k * 70, duration: 0.25, ease: ease.ui, overwrite: true });
  };
  const release = () => {
    pull = 0;
    gsap.to(ceiling, { y: 0, duration: 0.6, ease: reduced ? 'power2.out' : 'elastic.out(1, 0.6)', overwrite: true });
  };
  // hold: how long the pull waits for more before it springs back
  const add = (d: number, hold = 320) => {
    if (done) return;
    pull += d;
    show();
    clearTimeout(idle);
    if (pull >= PULL) {
      done = true;
      onAscend();
      return;
    }
    idle = window.setTimeout(release, hold);
  };
  const atTop = () => window.scrollY <= 4;
  // armed at the top after a short pause, or at once by a fresh pull (deltas growing) —
  // momentum from scrolling up only decays, so it never arms and can't eject you
  let armed = atTop();
  let lastWheel = 0;
  let lastDelta = 0;
  const onWheel = (e: WheelEvent) => {
    const now = performance.now();
    if (!atTop()) armed = false;
    else if (!armed && (now - lastWheel > 120 || (e.deltaY < 0 && e.deltaY < lastDelta - 2))) armed = true;
    lastWheel = now;
    lastDelta = e.deltaY;
    if (e.deltaY < 0 && armed) add(-e.deltaY);
    else if (e.deltaY > 0 && pull > 0) release();
  };
  let ty = 0;
  let tracking = false;
  const onTouchStart = (e: TouchEvent) => {
    tracking = atTop();
    ty = e.touches[0].clientY;
  };
  const onTouchMove = (e: TouchEvent) => {
    if (!tracking) return;
    const y = e.touches[0].clientY;
    if (y > ty) add((y - ty) * 1.6);
    ty = y;
  };
  // keyboard: at the top, ↑ / PageUp / Home pull too, two presses to climb. A held key doesn't count, so scrolling up
  // with one never runs on into a pull
  const onKey = (e: KeyboardEvent) => {
    if (e.repeat || e.altKey || e.metaKey || e.ctrlKey || !['ArrowUp', 'PageUp', 'Home'].includes(e.key) || !atTop()) return;
    if ((e.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable]')) return;
    add(PULL / 2, 1200);
  };
  window.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });
  window.addEventListener('keydown', onKey);

  return () => {
    triggers.forEach((t) => t.kill());
    clearTimeout(idle);
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('keydown', onKey);
  };
}
