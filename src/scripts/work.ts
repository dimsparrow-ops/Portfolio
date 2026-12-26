import { gsap, ease, dur, stagger, follow, reduced, typer, hoverLabel, isTyping } from './motion';
import { createStageGL, type Plate } from './stage-gl';

/**
 * Work stage — one render loop drives all three views (approach from avea.studio):
 * every card always has a target pose for the active view; switching views tweens
 * each card's blend from its last pose to the new one, staggered (the "cards fly
 * into a new arrangement" feel of laurent.fyi).
 */
export const VIEWS = ['spiral', 'showcase', 'slider'] as const;
export type View = (typeof VIEWS)[number];

// curl: how far the card's middle bulges out along its normal (px); lean: how much of the spiral's column lean and sway applies
type Pose = { x: number; y: number; z: number; ry: number; s: number; w: number; h: number; o: number; curl: number; lean: number };
const POSE_KEYS = ['x', 'y', 'z', 'ry', 's', 'w', 'h', 'o', 'curl', 'lean'] as const;

interface Card {
  el: HTMLElement;
  i: number;
  extra: boolean; // spiral-only: a repeat of a real case (WorkStage.astro)
  from: Pose;
  cur: Pose;
  blend: { v: number };
  hiddenPose?: Pose;
  w: number;
  h: number;
  tilt: { x: number; y: number; a: number }; // smoothed tilt (bencho.dev)
  warp: number; // 0..1 hover amount of the WebGL cover distortion
  tex: WebGLTexture | null; // its cover in the stage's WebGL (stage-gl.ts), uploaded once the image has loaded
  aspect: number;
  glOn: boolean; // drawn by WebGL this frame (its CSS face is see-through then)
  img: HTMLImageElement | null;
  clip: Clip | null; // its video cover, if the case has one
  glow: boolean; // a super case (the case's `glow`): drawn in its aura (stage-gl.ts AURA_FRAG)
  // last values written to the DOM or drawn by WebGL, so unchanged ones aren't set again every frame
  out: { o: number; z: number; k: number; tf: string; gl: number[]; live: boolean; vis: boolean; tex: WebGLTexture | null };
}

// a video cover (the case's coverVideo, the card's data-video): one hidden <video> per source, shared by the case's
// repeats in the spiral, feeds one WebGL texture
interface Clip {
  el: HTMLVideoElement;
  tex: WebGLTexture | null; // made once the video has a frame; until then the card draws its still cover
  fresh: boolean; // a new frame was decoded and is not uploaded yet
  near: number; // how near the eye its nearest card drawn this frame is (px); -Infinity if none was drawn
  refused: boolean; // the browser will not play it (autoplay off, Low Power Mode): the still stays
}

