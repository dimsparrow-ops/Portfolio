import { gsap, ScrollTrigger, ease, stagger, reduced, isTyping, type Destroy } from './motion';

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
    if (isTyping(e)) return;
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
