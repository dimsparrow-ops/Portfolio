// Trace the two foreground people (and the hand on the mouse) out of Dim's reference mockup into an alpha mask.
// Only the outline is kept: the layer is filled with a flat near-black, the photo's pixels are not used.
// Run from the project root: node mockups/ademrius/hero/mask.mjs <reference 2000×1500 image>
// Writes plates/people.png (RGBA, the scene's own fill + traced alpha).
import sharp from 'sharp';

const src = process.argv[2];
if (!src) throw new Error('usage: node mask.mjs <reference.webp>');
const { data: L, info } = await sharp(src).resize(2000, 1500).greyscale().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, at = (x, y) => L[y * W + x];

// where each person may be: the reference's monitor, stand and desk are as dark as the people, so the fill is fenced in
const leftRegion = (x, y) =>
  x < 238 ||                                         // hair, face and shoulder left of the monitor
  (y >= 700 && y < 1040 && x < 480) ||               // shoulder over the screen
  (y >= 1040 && y < 1150 && x < 452) ||              // past the monitor's bottom bezel
  (y >= 1150 && y < 1382 && x < 870 && (x < 470 || y < 1336 || (x < 790 - (y - 1336) * .6 && at(x, y) < 20)) && (x < 818 || at(x, y) < 14)) ||   // arm and palm down onto the desk top (lit desk and mouse stay out); the stand's neck is a shade lighter
  (y >= 1352 && x < 470 + (y - 1352) * .15);         // arm below the desk edge
const rightRegion = (x, y) => y >= 700 && x >= 1640 && (y < 1300 || x >= 1750 - (y - 1300) * .2);   // fenced off the desk along the shoulder's own slant
const DARK = 45;                                      // flood threshold
const seen = new Uint8Array(W * H), mask = new Float32Array(W * H);
function flood(seeds, region) {
  const st = [];
  for (const [x, y] of seeds) st.push(y * W + x);
  while (st.length) {
    const i = st.pop(); if (seen[i]) continue;
    const x = i % W, y = (i / W) | 0;
    if (at(x, y) >= DARK || !region(x, y)) continue;
    seen[i] = 1;
    const l = at(x, y); mask[i] = l <= 14 ? 1 : (DARK - l) / (DARK - 14);
    if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (y > 0) st.push(i - W); if (y < H - 1) st.push(i + W);
  }
}
flood([[10, 300], [200, 900], [10, 1490], [650, 1260]], leftRegion);
flood([[1990, 1200], [1990, 1490]], rightRegion);

// opening (erode, then dilate) drops screen text the shoulder happens to touch
function minmax(a, r, fn) {
  const t = new Float32Array(W * H), o = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = a[y * W + x]; for (let d = -r; d <= r; d++) { const xx = x + d; if (xx >= 0 && xx < W) v = fn(v, a[y * W + xx]); } t[y * W + x] = v; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = t[y * W + x]; for (let d = -r; d <= r; d++) { const yy = y + d; if (yy >= 0 && yy < H) v = fn(v, t[yy * W + x]); } o[y * W + x] = v; }
  return o;
}
// edges and fine detail (curls, fingers) come from the soft trace; the bodies' inside is made solid,
// so the cloth folds of the photo don't show through
const soft = mask.map(v => Math.min(1, v * 1.25));
const hard = mask.map(v => v > .2 ? 1 : 0);
const closed = minmax(minmax(hard, 6, Math.max), 6, Math.min);
const keep = minmax(minmax(minmax(closed, 4, Math.min), 4, Math.max), 3, Math.max);        // opening drops screen text the shoulder touches
const keepR = minmax(minmax(minmax(closed, 12, Math.min), 12, Math.max), 3, Math.max);     // the right shoulder: open harder to drop a desk sliver
// outlines without fine detail are smoothed (blur, then threshold), so the photo's rim light doesn't fray them
const smooth = await (async () => {
  const b = Buffer.alloc(W * H); for (let i = 0; i < W * H; i++) b[i] = closed[i] * 255;
  const { data } = await sharp(b, { raw: { width: W, height: H, channels: 1 } }).blur(5).extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  return Float32Array.from(data, v => v > 127 ? 1 : 0);
})();
const core = minmax(closed, 10, Math.min);                                                // 10px inside the outline
const curls = (x, y) => x < 200 && y < 230;

const out = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) {
  const x = i % W, y = (i / W) | 0;
  if (!(x > 1500 ? keepR[i] : keep[i])) continue;
  // curls keep the soft trace; everything else, the hand included, is a smooth solid outline (the scene draws the mouse rim between the fingers)
  const a = curls(x, y) ? Math.max(soft[i], core[i]) : smooth[i];
  let c = [7, 7, 8];
  if (x > 520 && x < 900 && y > 1150 && y < 1385) {
    // the hand is backlit skin, not a hole: a dark warm brown, a touch lighter on the knuckles and fingers
    const t = Math.min(1, Math.max(0, (x - 520) / 300)) * Math.min(1, Math.max(0, (1385 - y) / 90));
    c = [7 + 16 * t, 7 + 11 * t, 8 + 9 * t].map(Math.round);
  }
  out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = Math.round(a * 255);
}
const raw = { raw: { width: W, height: H, channels: 4 } };
// a touch of defocus, as in the reference
await sharp(out, raw).blur(1.8).png().toFile(new URL('plates/people.png', import.meta.url).pathname);
console.log('people.png written');
