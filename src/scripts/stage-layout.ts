/**
 * Where every card of the Work stage stands in each view. Pure numbers, no DOM: work.ts eases the cards between these
 * poses, stage-gl.ts draws them.
 */
export const VIEWS = ['spiral', 'showcase', 'slider'] as const;
export type View = (typeof VIEWS)[number];

// curl: how far the card's middle bulges out along its normal (px); lean: how much of the spiral's column lean and sway applies
export type Pose = { x: number; y: number; z: number; ry: number; s: number; w: number; h: number; o: number; curl: number; lean: number };
export const POSE_KEYS = ['x', 'y', 'z', 'ry', 's', 'w', 'h', 'o', 'curl', 'lean'] as const;

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const wrap = (v: number, n: number) => v - n * Math.round(v / n);

const STEP = 0.85; // rad between the spiral's plates along the ring
const RISE = 0.55; // units between them up the column (the reference has 0.5: our turns sit a little further apart)
/** Where a spiral plate faces the eye (angle π/2), counted in places from the middle of the ring; REST: at rest, on a whole place. */
export const FRONT = Math.PI / 2 / STEP;
export const REST = Math.round(FRONT);
// every view's plate bulges like the reference's: sin(πu)·0.2 on a 1.7-wide plate, out along the normal
const BULGE = 0.2 / 1.7;

type Size = { w: number; h: number; gap: number; radius: number };
export interface Layout {
  vw: number;
  vh: number;
  mobile: boolean;
  unit: number; // px per unit of the spiral's reference
  axis: number; // the spiral's camera axis, share of the height
  turn: number; // rad the spiral's ring is turned by
  size: Record<View, Size>;
}

/** Everything that only changes with the window, measured once per resize instead of every frame. */
export function measure(): Layout {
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
    spiral: { w: sw, h: sh, gap: 0, radius: 0 },
    showcase: { w, h, gap: 0, radius: mobile ? w : Math.max(w * 1.4, vw * 0.45) },
    slider: { w, h, gap: mobile ? 24 : 64, radius: 0 },
  };
  // the spiral's camera axis (perspective origin and world origin together, share of the height): it drops from the
  // stage's 46% so the plate facing the eye lands mid-screen. That plate sits (0.8 − RISE·FRONT) units above the axis
  // and 2 units nearer, so it projects 8/6 as far; moving the axis moves the whole spiral without changing its shape
  const axis = 0.5 + ((RISE * FRONT - 0.8) * unit * 8) / 6 / vh;
  // the settled front plate stands on a whole place, a touch past the angle that faces the eye, so it rests left of the
  // middle. That is the look on wide screens; on phones, where it nearly fills the width, the ring turns to centre it
  const turn = mobile ? REST * STEP - Math.PI / 2 : 0;
  return { vw, vh, mobile, unit, axis, turn, size };
}

/**
 * A card's place along the ring / row. The spiral counts backwards: its strip flows left to right, so the list
 * (newest first) has to run that way too, from the plate furthest left to the one furthest right.
 */
export const place = (idx: number, v: View) => (v === 'spiral' ? -idx : idx);

/** Whether a row of n slider cards is wider than the screen, so it runs round without end. */
export const rowWraps = (n: number, { size: { slider }, vw }: Layout) => n * (slider.w + slider.gap) > vw + slider.w * 1.2;

/** Where the idx-th of n cards stands with the stage scrolled to `offset`; wraps: the slider's row runs round (rowWraps). */
export function poseFor(idx: number, n: number, v: View, offset: number, lay: Layout, wraps: boolean): Pose {
  const sz = lay.size[v];
  const flat: Pose = { x: 0, y: 0, z: 0, ry: 0, s: 1, w: sz.w, h: sz.h, o: 1, curl: sz.w * BULGE, lean: 0 };
  if (v === 'showcase') {
    // wide, airy ring (back cards stay visible)
    const a = wrap(idx - offset, n) * (360 / Math.max(n, 3));
    const rad = (a * Math.PI) / 180;
    return { ...flat, x: Math.sin(rad) * sz.radius, z: Math.cos(rad) * sz.radius - sz.radius, ry: a };
  }
  if (v === 'spiral') {
    // the reference's ProjectPlane: a plate B places from the middle of the ring sits at angle STEP·B on a ring of
    // radius 2 and RISE·B up the column, turned to face out from the axis; the whole column then leans right with
    // height (0.1·y² in view space). The seam is half the ring away from the plate facing the eye (FRONT), so a short
    // ring still spreads evenly above and below it, and the strip fades out at the top and bottom
    const u = lay.unit;
    const rel = wrap(place(idx, v) - offset - FRONT, n) + FRONT;
    const a = rel * STEP - lay.turn;
    const y = (0.8 - RISE * rel) * u;
    const z = Math.sin(a) * 2 * u;
    const sy = lay.axis * lay.vh + (y * 8) / (8 - z / u); // its centre on screen
    const room = Math.min(sy, lay.vh - sy);
    return {
      ...flat,
      x: Math.cos(a) * 2 * u + (0.1 * y * y) / u,
      y,
      z,
      ry: ((((Math.PI / 2 - a) * 180) / Math.PI) % 360 + 540) % 360 - 180,
      o: clamp((room + 0.08 * lay.vh) / (0.16 * lay.vh), 0, 1),
      lean: 1,
    };
  }
  // slider: infinite like avea.studio when the row is wider than the screen, otherwise clamped
  return { ...flat, x: (wraps ? wrap(idx - offset, n) : idx - offset) * (sz.w + sz.gap) };
}

/**
 * Cards per px of a finger's way: one to one, the front card under it, times `touch` in the spiral. Across in every
 * view, up and down (`upright`) along the spiral's column. The spiral's cards come down and to the right as the offset
 * grows, the ring's and the row's go left.
 */
export function perPx(v: View, n: number, lay: Layout, upright: boolean, touch: { across: number; upright: number }) {
  if (v === 'spiral') return ((upright ? touch.upright : touch.across) * 6) / (8 * lay.unit * (upright ? RISE : STEP * 2));
  const sz = lay.size[v];
  return -1 / (v === 'slider' ? sz.w + sz.gap : (sz.radius * 2 * Math.PI) / Math.max(n, 3));
}
