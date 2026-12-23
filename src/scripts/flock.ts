import { gsap, reduced, type Destroy } from './motion';

/**
 * AI timeline item, "murmuration" (studioblunt.com experiments): on hover, or under a finger
 * (a scroll that starts on it counts too), its letters lift off the page as a flock.
 * Letters within reach of the pointer scatter from it, swirling round it, and spring back home.
 * The DOM text stays put (transparent while the flock flies) and a fixed canvas draws the letters, measured per glyph.
 */
export function initFlock(root: HTMLElement): Destroy {
  const item = root.querySelector<HTMLElement>('[data-ai]');
  if (!item || reduced) return () => {};

  const R = 120; // px around the pointer that scares letters
  const K = 0.014; // spring home, per 60fps frame
  const DAMP = 0.9;
  const PUSH = 2.2;
  const SWIRL = 0.9; // sideways share of the push: letters stream round the pointer instead of straight away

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
  let wide = 0; // the width the letters were measured at
  const size = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(innerWidth * dpr);
    cv.height = Math.round(innerHeight * dpr);
    cv.style.height = `${innerHeight}px`; // a phone's 100% need not be its innerHeight while the toolbar moves
    wide = innerWidth;
  };

  // every glyph of the label and the copy: its box (relative to the item), font and colour
  const measure = () => {
    ps = [];
    gs = [];
    const ir = item.getBoundingClientRect();
    const range = document.createRange();
    item.querySelectorAll<HTMLElement>('.tl-title, .tl-when, p').forEach((el) => {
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
  let sx = 0; // the point letters flee: the pointer with a lag, client px
  let sy = 0;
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
    // it chases the pointer with a lag, like the reference's predator, so the flock turns smoothly
    sx += (px - sx) * Math.min(0.18 * f, 1);
    sy += (py - sy) * Math.min(0.18 * f, 1);
    const qx = sx - ir.left;
    const qy = sy - ir.top;
    const damp = Math.pow(DAMP, f);
    let busy = inside;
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
    raf = requestAnimationFrame(frame);
  };

  const enter = (x: number, y: number) => {
    px = x;
    py = y;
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
  const leave = () => (inside = false);
  const mouse = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') enter(e.clientX, e.clientY);
  };
  // fingers go through touch events: pointer events are cancelled the moment the page starts to scroll, these keep
  // coming. They are passive, so the scroll is never held up
  let lift = 0;
  const touch = (e: TouchEvent) => {
    clearTimeout(lift);
    enter(e.touches[0].clientX, e.touches[0].clientY);
  };
  const untouch = () => {
    clearTimeout(lift);
    lift = window.setTimeout(leave, 200); // a quick tap still scatters them
  };
  // the page can scroll the item out from under a still pointer, with no pointerleave until the pointer moves
  const onScroll = () => {
    if (!inside) return;
    const r = item.getBoundingClientRect();
    if (px < r.left || px > r.right || py < r.top || py > r.bottom) leave();
  };
  // the layout under the flock changed: land every letter at once. Height alone is a phone's toolbar sliding away
  // mid scroll: the text has not moved, only the canvas has to follow
  const onResize = () => {
    if (!raf) return;
    if (innerWidth === wide) size();
    else stop();
  };
  const ac = new AbortController();
  const on = { passive: true, signal: ac.signal };
  item.addEventListener('pointerenter', mouse, on);
  item.addEventListener('pointermove', mouse, on);
  item.addEventListener('pointerleave', (e) => e.pointerType !== 'touch' && leave(), on);
  item.addEventListener('touchstart', touch, on);
  item.addEventListener('touchmove', touch, on);
  item.addEventListener('touchend', untouch, on);
  item.addEventListener('touchcancel', untouch, on);
  window.addEventListener('scroll', onScroll, on);
  window.addEventListener('resize', onResize, on);

  return () => {
    stop();
    clearTimeout(lift);
    ac.abort();
    cv.remove();
  };
}