export interface WorkApi {
  setView(v: View): void;
  intro(delay?: number): void;
  pause(p: boolean): void;
  /** Puts a case in front at once, with no glide. */
  front(slug: string): void;
  // the Lab keeps the live Work page as its ceiling: it keeps drifting but ignores the pointer, wheel and keys
  ambient(on: boolean): void;
  /** Its WebGL context is gone: this stage cannot come back, a fresh one has to be made. */
  readonly lost: boolean;
  destroy(): void;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const wrap = (v: number, n: number) => v - n * Math.round(v / n);
// eases v toward `to` by f and lands on it exactly once within 1e-4, so a scene at rest stops changing (and redrawing)
const approach = (v: number, to: number, f: number) => (Math.abs(to - v) < 1e-4 ? to : v + (to - v) * f);
// whether `vals` differ from `last`, which then takes them on
const NONE: number[] = [];
const changed = (last: number[], vals: ArrayLike<number> = NONE) => {
  let same = last.length === vals.length;
  for (let i = 0; same && i < vals.length; i++) same = vals[i] === last[i];
  if (same) return false;
  last.length = vals.length;
  for (let i = 0; i < vals.length; i++) last[i] = vals[i];
  return true;
};

export function initWork(
  root: HTMLElement,
  opts: { view: View; onOpen: (slug: string) => void },
): WorkApi {
  const stage = root.querySelector<HTMLElement>('[data-stage]')!;
  const world = root.querySelector<HTMLElement>('[data-world]')!;
  // phones draw less for the same look: covers at the size they show at, a lighter blur, one video at a time and auras
  // on the near plates only (each is marked `phone` below)
  const phone = () => window.innerWidth < 768;
  const sgl = createStageGL(stage, phone());
  // video covers play only while one of their cards is drawn and the stage runs, never under reduced motion or
  // Save-Data (the still cover shows then), and load only once they first play. A frame is uploaded (and the
  // stage redrawn) only when the video has decoded a new one
  const clips = new Map<string, Clip>();
  const rvfc = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
  const saveData = !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  // a video a card is a decode and an upload each per frame, so only the nearest few run; the others hold their last frame
  const LIVE_CLIPS = 4;
  const clipFor = (src: string): Clip | null => {
    if (!sgl || saveData) return null;
    let clip = clips.get(src);
    if (clip) return clip;
    const el = document.createElement('video');
    el.className = 'stage-clip';
    el.setAttribute('aria-hidden', 'true');
    el.muted = true;
    el.loop = true;
    el.playsInline = true;
    el.preload = 'none';
    el.src = src;
    stage.append(el);
    const c: Clip = { el, tex: null, fresh: true, near: -Infinity, refused: false };
    if (rvfc) {
      const onFrame = () => {
        c.fresh = true;
        el.requestVideoFrameCallback(onFrame);
      };
      el.requestVideoFrameCallback(onFrame);
    }
    clips.set(src, c);
    return c;
  };
  // still covers: one texture per image, shared by the case's repeats. texImage2D on an <img> decodes it on the main
  // thread (~20ms each, a visible freeze for the whole set), so the file is decoded off it (createImageBitmap) and at
  // most one is uploaded per frame; until then the card shows its CSS image. Phones squeeze it into a 1024px square (the
  // plate stretches it back by `aspect`): a power of two can carry mipmaps, which the light blur reads (stage-gl.ts)
  interface Cover { bmp: ImageBitmap | HTMLImageElement | null; tex: WebGLTexture | null; aspect: number }
  const covers = new Map<string, Cover>();
  let gone = false; // destroyed: a decode that lands later is dropped
  const coverFor = (img: HTMLImageElement): Cover => {
    let cover = covers.get(img.src);
    if (cover) return cover;
    const c: Cover = (cover = { bmp: null, tex: null, aspect: img.naturalWidth / img.naturalHeight });
    covers.set(img.src, c);
    fetch(img.src)
      .then((r) => r.blob())
      .then((b) => (phone() ? createImageBitmap(b, { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high' }) : createImageBitmap(b)))
      .then((b) => (gone ? b.close() : (c.bmp = b)))
      .catch(() => (c.bmp = img)); // an SVG, or no createImageBitmap: straight from the <img>
    return c;
  };
  const stopClips = () => clips.forEach((c) => c.el.paused || c.el.pause());
  const onVisibility = () => document.hidden && stopClips();

  let view: View = opts.view;
  let offset = 0;
  let target = 0;
  let prev = 0;
  let vel = 0;
  // rubber: an underdamped spring chasing the scroll speed, so the sheets flex while they move and wobble back flat
  // when they stop
  let rub = 0;
  let rubV = 0;
  let paused = false;
  let hitTick = 0;
  let ambient = false; // the Lab's ceiling: drifting on, input off (see WorkApi.ambient)
  let onScreen = true; // the Lab's ceiling can be scrolled out of sight, and then it stops rendering
  // the hover (chips, warp, label) is the card under the pointer, or else the card focused from the keyboard once it
  // has come to the front
  let hovered: Card | null = null;
  let byFocus = false; // the hover is the focused card's: no pointer to hit-test or tilt toward
  let focused: Card | null = null; // focused from the keyboard (:focus-visible)
  let introDone = false;
  // pointer, section tilt, auto-motion
  let mx = 0;
  let my = 0;
  let inside = false;
  const world3d = { x: 0, y: 0 };
  let lastT = performance.now();
  let time = 0;
  let autoHold = 0;
  let axis = ''; // the spiral's camera axis as last written to the stage (see render)
  const drawn = { lens: 0, top: 0, dark: false }; // the camera the WebGL plates were last drawn with
  // the world's perspective (lens) and top as CSS has them: re-read after a resize or a view change and while CSS
  // eases them (worldEasing counts its running transitions)
  let lens = 1500;
  let worldTop = 0;
  let worldRead = true;
  let worldEasing = 0;
  // cards per second; the spiral's strip runs back up, right to left, so the list comes to the front in its order
  const AUTO = { showcase: 0.12, spiral: -0.12, slider: 0.16 };
  const GLIDE = -60 * Math.log(1 - follow.lerp); // per second: how fast the offset closes in on its target
  // how much of the finger's way the cards go: one to one (1) threw the spiral about at a small move, most of all up and
  // down, where a plate's height is all it takes to reach the next card
  const TOUCH = { across: 0.7, upright: 0.35 };
  const TOUCH_LERP = 0.4; // takes the finger's jitter out while it is down
  const NO_TILT_BOTTOM = 120; // px: controls + nav strip, no section tilt there
  const TILT = 10; // deg, bencho.dev
  const WORLD_TILT = { x: 4, y: 6 }; // deg, whole section
  // where a plate faces the eye (angle π/2), counted in places from the middle of the ring
  const FRONT = Math.PI / 2 / 0.85;
  // the spiral opens with the first project (the newest) on the plate facing the eye
  const toStart = () => {
    offset = target = prev = view === 'spiral' ? -Math.round(FRONT) : 0;
    vel = rub = rubV = 0;
  };
  toStart();
  // every view's plate bulges like the reference's: sin(πu)·0.2 on a 1.7-wide plate, out along the normal
  const BULGE = 0.2 / 1.7;

  const zero: Pose = { x: 0, y: 60, z: -1800, ry: 0, s: 0.35, w: 280, h: 210, o: 0, curl: 0, lean: 0 };
  const cards: Card[] = Array.from(world.querySelectorAll<HTMLElement>('.card')).map((el, i) => ({
    el,
    i,
    extra: el.hasAttribute('data-repeat'),
    from: { ...zero },
    cur: { ...zero },
    blend: { v: 0 },
    w: 0,
    h: 0,
    tilt: { x: 0, y: 0, a: 0 },
    warp: 0,
    tex: null,
    aspect: 1,
    glOn: false,
    // live starts true (the CSS default) so the first frame shuts the cards out of reach
    out: { o: -1, z: -1, k: 0, tf: '', gl: [], live: true, vis: true, tex: null },
    img: el.querySelector<HTMLImageElement>('.card-face img'),
    clip: el.dataset.video ? clipFor(el.dataset.video) : null,
    glow: el.hasAttribute('data-glow'),
  }));
  const byDepth = [...cards]; // paint order, re-sorted every frame (it barely changes, so that is cheap)
  const sig: number[] = []; // scratch for a plate's draw values (render), reused so a frame allocates no arrays for it

  // ---------- layout ----------
  type Size = { w: number; h: number; gap: number; radius?: number };
  // everything that only changes with the window, measured once per resize instead of every frame
  function measure() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const mobile = vw < 768;
    // spiral: the reference's ProjectPlane, in px. Its camera sits 8 units out at fov 35° (45° under 900px wide), so a
    // unit is vh / (16·tan(fov/2)) px; .stage.is-spiral sets the matching perspective, 8 units (global.css)
    const base = vh / (16 * Math.tan(((vw < 900 ? 45 : 35) * Math.PI) / 360));
    // phones: sized by the width instead, so the front plate (1.61 × 8/6 units) fills 87% of it however tall the browser's
    // bars leave the window; on a phone held sideways 45% of the height caps it. global.css has the same two, times 8, as
    // the perspective
    const unit = mobile ? Math.min(0.405 * vw, 0.31 * vh) : base;
    // the reference's plates are 1.7 × 1 units and touch along the ring; ours are 1.61 wide, so neighbours keep a gap,
    // and 15% taller than the reference's shape
    const sw = 1.61 * unit;
    const sh = (sw / 1.7) * 1.15;
    // showcase: the spiral's landscape plates at the size they show at: its front plate sits 2 units nearer a camera 8
    // units out, so it looks 8/6 of its own size, while the showcase's front card sits at z 0. The slider uses the same
    // card in a row, one gap apart
    const w = (sw / unit) * base * (8 / 6);
    const h = (sh / unit) * base * (8 / 6);
    const size: Record<View, Size> = {
      spiral: { w: sw, h: sh, gap: 0 },
      showcase: { w, h, gap: 0, radius: mobile ? w : Math.max(w * 1.4, vw * 0.45) },
      slider: { w, h, gap: mobile ? 24 : 64 },
    };
    // the spiral's camera axis (perspective origin and world origin together, share of the height): it drops from the
    // stage's 46% so the plate facing the eye lands mid-screen. That plate sits (0.8 − 0.55·FRONT) units above the axis
    // and 2 units nearer, so it projects 8/6 as far; moving the axis moves the whole spiral without changing its shape
    const axis = 0.5 + ((0.55 * FRONT - 0.8) * unit * 8) / 6 / vh;
    // the settled front plate stands on a whole place, a touch past the angle that faces the eye, so it rests left of the
    // middle. That is the look on wide screens; on phones, where it nearly fills the width, the ring turns to centre it
    const turn = mobile ? Math.round(FRONT) * 0.85 - Math.PI / 2 : 0;
    return { vw, vh, unit, axis, turn, size };
  }
  let lay = measure();

  // only the spiral shows the repeats (see WorkStage.astro); kept per view, with each card's
  // place in it, so the render loop never filters or searches the list
  const shownIn = (v: View) => cards.filter((c) => v === 'spiral' || !c.extra);
  let vis = shownIn(view);
  let visIdx = new Map(vis.map((c, i) => [c, i]));

  // everything poseFor needs that is the same for all cards, once per frame
  interface Frame {
    vis: Card[];
    sz: Size;
    wraps: boolean;
    vh: number;
    unit: number;
    axis: number;
    turn: number;
  }
  function frameFor(v: View): Frame {
    const sz = lay.size[v];
    return { vis, sz, wraps: v === 'slider' && wrapsFor(vis.length, sz, lay.vw), vh: lay.vh, unit: lay.unit, axis: lay.axis, turn: lay.turn };
  }

  // a card's place along the ring / row. The spiral counts backwards: its strip flows left to right, so the list
  // (newest first) has to run that way too, from the plate furthest left to the one furthest right
  const place = (idx: number, v: View) => (v === 'spiral' ? -idx : idx);

  // idx: the card's place among the visible ones (-1: not shown in this view)
  function poseFor(c: Card, idx: number, v: View, f: Frame): Pose {
    const { vis, sz, wraps } = f;
    if (idx < 0) {
      const base = c.hiddenPose ?? c.cur;
      return { ...base, z: base.z - 220, s: base.s * 0.7, o: 0 };
    }
    const n = vis.length;
    if (v === 'showcase') {
      const step = 360 / Math.max(n, 3);
      // wide, airy ring (back cards stay visible)
      const R = sz.radius!;
      const rel = wrap(idx - offset, n);
      const a = rel * step;
      const rad = (a * Math.PI) / 180;
      return { x: Math.sin(rad) * R, y: 0, z: Math.cos(rad) * R - R, ry: a, s: 1, w: sz.w, h: sz.h, o: 1, curl: sz.w * BULGE, lean: 0 };
    }
    if (v === 'spiral') {
      // the reference's ProjectPlane: a plate B places from the middle of the ring sits at angle 0.85·B on a ring of
      // radius 2 and 0.5·B up the column (0.55 here: our turns sit a little further apart, so the bands never
      // cover each other), turned to face out from the axis; the whole column then leans right with height (0.1·y²
      // in view space). The seam is half the ring away from the plate facing the eye (FRONT), so a short ring still
      // spreads evenly above and below it, and the strip fades out at the top and bottom
      const u = f.unit;
      const rel = wrap(place(idx, v) - offset - FRONT, n) + FRONT;
      const a = rel * 0.85 - f.turn;
      const y = (0.8 - 0.55 * rel) * u;
      const z = Math.sin(a) * 2 * u;
      const sy = f.axis * f.vh + (y * 8) / (8 - z / u); // its centre on screen
      const room = Math.min(sy, f.vh - sy);
      return {
        x: Math.cos(a) * 2 * u + (0.1 * y * y) / u,
        y,
        z,
        ry: ((((Math.PI / 2 - a) * 180) / Math.PI) % 360 + 540) % 360 - 180,
        s: 1,
        w: sz.w,
        h: sz.h,
        o: clamp((room + 0.08 * f.vh) / (0.16 * f.vh), 0, 1),
        curl: sz.w * BULGE,
        lean: 1,
      };
    }
    // slider: infinite like avea.studio when the row is wider than the screen, otherwise clamped
    const rel = wraps ? wrap(idx - offset, n) : idx - offset;
    return { x: rel * (sz.w + sz.gap), y: 0, z: 0, ry: 0, s: 1, w: sz.w, h: sz.h, o: 1, curl: sz.w * BULGE, lean: 0 };
  }

  function wrapsFor(n: number, sz: { w: number; gap: number }, vw: number) {
    return n * (sz.w + sz.gap) > vw + sz.w * 1.2;
  }
  function sliderWraps() {
    return wrapsFor(vis.length, lay.size.slider, lay.vw);
  }
  // .is-<view> on the stage: the spiral's camera (global.css)
  function markView() {
    VIEWS.forEach((v) => stage.classList.toggle(`is-${v}`, v === view));
    worldRead = true;
  }

  // ---------- transitions ----------
  function retarget() {
    cards.forEach((c) => {
      gsap.killTweensOf(c.blend);
      c.from = { ...c.cur };
      c.hiddenPose = { ...c.cur };
      c.blend.v = 0;
      const k = visIdx.get(c);
      const order = k == null ? 0 : Math.abs(k - offset);
      gsap.to(c.blend, { v: 1, duration: dur.layout, ease: ease.inOut, delay: order * stagger.card });
    });
  }

  function setView(v: View) {
    if (v === view) return;
    if (hovered) hoverOff(hovered);
    // keep the same project in front when moving between views: track the card, the list can change
    const before = vis;
    const at = (x: number, n: number) => ((Math.round(x) % n) + n) % n;
    const front = before[at(place(Math.round(offset) + (view === 'spiral' ? Math.round(FRONT) : 0), view), before.length)];
    view = v;
    vis = shownIn(v);
    visIdx = new Map(vis.map((c, i) => [c, i]));
    markView();
    const idx = Math.max(0, vis.indexOf(front));
    offset = target = view === 'spiral' ? at(place(idx, view) - Math.round(FRONT), vis.length) : idx;
    retarget();
  }

  // also replayed when a parked stage comes back, so it starts over from the first project
  function intro(delay = 0) {
    introDone = false;
    toStart();
    cards.forEach((c, i) => {
      gsap.killTweensOf(c.blend);
      c.hiddenPose = undefined;
      c.from = { ...zero, ry: (i - 2.5) * 14 };
      c.cur = { ...c.from };
      c.blend.v = 0;
      gsap.to(c.blend, {
        v: 1,
        duration: dur.intro,
        ease: ease.out,
        delay: delay + Math.abs((visIdx.get(c) ?? -1) - (vis.length - 1) / 2) * 0.05,
        onComplete: () => (introDone = true),
      });
    });
  }

  // ---------- render ----------
  function render() {
    if (paused || (ambient && !onScreen)) {
      stopClips();
      return;
    }
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    time += dt;
    // smoothing factors were tuned at 60fps; this keeps them identical on 120Hz screens
    const k = (r: number) => 1 - Math.pow(1 - r, dt * 60);
    const frame = frameFor(view);
    // layout is read first, before this frame writes any style: the world's lens and top. They only change while CSS
    // eases them between views and after a resize, so they are read only then (a style read every frame costs a recalc)
    if (worldRead || worldEasing > 0) {
      const wcs = getComputedStyle(world);
      lens = parseFloat(wcs.perspective) || 1500;
      worldTop = parseFloat(wcs.top) || 0;
      worldRead = false;
    }
    if (parked !== lay.vw < 768) park(!parked);
    // the cards slide under a still pointer, and no pointerleave comes until it moves: every few frames make sure the
    // hovered card is still the one under it, or the hover (and with it the drift's pause and the label) would stick
    if (hovered && !byFocus && !dragging && ++hitTick % 6 === 0 && document.elementFromPoint(mx, my)?.closest('.card') !== hovered.el)
      hoverOff(hovered);
    // keyboard focus shows the same hover once the focused card is at the front (live), and drops it when it leaves
    if (!hovered || byFocus) {
      const want = focused?.out.live ? focused : null;
      if (want !== hovered) {
        if (hovered) hoverOff(hovered);
        if (want) hoverOn(want, true);
      }
    }
    const box = hovered?.el.getBoundingClientRect(); // the pointer's tilt is measured on it; a focus hover's label sits by it
    if (box && byFocus) label?.follow(box.right, box.top + box.height / 2);
    // slow endless drift until a project is hovered (showcase ring, spiral / infinite slider)
    // WCAG 2.2.2: the drift stops for anyone navigating by keyboard (focus inside the stage) and under reduced motion
    const canAuto = !reduced && introDone && !hovered && !dragging && now > autoHold && !stage.contains(document.activeElement);
    // (the spiral's strip flows top to bottom, as on the reference; a slider that fits the screen stays put)
    if (canAuto && (view !== 'slider' || frame.wraps)) target += AUTO[view] * dt;
    if (view === 'slider' && !frame.wraps) target = clamp(target, 0, Math.max(0, vis.length - 1));
    // reduced motion: the ring and the row jump straight to where they are sent (keys, focus, snap) instead of gliding
    // under a finger the cards keep close to it
    offset = reduced ? target : approach(offset, target, k(dragging ? (touch ? TOUCH_LERP : follow.lerpDrag) : follow.lerp));
    const d = offset - prev;
    prev = offset;
    vel = approach(vel, d, k(0.25));
    const plates: Plate[] = [];
    let uploaded = false; // one cover a frame (see coverFor)
    const small = lay.vw < 768; // phone
    let foremost: Card | null = null; // phone: the card at the very front
    const calm = !dragging && Math.abs(vel) < 0.01; // drifting or at rest, not swiped
    // the whole section leans toward the pointer too; the world is flat (see .stage-world), so each card carries the lean
    const wtx = inside && !reduced ? (mx / window.innerWidth) * 2 - 1 : 0;
    const wty = inside && !reduced ? (my / window.innerHeight) * 2 - 1 : 0;
    world3d.x = approach(world3d.x, wtx, k(0.06));
    world3d.y = approach(world3d.y, wty, k(0.06));
    const unit = lay.unit; // px per reference unit, for the spiral's lean and sway
    // rubber, the same in every view: the plates skew, squeeze and their middle leads their edges (the spiral
    // reference's sway) with the speed, then wobble back flat
    const rubbery = !reduced;
    const rubTo = rubbery ? clamp(vel * 12, -1, 1) : 0;
    rubV += (-(rub - rubTo) * 160 - rubV * 9) * dt;
    rub += rubV * dt;
    if (Math.abs(rub - rubTo) < 1e-4 && Math.abs(rubV) < 1e-3) {
      rub = rubTo;
      rubV = 0;
    }
    // the spiral's plates sit almost edge to edge (a 1.61-wide plate on a 1.65 chord), so there the rubber must not
    // grow their footprint: no skew and only a little extra bulge, or neighbours pile onto each other
    const packed = view === 'spiral';
    const skew = rubbery && !packed ? clamp(rub * 7, -10, 10) : 0;
    const swell = packed ? 0.3 : 1.6;
    const sway = packed ? 0.08 : 0.12; // of the plate's width; the spiral's matches the reference's capped 0.16 units
    const squeeze = rubbery ? 1 - Math.min(Math.abs(vel) * 1.4, 0.1) : 1;
    // the same speed moves the spiral's plates right on screen but the ring's and the slider's left
    const lead = view === 'spiral' ? 1 : -1;
    // showcase and spiral: only the three cards at the front (the front one and its two neighbours on the ring) take
    // hover and clicks. Counted along the ring, not by facing angle: the spiral's turns above and below hold plates
    // that face the eye too
    const ringed = view === 'showcase' || view === 'spiral';
    const front = view === 'spiral' ? FRONT : 0;
    // nothing moved (reduced motion, a settled scene): the canvas keeps its last frame
    // the dark theme's auras add light instead of tinting (a theme switch redraws a settled scene)
    const dark = document.documentElement.dataset.theme === 'dark';
    let dirty = !!sgl?.stale || lens !== drawn.lens || worldTop !== drawn.top || dark !== drawn.dark;

    for (const c of cards) {
      const idx = visIdx.get(c) ?? -1;
      const to = poseFor(c, idx, view, frame);
      const t = c.blend.v;
      const p = c.cur;
      for (const key of POSE_KEYS) p[key] = lerp(c.from[key], to[key], t);

      if (Math.abs(p.w - c.w) > 0.3 || Math.abs(p.h - c.h) > 0.3) {
        c.w = p.w;
        c.h = p.h;
        c.el.style.width = `${p.w}px`;
        c.el.style.height = `${p.h}px`;
      }
      const sk = t > 0.98 ? skew : skew * t;

      // levitation: gentle bob + sway
      const lev = reduced ? 0 : t;
      const fy = Math.sin(time * 0.9 + c.i * 1.7) * 7 * lev;
      const fz = Math.sin(time * 0.6 + c.i * 1.1) * 1.2 * lev;

      // tilt toward the pointer on the hovered card
      const tt = c.tilt;
      let gx = 0;
      let gy = 0;
      let ga = 0;
      if (hovered === c && !byFocus && box && !reduced) {
        gx = clamp(((mx - box.left) / box.width) * 2 - 1, -1, 1);
        gy = clamp(((my - box.top) / box.height) * 2 - 1, -1, 1);
        ga = 1;
      }
      tt.x = approach(tt.x, gx, k(0.14));
      tt.y = approach(tt.y, gy, k(0.14));
      tt.a = approach(tt.a, ga, k(0.14));
      // cover distortion (cappen.com/works): calm at the cursor, strong toward the far edges
      c.warp = approach(c.warp, hovered === c ? 1 : 0, k(0.12));
      const o = c.out;
      // a fully shown card snaps to exactly 1: below 1 it becomes a backdrop root and the chips stop blurring; a faded
      // out one to exactly 0, and then its transform is not even built (the views that hide the filler keep a dozen)
      const op = p.o > 0.995 ? 1 : p.o < 0.002 ? 0 : p.o;
      if (op !== o.o && (op === 0 || op === 1 || Math.abs(op - o.o) > 0.002)) {
        o.o = op;
        c.el.style.opacity = String(op);
      }

      // the cover goes through WebGL while it is curled or warped under the cursor
      const warp = reduced ? 0 : c.warp;
      if (sgl && c.img && !c.tex && c.img.complete && c.img.naturalWidth) {
        const cover = coverFor(c.img);
        if (!cover.tex && cover.bmp && !uploaded) {
          cover.tex = sgl.texture(cover.bmp);
          if ('close' in cover.bmp) cover.bmp.close();
          cover.bmp = null;
          uploaded = true;
        }
        c.tex = cover.tex;
        c.aspect = cover.aspect;
      }
      // a playing video cover replaces the still once it has a frame
      const tex = (!reduced && c.clip?.tex) || c.tex;
      if (tex !== o.tex) {
        o.tex = tex;
        dirty = true;
      }
      const glOn = !!tex && (Math.abs(p.curl) > 0.05 || warp > 0.004);
      if (glOn !== c.glOn) {
        c.glOn = glOn;
        // the CSS face turns see-through while WebGL draws the cover under it
        if (c.img) c.img.style.visibility = glOn ? 'hidden' : '';
        const face = c.img?.parentElement;
        if (face) face.style.boxShadow = glOn ? 'none' : '';
      }

      const isVis = idx >= 0;
      const facing = !ringed || (isVis && Math.abs(wrap(place(idx, view) - offset - front, vis.length)) < 1.5);
      const live = isVis && p.o > 0.3 && facing;
      if (small && live && Math.abs(wrap(place(idx, view) - offset - front, vis.length)) < 0.5) foremost = c;
      if (live !== o.live) {
        o.live = live;
        c.el.style.pointerEvents = live ? 'auto' : 'none';
        if (!live) hoverOff(c); // a hovered card that turns away drops its hover at once
      }

      if (op > 0) {
        const flipped = Math.abs((((p.ry % 360) + 540) % 360) - 180) > 90; // seen from behind: mirrored to read right
        // one matrix for both: the CSS card takes it as its transform and the WebGL plate is drawn through it. About the
        // axis (transform-origin 0 0 at the world point): the stage lean, then out to the card's centre
        const m = new DOMMatrix()
          .rotateSelf(-world3d.y * WORLD_TILT.x, 0, 0)
          .rotateSelf(0, world3d.x * WORLD_TILT.y, 0)
          .translateSelf(p.x, p.y + fy, p.z)
          .rotateSelf(0, p.ry, 0)
          .rotateSelf(0, 0, fz);
        if (tt.a > 0.002) m.translateSelf(0, 0, -14 * tt.a).rotateSelf(-tt.y * TILT * tt.a, 0, 0).rotateSelf(0, tt.x * TILT * tt.a, 0);
        m.scaleSelf(p.s * squeeze).skewXSelf(sk);
        const plateM = m.translate(-p.w / 2, -p.h / 2);
        // the CSS card carries only the chips, the focus ring and the hit area: while WebGL draws its cover and it can be
        // neither hovered nor focused it shows nothing, so its transform is left alone (most of the spiral's cards)
        if (!glOn || live || focused === c) {
          // the CSS card mirrors on its back so its chips read; the WebGL plate does not (see FRAG)
          const tf = (flipped ? m.scaleSelf(-1, 1, 1).translateSelf(-p.w / 2, -p.h / 2) : plateM).toString();
          if (tf !== o.tf) {
            o.tf = tf;
            c.el.style.transform = tf;
          }
        }
        if (glOn && p.o > 0.01) {
          // phone: only the front card's video runs, and none during a swipe (three 1600px videos uploaded at once took
          // the frame rate down); the others hold the last frame they had
          if (c.clip && (!small || (calm && c === foremost)))
            c.clip.near = Math.max(c.clip.near, hovered === c ? Infinity : p.z - Math.hypot(p.x, p.y + fy) / 2);
          const sc = p.s * squeeze;
          const mf = plateM.toFloat32Array();
          const plate: Plate = {
            tex: tex!,
            aspect: c.aspect,
            m: mf,
            w: p.w,
            h: p.h,
            z: p.z,
            // the plate bulges further and its middle leads its edges while it moves
            bend: p.curl * sc * (1 + swell * Math.abs(rub) * t),
            warpK: (p.lean * 0.1) / unit,
            // rub is capped: a key press or a fling moves the offset far faster than the reference's wheel ever does
            swirl: lead * rub * t * p.w * sc * sway,
            cy: p.y + fy,
            op: p.o,
            warp,
            u: (tt.x + 1) / 2,
            v: 1 - (tt.y + 1) / 2,
            // phone: the far half of the ring goes without its aura (each covers five times its card), fading by depth
            glow: c.glow ? (1 + 0.4 * c.warp) * (small ? clamp(p.z / unit, 0, 1) : 1) : 0,
          };
          plates.push(plate);
          // its aura's light keeps moving, so a scene with a super case in it never settles (except under reduced motion)
          if (c.glow && !reduced) dirty = true;
          // everything it is drawn with: its matrix and the rest
          sig.length = 0;
          sig.push(plate.bend, plate.warpK, plate.swirl, plate.op, warp, plate.u, plate.v, p.w, p.h);
          for (let i = 0; i < 16; i++) sig.push(mf[i]);
          if (changed(o.gl, sig)) dirty = true;
        } else if (changed(o.gl)) dirty = true;
      } else if (changed(o.gl)) dirty = true;

      // chips undo the depth scale, so they read at one size on every card (the showcase's front card, at z 0). Only
      // the cards that can be hovered show chips, so only theirs is kept current: each change restyles the chip row
      if (live) {
        const ck = Math.round(clamp((lens - p.z) / lens, 0.5, 2) * 200) / 200;
        if (ck !== o.k) {
          o.k = ck;
          c.el.style.setProperty('--chip-k', String(ck));
        }
      }
      // cards this view does not show leave the tab order and the accessibility tree
      if (isVis !== o.vis) {
        o.vis = isVis;
        c.el.tabIndex = isVis && !c.extra ? 0 : -1;
        c.el.toggleAttribute('inert', !isVis);
      }
    }

    // the CSS cards (chips and hit areas; WebGL's depth buffer sorts the covers) paint back to front. Only their order
    // is written, which changes far less often than their depth
    byDepth.sort((a, b) => a.cur.z - b.cur.z);
    byDepth.forEach((c, r) => {
      if (c.out.z !== r) {
        c.out.z = r;
        c.el.style.zIndex = String(r + 1);
      }
    });

    if (parked) labelFront(introDone && !ambient && !(dragging && dragged) && Math.abs(vel) < 0.01 ? foremost : null);

    // video covers: play the nearest ones drawn, pause the rest, take their new frames
    const cut = [...clips.values()].map((c) => c.near).sort((a, b) => b - a)[LIVE_CLIPS - 1] ?? -Infinity;
    for (const clip of clips.values()) {
      const run = clip.near > -Infinity && clip.near >= cut && !reduced && !clip.refused;
      clip.near = -Infinity;
      if (run === clip.el.paused) {
        if (run) clip.el.play().catch((e: DOMException) => e.name === 'NotAllowedError' && (clip.refused = true));
        else clip.el.pause();
      }
      if (!run || clip.el.readyState < 2) continue; // no frame yet
      if (!clip.tex) {
        clip.tex = sgl!.texture(clip.el); // drawn from the next frame on (each card's tex changes then)
        clip.fresh = false;
      } else if (clip.fresh || !rvfc) {
        sgl!.refresh(clip.tex, clip.el);
        clip.fresh = false;
        dirty = true;
      }
    }

    // the world is a 0×0 point at the axis: left 50%, top as CSS has it this frame (it eases between views)
    if (sgl && dirty) {
      sgl.draw(plates, lens, worldTop, reduced ? 0 : time, dark);
      drawn.lens = lens;
      drawn.top = worldTop;
      drawn.dark = dark;
    }

    // the spiral's camera axis sits lower than the other views' (measure: axis); CSS eases it in and out
    const nextAxis = view === 'spiral' ? `${(frame.axis * 100).toFixed(2)}%` : '';
    if (nextAxis !== axis) {
      axis = nextAxis;
      world.style.top = axis;
      worldRead = true;
    }
  }

  // ---------- input ----------
  let dragging = false;
  let dragged = false;
  let touch = false; // the drag is a finger's
  let pointer = -1;
  let startX = 0;
  let startY = 0;
  let startTarget = 0;
  let upright = false; // the finger runs up or down the spiral, not across it
  let trail: { t: number; at: number }[] = []; // where the finger had the cards over its last moments, for the fling
  let idle: number | undefined;

  const spacing = () => {
    const sz = lay.size[view];
    return view === 'slider' ? sz.w + sz.gap : sz.w * 0.95;
  };
  // cards per px of finger: one to one, the front card under it, times TOUCH in the spiral. Across, every view; up and down, the spiral's column. The
  // spiral's cards come down and to the right as the offset grows, the ring's and the row's go left
  const perPx = () => {
    if (view === 'spiral') return ((upright ? TOUCH.upright : TOUCH.across) * 6) / (8 * lay.unit * (upright ? 0.55 : 0.85 * 2));
    const sz = lay.size[view];
    return -1 / (view === 'slider' ? sz.w + sz.gap : (sz.radius! * 2 * Math.PI) / Math.max(vis.length, 3));
  };
  const snap = (ms = 140) => {
    clearTimeout(idle);
    idle = window.setTimeout(() => (target = Math.round(target)), ms);
  };

  const onWheel = (e: WheelEvent) => {
    if (paused || ambient) return;
    e.preventDefault();
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    target += delta * 0.0016;
    autoHold = performance.now() + 2500;
    snap();
  };
  const onDown = (e: PointerEvent) => {
    if (paused || ambient || e.button !== 0 || !e.isPrimary) return;
    dragging = true;
    dragged = false;
    touch = e.pointerType === 'touch';
    pointer = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    if (touch) {
      clearTimeout(idle);
      target = offset; // a finger catches cards that are still gliding
      trail = [];
    }
    startTarget = target;
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== pointer) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!dragged && (Math.abs(dx) > 6 || (touch && view === 'spiral' && Math.abs(dy) > 6))) {
      dragged = true;
      stage.classList.add('is-dragging');
      if (touch) {
        // the drag starts here, not where the finger landed, or the cards would jump by the slack
        upright = view === 'spiral' && Math.abs(dy) > Math.abs(dx);
        startX = e.clientX;
        startY = e.clientY;
        trail = [{ t: e.timeStamp, at: target }];
        return;
      }
    }
    if (!dragged) return;
    if (!touch) {
      target = startTarget - dx / spacing();
      return;
    }
    target = startTarget + (upright ? dy : dx) * perPx();
    trail.push({ t: e.timeStamp, at: target });
    while (trail.length > 2 && e.timeStamp - trail[0].t > 80) trail.shift();
  };
  const onUp = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== pointer) return;
    dragging = false;
    autoHold = performance.now() + 2500;
    stage.classList.remove('is-dragging');
    if (!touch) {
      target = Math.round(target - vel * 6);
      return;
    }
    // the fling: the glide (follow.lerp) starts at the finger's speed when it has v / GLIDE to go. A flick always gets to
    // the next card; a finger that stopped before it lifted lets go of them where they are
    const first = trail[0];
    const last = trail[trail.length - 1];
    const v = dragged && last && last.t > first.t && e.timeStamp - last.t < 60 ? ((last.at - first.at) / (last.t - first.t)) * 1000 : 0;
    const end = target + clamp(v / GLIDE, -2, 2);
    target = Math.abs(v) < 0.8 ? Math.round(end) : v > 0 ? Math.ceil(end) : Math.floor(end);
  };
  const onClick = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('.card');
    if (!a) return;
    e.preventDefault();
    if (dragged) {
      dragged = false;
      return;
    }
    if (e.metaKey || e.ctrlKey) {
      window.open((a as HTMLAnchorElement).href, '_blank');
      return;
    }
    opts.onOpen(a.dataset.case!);
  };
  const onKey = (e: KeyboardEvent) => {
    if (paused || ambient || e.altKey || e.metaKey || e.ctrlKey) return;
    if (isTyping(e)) return;
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    autoHold = performance.now() + 2500;
    // on a card focused from the keyboard the arrows move the focus to its neighbour, which then comes to the front
    if (focused) {
      const order = vis.filter((c) => !c.extra);
      order[(order.indexOf(focused) + step + order.length) % order.length]?.el.focus({ preventScroll: true });
    } else target = Math.round(target) + step;
  };

  // every view: the hovered project's label (pacomepertant.com), dressed and moving like the Services hover box
  // (motion.ts hoverLabel), its middle level with the pointer and the case's task typed in live
  const labelEl = stage.parentElement?.querySelector<HTMLElement>('[data-spiral-tag]') ?? null;
  const label = labelEl ? hoverLabel(labelEl, (y, h) => y - h / 2) : null;
  const tagType = labelEl ? typer(labelEl.querySelector<HTMLElement>('[data-tag-typed]')!) : null;
  // phones have no hover: the label is parked above the nav (global.css .is-parked) and tells about the card at the
  // front whenever the spiral is not being swiped; a tap on it opens that case
  let parked = false;
  const park = (p: boolean) => {
    parked = p;
    if (!labelEl || !label) return;
    label.hide();
    labelEl.classList.toggle('is-parked', p);
    if (p) label.dock();
  };
  const labelFront = (c: Card | null) => {
    if (!label || !labelEl) return;
    if (!c) {
      if (label.on) label.hide();
      return;
    }
    if (label.on && labelEl.dataset.case === c.el.dataset.case) return;
    labelEl.dataset.case = c.el.dataset.case;
    tagType!.write(c.el.dataset.task ?? '');
    label.show();
  };
  // x, y: where it shows up, if it shows up from nothing
  const labelOn = (c: Card, x: number, y: number) => {
    if (!label || !labelEl || parked) return;
    if (labelEl.dataset.case !== c.el.dataset.case || !label.on) tagType!.write(c.el.dataset.task ?? '');
    labelEl.dataset.case = c.el.dataset.case;
    if (label.gone) label.follow(x, y, true);
    label.show();
  };

  const hoverOn = (c: Card, keys: boolean) => {
    if (ambient) return;
    if (hovered && hovered !== c) hoverOff(hovered);
    hovered = c;
    byFocus = keys;
    c.el.classList.add('is-hover');
    // the pointer's label sits by the pointer, a focused card's beside the card
    const r = keys ? c.el.getBoundingClientRect() : null;
    labelOn(c, r ? r.right : mx, r ? r.top + r.height / 2 : my);
  };
  const hoverOff = (c: Card) => {
    if (hovered !== c) return;
    hovered = null;
    byFocus = false;
    autoHold = performance.now() + 600;
    c.el.classList.remove('is-hover');
    if (!parked) label?.hide();
  };
  // where the offset has to be for the idx-th visible card to stand in front, the shortest way round
  const toFront = (idx: number) => {
    const base = Math.round(target);
    // the spiral's plate facing the eye sits FRONT places on: two, at rest
    const front = view === 'spiral' ? Math.round(FRONT) : 0;
    return base + (view === 'slider' && !sliderWraps() ? idx - base : wrap(place(idx, view) - front - base, vis.length));
  };
  // every listener goes through one signal, so destroy drops them all at once
  const ac = new AbortController();
  const on = { signal: ac.signal };
  cards.forEach((c) => {
    // touch has no hover: a tap just opens the case (no tilt, WebGL warp or label)
    const enter = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || dragging) return;
      // pointerenter comes before the pointermove that would update these: the label shows up at the pointer
      mx = e.clientX;
      my = e.clientY;
      hoverOn(c, false);
    };
    const leave = () => hoverOff(c);
    // tabbing to a card brings it to the front of the ring / row; render shows its hover once it is there
    const onFocus = () => {
      if (!c.el.matches(':focus-visible')) return;
      focused = c;
      const idx = visIdx.get(c) ?? -1;
      if (!paused && idx >= 0) {
        target = toFront(idx);
        autoHold = performance.now() + 2500;
      }
    };
    const onBlur = () => {
      if (focused === c) focused = null;
    };
    c.el.addEventListener('pointerenter', enter, on);
    c.el.addEventListener('pointerleave', leave, on);
    c.el.addEventListener('focus', onFocus, on);
    c.el.addEventListener('blur', onBlur, on);
  });

  // the pointer: the stage's lean, the hovered card's tilt, the label riding it, and a drag
  const onPointer = (e: PointerEvent) => {
    mx = e.clientX;
    my = e.clientY;
    inside = !ambient && e.pointerType !== 'touch' && my < window.innerHeight - NO_TILT_BOTTOM;
    if (hovered && !byFocus) label?.follow(mx, my);
    onMove(e);
  };
  const onOut = () => (inside = false);
  const onResize = () => {
    lay = measure();
    worldRead = true;
  };
  const onWorldRun = (e: TransitionEvent) => {
    if (e.target === world) worldEasing++;
  };
  const onWorldEnd = (e: TransitionEvent) => {
    if (e.target !== world) return;
    worldEasing = Math.max(0, worldEasing - 1);
    worldRead = true;
  };
  // parked (the Lab's ceiling, or off the page while you are on About or Services): whether any of it is on screen
  const seen = new IntersectionObserver((es) => (onScreen = es[es.length - 1].isIntersecting));
  window.addEventListener('pointermove', onPointer, on);
  document.documentElement.addEventListener('pointerleave', onOut, on);
  stage.addEventListener('wheel', onWheel, { passive: false, signal: ac.signal });
  stage.addEventListener('pointerdown', onDown, on);
  labelEl?.addEventListener('pointerdown', onDown, on); // a swipe may start on the parked label too
  labelEl?.addEventListener('click', () => {
    if (parked && !dragged && !paused && !ambient && labelEl.dataset.case) opts.onOpen(labelEl.dataset.case);
  }, on);
  window.addEventListener('pointerup', onUp, on);
  window.addEventListener('pointercancel', onUp, on);
  stage.addEventListener('click', onClick, on);
  window.addEventListener('keydown', onKey, on);
  window.addEventListener('resize', onResize, on);
  document.addEventListener('visibilitychange', onVisibility, on);
  world.addEventListener('transitionrun', onWorldRun, on);
  world.addEventListener('transitionend', onWorldEnd, on);
  world.addEventListener('transitioncancel', onWorldEnd, on);

  markView();
  gsap.ticker.add(render);

  return {
    setView,
    intro,
    pause(p) {
      paused = p;
      if (p && hovered) hoverOff(hovered);
    },
    front(slug) {
      const idx = vis.findIndex((c) => !c.extra && c.el.dataset.case === slug);
      if (idx < 0) return;
      clearTimeout(idle);
      offset = target = prev = toFront(idx);
      vel = rub = rubV = 0;
      autoHold = performance.now() + 2500;
    },
    ambient(on) {
      ambient = on;
      worldRead = true; // the stage moves between the page and the Lab's ceiling, or leaves the page for a while
      worldEasing = 0; // off the page its transitions end without an event
      if (on) {
        if (hovered) hoverOff(hovered);
        if (parked) labelFront(null);
        focused = null;
        inside = false;
        seen.observe(root);
      } else {
        seen.disconnect();
        onScreen = true;
      }
    },
    get lost() {
      return !!sgl?.lost;
    },
    destroy() {
      gone = true;
      covers.forEach((c) => c.bmp && 'close' in c.bmp && c.bmp.close());
      gsap.ticker.remove(render);
      clearTimeout(idle);
      seen.disconnect();
      cards.forEach((c) => gsap.killTweensOf(c.blend));
      clips.forEach((c) => {
        c.el.pause();
        c.el.removeAttribute('src');
        c.el.load(); // drops its buffers
        c.el.remove();
      });
      sgl?.dispose();
      ac.abort();
      tagType?.kill();
      label?.kill();
    },
  };
}
