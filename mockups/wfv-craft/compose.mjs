// Put a UI screenshot into a green-screen device scene, with real perspective.
// node mockups/wfv-craft/compose.mjs <scene.png> <ui.png> <out.png> [options]
//   --w 2400        output width (scene is upscaled with lanczos + a light unsharp mask)
//   --edges tlrb    which screen edges to trust (default: all found). Leave out edges that run off the frame
//                   or are hidden (t=top, l=left, r=right, b=bottom).
//   --fill 0.7      screen cropped on the right: share of the UI width visible along the top edge
//   --aspect 2.17   screen cropped at the bottom: screen height / width (phone ≈ 2.17)
//   --full 1        all edges found: the screen's true aspect equals the UI's, show the whole UI
//   --padx 0        widen the UI by repeating its edge columns (to fit a taller UI on a phone)
// Perspective: with top+bottom the horizontal lines meet at their vanishing point; with left+right the
// vertical ones do; a missing edge is placed through that vanishing point, so the UI never shears.
// Anything not green (hands, bezels, people) stays in front of the UI.
import { createRequire } from 'node:module';
const sharp = createRequire('/Users/dimsi/Documents/Portofino/package.json')('sharp');

const [,, scenePath, uiPath, outPath, ...rest] = process.argv;
const opt = {}; for (let i = 0; i < rest.length; i += 2) opt[rest[i].slice(2)] = rest[i + 1];
const OUTW = +(opt.w || 2400);
const meta = await sharp(scenePath).metadata();
const OUTH = Math.round(meta.height * OUTW / meta.width);
const sc = await sharp(scenePath).resize(OUTW, OUTH, { kernel: 'lanczos3' }).sharpen({ sigma: 1.1, m1: 0.6, m2: 1.4 }).removeAlpha().raw().toBuffer();
const W = OUTW, H = OUTH;
const iso = +(opt.iso || 0.85);
// --greybg 1: neutral grey surroundings (the screen's green key is left alone)
if (opt.greybg) for (let i = 0; i < W * H * 3; i += 3) { const r = sc[i], g = sc[i + 1], b = sc[i + 2]; if (g - Math.max(r, b) > 40) continue;
  const l = Math.round(0.3 * r + 0.59 * g + 0.11 * b); sc[i] = sc[i + 1] = sc[i + 2] = l; }
// --darkskin 0.3: hands go to a soft near-silhouette (like the Job Functions tablet shot)
if (opt.darkskin) {
  const k0 = +opt.darkskin, m = new Float32Array(W * H);
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  for (let p = 0, i = 0; p < W * H; p++, i += 3) { const r = sc[i], g = sc[i + 1], b = sc[i + 2];
    m[p] = (g - Math.max(r, b) > 40) ? 0 : cl((r - b - 18) / 40) * cl((r - g - 2) / 14); }
  // feather the mask (two box-blur passes) so edges and hair-thin gaps blend
  const tmp = new Float32Array(W * H), R = 3;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < H; y++) { let s = 0; for (let x = -R; x <= R; x++) s += m[y * W + Math.min(W - 1, Math.max(0, x))];
      for (let x = 0; x < W; x++) { tmp[y * W + x] = s / (2 * R + 1); s += m[y * W + Math.min(W - 1, x + R + 1)] - m[y * W + Math.max(0, x - R)]; } }
    for (let x = 0; x < W; x++) { let s = 0; for (let y = -R; y <= R; y++) s += tmp[Math.min(H - 1, Math.max(0, y)) * W + x];
      for (let y = 0; y < H; y++) { m[y * W + x] = s / (2 * R + 1); s += tmp[Math.min(H - 1, y + R + 1) * W + x] - tmp[Math.max(0, y - R) * W + x]; } }
  }
  for (let p = 0, i = 0; p < W * H; p++, i += 3) { const a = Math.min(1, m[p] * 2.6); if (a <= 0.01) continue;
    const r = sc[i], g = sc[i + 1], b = sc[i + 2], l = 0.3 * r + 0.59 * g + 0.11 * b;
    for (let c = 0; c < 3; c++) { const v = sc[i + c]; const desat = v + (l - v) * 0.8; const lift = Math.pow(desat / 255, 0.8) * 255; sc[i + c] = Math.round(v + (lift * k0 - v) * a); } }
}
const key = i => sc[i + 1] - Math.max(sc[i], sc[i + 2]);
const isG = (x, y) => key((y * W + x) * 3) > 90;

