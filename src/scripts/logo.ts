import { gsap, ease, reduced, onReducedChange } from './motion';

/**
 * The live logo, top-left. Its parts come straight from logo.svg, in drawing order: d · dot of the i · block of the i · m.
 *  - the dot hops on hover and on a click, and lands on the block with a spring
 *  - the slit in the d is an eye: left alone for a while it opens and its pupil follows the pointer; hover shuts it back
 *    to the plain mark, a click makes it blink
 *  - `arrive` carries the loader's mark to the corner, the dot chasing it and dropping into place last
 * Everything is drawn by `drawDot` and `drawEye` from plain numbers in logo units (viewBox 1447 × 531), only when they
 * change. The tilt on hover stays CSS, on `.logo` itself, so nothing here may transform that element.
 * Touch does the same: a finger on the logo is the hover (`.is-tapped` tilts it), the tap is the click, and the pupil
 * follows the finger.
 */
const H = 531;
const DOT = { x: 726, y: 166 }; // the dot's centre at rest
const BLOCK = { base: 522, h: 172 };
const EYE = { x: 280.6, y: 312, tilt: (-24 * Math.PI) / 180 }; // the slit's centre and the angle of its long axis
// the open eye against the drawn slit: shorter, moved left and 2.2× as tall, which still leaves the bowl whole around it
const OPEN = { len: 0.84, tall: 2.2, x: -45 };
const WAKE = 3; // seconds left alone before the eye opens
const PUPIL = { r: 48, u: 52, v: 20 }; // its size and how far it goes along and across the eye: a rim of white stays all round

export interface LogoApi {
  /** The logo is in its corner: from now on, left alone, it opens its eye. */
  settle(): void;
  /** Takes over from the loader's mark: flies from its place to the corner. */
  arrive(mark: HTMLElement): void;
}

