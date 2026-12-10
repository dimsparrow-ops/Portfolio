// Ademrius Approach frame: the patient's Medical card on a tablet held in two hands, in the same scene as the WFV
// Job Functions shot (../../wfv-craft/scenes/tablet.png, the green-screen tablet in two dark hands), the grey wall swapped
// for the case boards' background (orange glow top-left, teal bottom-right).
// 1. the UI (../boards/plates/screen-medcard.svg = Figma 2253:3045) is rasterised at 3× and put into the green screen by
//    ../../wfv-craft/compose.mjs (perspective from the screen's four edges);
// 2. the wall is matted out: a rough flood from the frame's border through light bluish-grey gives the wall's smooth shading,
//    a second flood goes only through pixels that match that shading; the hands, the tablet (with its light side rim) and
//    the screen are what it can't reach; the edge is smoothed and antialiased;
// 3. green spill on the bezel and fingers is pulled back, and the result goes over the case background.
// Run from the project root: node mockups/ademrius/tablet/render.mjs [--publish]  → tablet.png (3000×2250), medcard.webp
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
const D = 'mockups/ademrius/tablet', SCENE = 'mockups/wfv-craft/scenes/tablet.png', W = 3000, H = 2250;
await sharp('mockups/ademrius/boards/plates/screen-medcard.svg', { density: 216 }).png().toFile(`${D}/ui.png`);
execFileSync('node', ['mockups/wfv-craft/compose.mjs', SCENE, `${D}/ui.png`, `${D}/composed.png`, '--w', String(W), '--full', '1'], { stdio: 'inherit' });
const img = await sharp(`${D}/composed.png`).removeAlpha().raw().toBuffer();
// the screen = where the scene was green (same upscale as compose.mjs), grown a little
const sc = await sharp(SCENE).resize(W, H, { kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();
const scr = new Uint8Array(W * H);
for (let p = 0; p < W * H; p++) scr[p] = sc[p * 3 + 1] - Math.max(sc[p * 3], sc[p * 3 + 2]) > 60 ? 1 : 0;
const grow = (m, r) => { const o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x])
  for (let dy = -r; dy <= r; dy += r) for (let dx = -r; dx <= r; dx += r) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H) o[yy * W + xx] = 1; } return o; };
const scr3 = grow(grow(scr, 2), 2);
const lum = p => 0.3 * img[p * 3] + 0.59 * img[p * 3 + 1] + 0.11 * img[p * 3 + 2];
// 2. wall: flood from the border
const wall = new Uint8Array(W * H), st = [];
const isWall = p => !scr3[p] && lum(p) > 50 && img[p * 3 + 2] >= img[p * 3] - 2;
for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
while (st.length) { const p = st.pop(); if (wall[p] || !isWall(p)) continue; wall[p] = 1; const x = p % W;
  if (x > 0) st.push(p - 1); if (x < W - 1) st.push(p + 1); if (p >= W) st.push(p - W); if (p < W * (H - 1)) st.push(p + W); }
// that rough wall eats the tablet's light side rim and the hands' lit edges, so measure the wall instead: its smooth colour
// field (the rough wall averaged over a wide window), then flood again through only what matches it
const blur1 = async (buf, sigma) => sharp(buf, { raw: { width: W, height: H, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer();
const L8 = Buffer.alloc(W * H), w8 = Buffer.alloc(W * H);
for (let p = 0; p < W * H; p++) { L8[p] = lum(p); w8[p] = wall[p] ? 255 : 0; }
const wm = Buffer.from(L8.map((v, p) => wall[p] ? v : 0));
const [num, den] = [await blur1(wm, 60), await blur1(w8, 60)];
const wall2 = new Uint8Array(W * H);
const fits = p => !scr3[p] && den[p] > 8 && Math.abs(L8[p] - num[p] * 255 / den[p]) < 16;
for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
while (st.length) { const p = st.pop(); if (wall2[p] || !fits(p)) continue; wall2[p] = 1; const x = p % W;
  if (x > 0) st.push(p - 1); if (x < W - 1) st.push(p + 1); if (p >= W) st.push(p - W); if (p < W * (H - 1)) st.push(p + W); }
// the edge: the flood's own boundary wobbles pixel by pixel, so it only gives a smooth core (blur, re-threshold, pulled in 2px);
// along the outline the photo's own antialiasing decides: how far each pixel sits between the dark bezel / hand and the
// wall's shading there
const hard = Buffer.from(wall2.map(v => v ? 0 : 255));
const sm = await blur1(hard, 5);
const core = await blur1(Buffer.from(sm.map(v => v > 127 ? 255 : 0)), 2);           // > 230 = 2px inside the smoothed outline
const band = await blur1(hard, 4);                                                    // > 0 = within ~8px of the outline
const fgA = Buffer.alloc(W * H);
for (let p = 0; p < W * H; p++) {
  if (core[p] > 230) { fgA[p] = 255; continue; }
  if (band[p] < 4) { fgA[p] = 0; continue; }
  const lw = den[p] > 8 ? num[p] * 255 / den[p] : 120, t = (lw - L8[p]) / Math.max(20, lw - 14);
  fgA[p] = Math.round(255 * Math.max(0, Math.min(1, t * 1.15)));
}
const ss = (e0, e1, v) => { const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
// case background, as the CSS of the other Ademrius frames at 3000 wide
const bgAt = (x, y) => { let c = [0xf1, 0xf0, 0xee];
  for (const [cx, cy, rx, ry, col, a0] of [[60, 0, 1950, 1350, [250, 186, 132], 0.62], [W, H, 1800, 1290, [128, 205, 218], 0.55]]) {
    const t = Math.hypot((x - cx) / rx, (y - cy) / ry), a = a0 * Math.max(0, 1 - t / 0.7); c = c.map((v, i) => v + (col[i] - v) * a); }
  return c; };
const out = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const p = y * W + x, i = p * 3; let r = img[i], g = img[i + 1], b = img[i + 2];
  if (!scr3[p]) g = Math.min(g, Math.max(r, b) + 3);                       // 3. green spill off
  if (!scr3[p] && core[p] <= 230) { r = Math.min(r, 34); g = Math.min(g, 34); b = Math.min(b, 36); }   // the outline's own pixels carry the old wall's light: keep them dark
  const a = scr3[p] ? 0 : 1 - fgA[p] / 255;                                  // wall share
  const bg = bgAt(x, y);
  out[i] = r + (bg[0] - r) * a; out[i + 1] = g + (bg[1] - g) * a; out[i + 2] = b + (bg[2] - b) * a;
}
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).png().toFile(`${D}/tablet.png`);
if (process.argv.includes('--publish')) await sharp(`${D}/tablet.png`).webp({ quality: 92 }).toFile('public/work/ademrius/medcard.webp');
console.log('rendered');