const L = [], R = [], T = [], B = [];
for (let y = 0; y < H; y++) { let a = -1, b = -1; for (let x = 0; x < W; x++) if (isG(x, y)) { if (a < 0) a = x; b = x; }
  if (a > 2) L.push([a, y]); if (b >= 0 && b < W - 3) R.push([b, y]); }
for (let x = 0; x < W; x++) { let a = -1, b = -1; for (let y = 0; y < H; y++) if (isG(x, y)) { if (a < 0) a = y; b = y; }
  if (a > 2) T.push([x, a]); if (b >= 0 && b < H - 3) B.push([x, b]); }

function fit(pts, minInliers) {
  if (pts.length < minInliers) return null;
  let best = null, bestN = 0;
  for (let it = 0; it < 800; it++) {
    const a = pts[(Math.random() * pts.length) | 0], b = pts[(Math.random() * pts.length) | 0];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); if (len < 60) continue;
    const nx = -dy / len, ny = dx / len; let n = 0;
    for (const q of pts) if (Math.abs((q[0] - a[0]) * nx + (q[1] - a[1]) * ny) < 1.5) n++;
    if (n > bestN) { bestN = n; best = { a, nx, ny }; }
  }
  if (!best || bestN < minInliers) return null;
  const inl = pts.filter(q => Math.abs((q[0] - best.a[0]) * best.nx + (q[1] - best.a[1]) * best.ny) < 1.5);
  const mx = inl.reduce((s, q) => s + q[0], 0) / inl.length, my = inl.reduce((s, q) => s + q[1], 0) / inl.length;
  let sxx = 0, sxy = 0, syy = 0; for (const q of inl) { const u = q[0] - mx, v = q[1] - my; sxx += u * u; sxy += u * v; syy += v * v; }
  const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  return { p: [mx, my], d: [Math.cos(ang), Math.sin(ang)], n: inl.length };
}
const use = opt.edges || 'tlrb', MIN = 150;
const top = use.includes('t') ? fit(T, MIN) : null, left = use.includes('l') ? fit(L, MIN) : null;
const right = use.includes('r') ? fit(R, MIN) : null, bottom = use.includes('b') ? fit(B, MIN) : null;
if (!top || !left) throw new Error('need the top and left screen edges');
const meet = (l1, l2) => { const [x1, y1] = l1.p, [dx1, dy1] = l1.d, [x2, y2] = l2.p, [dx2, dy2] = l2.d;
  const den = dx1 * dy2 - dy1 * dx2; const t = ((x2 - x1) * dy2 - (y2 - y1) * dx2) / den; return [x1 + t * dx1, y1 + t * dy1]; };
const along = (l, from, dist) => { let d = l.d; if (Math.abs(d[0]) > Math.abs(d[1]) ? d[0] < 0 : d[1] < 0) d = [-d[0], -d[1]]; return [from[0] + d[0] * dist, from[1] + d[1] * dist]; };
const lineThrough = (p, dir) => ({ p, d: dir });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// load + optionally widen the UI
let uiS = sharp(uiPath).removeAlpha();
if (opt.padx) uiS = uiS.extend({ left: +opt.padx, right: +opt.padx, extendWith: 'copy' });
if (opt.padr) uiS = uiS.extend({ right: +opt.padr, extendWith: 'copy' });   // page background continues past the UI's right edge
let { data: up0, info: i0 } = await uiS.raw().toBuffer({ resolveWithObject: true });
const UW0 = i0.width, UH0 = i0.height;

// screen quad in scene px, and the UI height it shows (in UI px of the original)
const TL = meet(top, left); let TR, BR, BL, uh, mode;
if (right && bottom) { TR = meet(top, right); BR = meet(bottom, right); BL = meet(bottom, left); mode = 'all edges';
  const wq = (dist(TL, TR) + dist(BL, BR)) / 2, hq = (dist(TL, BL) + dist(TR, BR)) / 2; uh = opt.full ? UH0 : Math.min(UH0, UW0 * hq / wq); }