export function initLogo(): LogoApi {
  const link = document.querySelector<HTMLElement>('.logo')!;
  const svg = link.querySelector<SVGSVGElement>('svg')!;
  const [dPath, dotPath, blockPath] = svg.querySelectorAll('path');

  let box = link.getBoundingClientRect(); // fixed to the window: read again only when that is resized

  // ---------- the dot and its block ----------
  // press: how far the block is squashed (the dot rides on it); fx, fy, fs: where the dot is on the flight from the loader
  const dot = { y: 0, r: 0, press: 0, fx: 0, fy: 0, fs: 1 };
  const drawDot = () => {
    const { y, r, press, fx, fy, fs } = dot;
    dotPath.setAttribute('transform', `translate(${fx} ${fy}) scale(${fs}) translate(0 ${y + press * BLOCK.h}) rotate(${r} ${DOT.x} ${DOT.y})`);
    blockPath.setAttribute('transform', `translate(0 ${BLOCK.base * press}) scale(1 ${1 - press})`);
  };
  let act: gsap.core.Timeline | null = null; // the move under way; one at a time
  let flying = false; // on the way from the loader
  const begin = () => {
    act?.kill();
    return (act = gsap.timeline({ onUpdate: drawDot }));
  };
  /** The last beat of every move: the dot falls, the block gives way and springs back. */
  const land = (tl: gsap.core.Timeline) =>
    tl
      .to(dot, { y: 0, duration: 0.24, ease: 'power2.in' })
      .set(dot, { r: 0 })
      .to(dot, { press: 0.36, duration: 0.07, ease: 'power2.out' })
      .to(dot, { press: 0, duration: 0.8, ease: 'elastic.out(1.1, 0.36)' });

  /** How high the dot may go: `want`, or less where the logo sits close to the top of the window (phones). */
  const lift = (want: number) => -Math.min(want, box.top / (box.height / H) + DOT.y - 240);
  /** `again`: a click starts a new hop even if the last one is still settling. */
  const hop = (again = false) => {
    if (reduced || flying || (act?.isActive() && !again)) return;
    const spin = dot.r < 90 ? 360 : 720; // whole turns, so it lands as it lay
    land(
      begin()
        .to(dot, { press: 0.2, duration: 0.1, ease: ease.ui })
        .to(dot, { press: 0, duration: 0.08, ease: 'none' })
        .to(dot, { y: lift(230), duration: 0.3, ease: 'power2.out' }, '<')
        .to(dot, { r: spin, duration: 0.54, ease: 'none' }, '<'),
    );
  };

  // ---------- the eye ----------
  // the d is one path, its outline and the slit cut out of it: the outline stays, the slit's points are moved
  const d = dPath.getAttribute('d')!;
  const cut = d.indexOf('Z') + 1;
  const [outline, slit] = [d.slice(0, cut), d.slice(cut)];
  const parts = slit.split(/(-?[\d.]+)/); // odd entries are the numbers, x and y in turn
  const cos = Math.cos(EYE.tilt);
  const sin = Math.sin(EYE.tilt);
  const pts: { u: number; v: number }[] = []; // along and across the slit
  for (let i = 1; i < parts.length; i += 4) {
    const x = Number(parts[i]) - EYE.x;
    const y = Number(parts[i + 2]) - EYE.y;
    pts.push({ u: x * cos + y * sin, v: y * cos - x * sin });
  }
  const pupil = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  pupil.setAttribute('fill', 'currentColor');
  pupil.setAttribute('r', '0');
  svg.append(pupil);
  // wake: 0 the drawn slit, 1 the open eye; lid: 1 open, 0 shut; x, y: where the pupil looks, −1…1 across the screen
  const eye = { wake: 0, lid: 1, x: 0, y: 0 };
  /** From along and across the slit to the logo's own axes, with the eye where it is now. */
  const at = (u: number, v: number) => [EYE.x + OPEN.x * eye.wake + u * cos - v * sin, EYE.y + u * sin + v * cos];
  const drawPupil = () => {
    const far = Math.max(1, Math.hypot(eye.x, eye.y));
    const x = eye.x / far;
    const y = eye.y / far;
    const [cx, cy] = at((x * cos + y * sin) * PUPIL.u, (y * cos - x * sin) * PUPIL.v);
    pupil.setAttribute('cx', cx.toFixed(1));
    pupil.setAttribute('cy', cy.toFixed(1));
    pupil.setAttribute('r', (PUPIL.r * eye.wake).toFixed(1));
  };
  const drawEye = () => {
    const len = 1 + (OPEN.len - 1) * eye.wake;
    const tall = (1 + (OPEN.tall - 1) * eye.wake) * eye.lid;
    pts.forEach(({ u, v }, i) => {
      const [x, y] = at(u * len, v * tall);
      parts[i * 4 + 1] = x.toFixed(1);
      parts[i * 4 + 3] = y.toFixed(1);
    });
    dPath.setAttribute('d', outline + parts.join(''));
    drawPupil();
  };
  const lookX = gsap.quickTo(eye, 'x', { duration: 0.4, ease: ease.out });
  const lookY = gsap.quickTo(eye, 'y', { duration: 0.4, ease: ease.out, onUpdate: drawPupil }); // both run together: the last one draws
  let awake = false; // the eye is open, pupil in it
  const open = (on: boolean) => {
    awake = on;
    gsap.to(eye, { wake: on ? 1 : 0, duration: on ? 0.6 : 0.3, ease: on ? ease.spring : ease.ui, onUpdate: drawEye, overwrite: 'auto' });
  };
  const alone = gsap
    .delayedCall(WAKE, () => {
      open(true);
      again.delay(2.5).restart(true); // the first blink comes once it has had a look around
    })
    .pause();
  let settled = false;
  let over = false; // the pointer, or a finger, is on the logo
  /** Starts the wait over, unless something is on the logo. */
  const wait = () => {
    if (settled && !reduced && !over) alone.restart(true);
  };
  const settle = () => {
    settled = true;
    wait();
  };
  window.addEventListener('resize', () => (box = link.getBoundingClientRect()));
  let pointer: { x: number; y: number } | null = null;
  const follow = () => {
    if (!pointer || reduced) {
      lookX(0);
      lookY(0);
      return;
    }
    const k = box.height / H;
    const dx = pointer.x - (box.left + (EYE.x + OPEN.x) * k);
    const dy = pointer.y - (box.top + EYE.y * k);
    lookX(dx / (Math.abs(dx) + 80));
    lookY(dy / (Math.abs(dy) + 80));
  };

  let lids: gsap.core.Timeline | null = null;
  const blink = (times = 1) => {
    lids?.kill();
    lids = gsap
      .timeline({ onUpdate: drawEye, repeat: times - 1, repeatDelay: 0.08 })
      .to(eye, { lid: 0.06, duration: 0.08, ease: 'power2.in' })
      .to(eye, { lid: 1, duration: 0.2, ease: ease.ui }, '+=0.04');
  };
  // the open eye blinks every few seconds, whatever the pointer does elsewhere, now and then twice
  const again = gsap.delayedCall(3, () => {
    if (awake && !link.inert && !document.hidden) blink(Math.random() < 0.3 ? 2 : 1);
    again.delay(gsap.utils.random(2.5, 5)).restart(true);
  });
  const calm = (r: boolean) => {
    if (r) {
      again.pause();
      alone.pause();
      lids?.kill();
      awake = false;
      gsap.killTweensOf(eye, 'wake,lid');
      Object.assign(eye, { wake: 0, lid: 1 }); // the plain mark
      drawEye();
    } else {
      again.restart(true);
      wait();
    }
    follow();
  };
  if (reduced) again.pause();
  onReducedChange(calm);

  // ---------- input ----------
  const isTouch = (e: PointerEvent) => e.pointerType === 'touch';
  const untilt = gsap.delayedCall(0.9, () => link.classList.remove('is-tapped')).pause(); // about as long as the hop
  link.addEventListener('pointerenter', (e) => {
    over = true;
    alone.pause();
    if (awake) open(false);
    if (!isTouch(e)) return hop();
    untilt.pause();
    link.classList.add('is-tapped');
  });
  // a lifted finger leaves too, and so does one that goes on to scroll
  link.addEventListener('pointerleave', (e) => {
    over = false;
    wait();
    if (isTouch(e)) untilt.restart(true);
  });
  link.addEventListener('click', () => {
    if (!reduced) blink(2); // twice: the pointer has shut the eye to a thin slit, one blink is easily missed
    hop(true); // the link still goes home (app.ts)
  });
  const watch = (x: number, y: number) => {
    if (reduced) return;
    pointer = { x, y };
    follow();
  };
  window.addEventListener('pointermove', (e) => !isTouch(e) && watch(e.clientX, e.clientY), { passive: true });
  // touch events, not pointer ones: those stop as soon as the finger scrolls. Once it lifts, the eye stays on that spot
  const watchFinger = (e: TouchEvent) => watch(e.touches[0].clientX, e.touches[0].clientY);
  window.addEventListener('touchstart', watchFinger, { passive: true });
  window.addEventListener('touchmove', watchFinger, { passive: true });
  document.documentElement.addEventListener('pointerleave', (e) => {
    if (isTouch(e)) return;
    pointer = null;
    follow();
  });

  // ---------- from the loader ----------
  const arrive = (mark: HTMLElement) => {
    const from = mark.getBoundingClientRect();
    box = link.getBoundingClientRect();
    const k = box.height / H; // px per logo unit
    const pose = (p: number) => ({
      x: (from.left - box.left) * (1 - p),
      y: (from.top - box.top) * (1 - p),
      s: 1 + (from.height / box.height - 1) * (1 - p),
    });
    const fly = { word: 0, dot: 0 };
    const place = () => {
      const w = pose(fly.word);
      const d = pose(fly.dot);
      svg.style.transform = `translate(${w.x}px, ${w.y}px) scale(${w.s})`;
      // the dot is drawn inside the word, so its own way is told relative to where the word is now
      dot.fx = (d.x - w.x) / w.s / k;
      dot.fy = (d.y - w.y) / w.s / k;
      dot.fs = d.s / w.s;
    };
    flying = true;
    link.style.zIndex = '101'; // above the loader for the flight
    svg.style.transformOrigin = '0 0';
    place();
    drawDot();
    mark.style.visibility = 'hidden';
    land(
      begin()
        .to(dot, { press: 0.24, duration: 0.14, ease: ease.ui }, 0)
        .to(dot, { press: 0, duration: 0.1, ease: 'none' }, 0.14)
        .to(dot, { y: lift(320), duration: 0.4, ease: 'power2.out' }, 0.14)
        .to(dot, { r: 720, duration: 1.2, ease: 'sine.inOut' }, 0.14)
        .to(fly, { word: 1, duration: 0.85, ease: ease.inOut, onUpdate: place }, 0.14)
        .to(fly, { dot: 1, duration: 0.95, ease: ease.inOut, onUpdate: place }, 0.34),
    ).add(() => {
      svg.style.transform = svg.style.transformOrigin = link.style.zIndex = '';
      flying = false;
      settle();
    }, '-=0.8');
  };

  return { settle, arrive };
}