else if (bottom) { // right edge off frame: vertical lines stay parallel to the left edge, horizontals meet at top∩bottom
  // the width is solved so a circle near the left edge stays a circle (foreshortened by --iso, default 0.85)
  // the UI's right edge sits past the frame (--fill), and the UI height shown between top and bottom is solved
  // so circles near the left edge stay round (foreshortened by --iso): a wide laptop screen shows fewer rows, never a squashed UI
  BL = meet(bottom, left); const vis = visibleLen(top, TL);
  TR = along(top, TL, vis / +(opt.fill || 0.9)); BR = meet(bottom, lineThrough(TR, left.d));
  uh = Math.min(UH0, solve(h => ratioAt([TL, TR, BR, BL], h), UH0 * 0.2, UH0 * 3, true));
  mode = 'top+left+bottom, iso ' + iso + ', rows ' + (uh / UH0).toFixed(2); }
else if (right) { // bottom off frame: horizontals parallel to the top edge, verticals meet at left∩right
  TR = meet(top, right); const w = dist(TL, TR); const a = +(opt.aspect || (UH0 / UW0));
  BL = along(left, TL, w * a); BR = meet(right, lineThrough(BL, top.d)); uh = Math.min(UH0, UW0 * a); mode = 'top+left+right'; }
else { const vis = visibleLen(top, TL); TR = along(top, TL, vis / +(opt.fill || 0.7)); const w = dist(TL, TR);
  BL = along(left, TL, w * UH0 / UW0); uh = UH0;
  if (opt.horizon) { // only top+left visible: horizontals meet where the top edge crosses the eye-level line
    const hy = H * +opt.horizon; const vp = meet(top, { p: [0, hy], d: [1, 0] });
    const quad = s => { const bl = along(left, TL, s); return [TL, TR, meet({ p: bl, d: [vp[0] - bl[0], vp[1] - bl[1]] }, lineThrough(TR, left.d)), bl]; };
    const s = solve(s => ratioAt(quad(s)), w * 0.1, w * 5, false);    // height solved so circles stay round
    [, , BR, BL] = quad(s); mode = 'top+left, horizon ' + opt.horizon + ', iso ' + iso; }
  else { BR = [TR[0] + BL[0] - TL[0], TR[1] + BL[1] - TL[1]]; mode = 'top+left (parallel)'; } }
// local horizontal/vertical scale of the UI near the left edge (u 8%, v 35%) for a candidate quad
function ratioAt(Q, hh = uh) { const H2 = homography([[0, 0], [UW0, 0], [UW0, hh], [0, hh]], Q);
  const m = (u, v) => { const w = H2[6] * u + H2[7] * v + H2[8]; return [(H2[0] * u + H2[1] * v + H2[2]) / w, (H2[3] * u + H2[4] * v + H2[5]) / w]; };
  const u0 = UW0 * 0.08, v0 = hh * 0.35, e = UW0 * 0.01, p = m(u0, v0);
  return (dist(m(u0 + e, v0), p) / e) / (dist(m(u0, v0 + e), p) / e); }
// bisection: find the parameter whose ratio hits iso (ratio rises with the parameter when `rising`)
function solve(f, lo, hi, rising) { for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; const r = f(mid);
  if ((r < iso) === rising) lo = mid; else hi = mid; } return (lo + hi) / 2; }
function visibleLen(l, from) { let t = 0; for (;;) { const p = along(l, from, t + 2); if (p[0] < 0 || p[0] >= W || p[1] < 0 || p[1] >= H) return t; t += 2; } }

// pre-shrink the UI to ~1.4× the largest on-screen size so text stays crisp instead of aliasing
const onScreen = Math.max(dist(TL, TR), dist(BL, BR)) / UW0;
const k = Math.min(1, onScreen * 1.4);
let up = up0, UW = UW0, UHs = uh;
if (k < 1) { const r = await sharp(up0, { raw: { width: UW0, height: UH0, channels: 3 } }).resize(Math.round(UW0 * k), Math.round(UH0 * k), { kernel: 'lanczos3' }).raw().toBuffer({ resolveWithObject: true });
  up = r.data; UW = r.info.width; UHs = uh * k; }
const UHt = Math.round(UH0 * (k < 1 ? k : 1));

function homography(src, dst) { const A = [], Bv = [];
  for (let q = 0; q < 4; q++) { const [x, y] = src[q], [u, v] = dst[q]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); Bv.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); Bv.push(v); }
  for (let i = 0; i < 8; i++) { let m = i; for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r; [A[i], A[m]] = [A[m], A[i]]; [Bv[i], Bv[m]] = [Bv[m], Bv[i]];
    for (let r = 0; r < 8; r++) { if (r === i) continue; const f = A[r][i] / A[i][i]; for (let c = i; c < 8; c++) A[r][c] -= f * A[i][c]; Bv[r] -= f * Bv[i]; } }
  return [...Bv.map((b, i) => b / A[i][i]), 1]; }
const Hm = homography([TL, TR, BR, BL], [[0, 0], [UW, 0], [UW, UHs], [0, UHs]]);

// Coverage: the screen's straight edges come from the fitted lines (sub-pixel, so no stair-steps from the
// generated photo); the green key only decides what sits in front (notch, fingers, rounded phone corners),
// softened by a small blur. Near the edges the key is dilated so it never cuts into the straight line.
const edgeLines = [top, left, right, bottom].filter(Boolean);
const C = [(TL[0] + TR[0] + BR[0] + BL[0]) / 4, (TL[1] + TR[1] + BR[1] + BL[1]) / 4];
for (const l of edgeLines) { l.n = [-l.d[1], l.d[0]]; if ((C[0] - l.p[0]) * l.n[0] + (C[1] - l.p[1]) * l.n[1] < 0) l.n = [-l.n[0], -l.n[1]]; }
const edgeDist = (x, y) => { let m = 1e9; for (const l of edgeLines) m = Math.min(m, (x - l.p[0]) * l.n[0] + (y - l.p[1]) * l.n[1]); return m; };
const K = new Float32Array(W * H), Kb = new Float32Array(W * H), Kd = new Float32Array(W * H);
for (let p = 0; p < W * H; p++) { const g = key(p * 3); K[p] = g <= 20 ? 0 : g >= 90 ? 1 : (g - 20) / 70; }
for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += K[(y + dy) * W + x + dx]; Kb[y * W + x] = s / 9; }
for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { let m = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const v = Kb[(y + dy) * W + x + dx]; if (v > m) m = v; } Kd[y * W + x] = m; }
// --notch 1: the camera notch is redrawn as a crisp rounded rectangle in screen space (measured from the key),
// instead of following the stair-stepped mask of the generated photo.
const toUV = (x, y) => { const w = Hm[6] * x + Hm[7] * y + Hm[8]; return [(Hm[0] * x + Hm[1] * y + Hm[2]) / w, (Hm[3] * x + Hm[4] * y + Hm[5]) / w]; };
let notch = null;
if (opt.notch) {
  const us = [], vs = [], cols = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = edgeDist(x + 0.5, y + 0.5); if (d < 3) continue;
    const dt = (x + 0.5 - top.p[0]) * top.n[0] + (y + 0.5 - top.p[1]) * top.n[1]; if (dt > 120 || dt < 8) continue;   // just under the top edge, past any bezel slack
    const p = y * W + x; if (Kb[p] > 0.2) continue; const [u, v] = toUV(x + 0.5, y + 0.5); if (u < UW * 0.05 || u > UW * 0.95 || v < 0) continue;
    us.push(u); vs.push(v); cols.push(p); }
  if (us.length > 200) {
    // the notch = the densest run of columns (stray dark pixels elsewhere along the bezel are ignored)
    const bins = new Array(Math.ceil(UW / 8) + 1).fill(0); for (const u of us) bins[Math.floor(u / 8)]++;
    const peak = Math.max(...bins), thr = peak * 0.25; let bi = bins.indexOf(peak), lo = bi, hi = bi;
    while (lo > 0 && bins[lo - 1] > thr) lo--; while (hi < bins.length - 1 && bins[hi + 1] > thr) hi++;
    const keep = us.map((u, k) => u >= lo * 8 && u < (hi + 1) * 8 ? k : -1).filter(k => k >= 0);
    const sorted = a => [...a].sort((p, q) => p - q), su = sorted(keep.map(k => us[k])), sv = sorted(keep.map(k => vs[k])), pc = (a, f) => a[Math.min(a.length - 1, Math.floor(a.length * f))];
    const u0 = pc(su, 0.002), u1 = pc(su, 0.998), v1 = pc(sv, 0.99);
    const dark = [0, 0, 0]; for (const p of cols) for (let c = 0; c < 3; c++) dark[c] += sc[p * 3 + c] / cols.length;
    notch = { u0, u1, v1, r: (v1) * 0.42, dark };
  }
}
const notchSD = (u, v) => { // signed distance (UI px, <0 inside) to a box open at the top, rounded at the bottom corners
  const { u0, u1, v1, r } = notch, cx = (u0 + u1) / 2, hx = (u1 - u0) / 2, cy = (v1 - 400) / 2, hy = (v1 + 400) / 2;
  const qx = Math.abs(u - cx) - hx + r, qy = Math.abs(v - cy) - hy + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
const out = Buffer.from(sc); let uncovered = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const p = y * W + x, i = p * 3, g = key(i);
  const d = edgeDist(x + 0.5, y + 0.5);
  if (d < -6) continue;
  if (g > 4 && Kd[p] > 0.05 && Kb[p] < 0.9) { const ms = Math.max(sc[i], sc[i + 2]); if (out[i + 1] > ms) out[i + 1] = ms; }  // green spill on fingers, notch rims
  if (d < 1.5 && g > 8) { const ms = Math.max(sc[i], sc[i + 2]); if (out[i + 1] > ms) out[i + 1] = ms; }   // no green fringe on the bezel
  const lineA = Math.max(0, Math.min(1, d + 1));
  let a = Math.min(lineA, d < 6 ? Kd[p] : Kb[p]);
  let bgOverride = null;
  if (notch && d > -2) { const [nu, nv] = toUV(x + 0.5, y + 0.5);
    if (nu > notch.u0 - 60 && nu < notch.u1 + 60 && nv < notch.v1 + 60) {
      const [ux, vx] = toUV(x + 1.5, y + 0.5); const s = Math.hypot(ux - nu, vx - nv) || 1;     // UI px per scene px
      const sd = notchSD(nu, nv) / s;                                                         // in scene px
      a = Math.min(lineA, Math.max(0, Math.min(1, sd + 0.5)));
      if (sd < -3) continue;                                                                  // deep inside: keep the photo (camera dot)
      bgOverride = notch.dark; } }
  if (a <= 0.003) { if (bgOverride) for (let c = 0; c < 3; c++) out[i + c] = Math.round(bgOverride[c]); continue; }
  const w = Hm[6] * (x + 0.5) + Hm[7] * (y + 0.5) + Hm[8];
  let u = (Hm[0] * (x + 0.5) + Hm[1] * (y + 0.5) + Hm[2]) / w - 0.5, v = (Hm[3] * (x + 0.5) + Hm[4] * (y + 0.5) + Hm[5]) / w - 0.5;
  if (u < -3 || v < -3 || u > UW + 3 || v > UHs + 3) { if (g > 90) uncovered++; continue; }  // green outside the screen (a lime backdrop) stays as it is
  u = Math.max(0, Math.min(UW - 1.001, u)); v = Math.max(0, Math.min(UHt - 1.001, v));
  const x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0;
  for (let c = 0; c < 3; c++) {
    const p = (xx, yy) => up[(yy * UW + xx) * 3 + c];
    const val = p(x0, y0) * (1 - fx) * (1 - fy) + p(x0 + 1, y0) * fx * (1 - fy) + p(x0, y0 + 1) * (1 - fx) * fy + p(x0 + 1, y0 + 1) * fx * fy;
    const bg = bgOverride ? bgOverride[c] : c === 1 ? Math.min(sc[i + 1], Math.max(sc[i], sc[i + 2])) : sc[i + c];   // de-spilled scene behind
    out[i + c] = Math.round(val * a + bg * (1 - a));
  }
}
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).png().toFile(outPath);
console.log(JSON.stringify({ uncovered, mode, size: [W, H], ui: [UW0, UH0], shrink: +k.toFixed(3), edges: { top: top && top.n, left: left && left.n, right: right && right.n, bottom: bottom && bottom.n } }));
