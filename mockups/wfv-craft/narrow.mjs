// node mockups/wfv-craft/narrow.mjs <scene.png> <out.png> [aspect=1.778] [standHalf=0.25]   env FILL=0.8
// Make the generated monitor narrower in its own 3D plane: remove two vertical strips of the screen plane
// (left and right of the stand), so the screen's true aspect becomes --to (default 16/9). Stand stays centred.
import { createRequire } from 'node:module';
const sharp = createRequire('/Users/dimsi/Documents/Portofino/package.json')('sharp');
const [,, src, out, toArg, standHalf] = process.argv;
const TO = +(toArg || 16 / 9);
const W = 2400, meta = await sharp(src).metadata(), H = Math.round(meta.height * W / meta.width);
const sc = await sharp(src).resize(W, H, { kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();
const key = i => sc[i + 1] - Math.max(sc[i], sc[i + 2]);
const isG = (x, y) => key((y * W + x) * 3) > 90;
const L = [], R = [], T = [], B = [];
for (let y = 0; y < H; y++) { let a = -1, b = -1; for (let x = 0; x < W; x++) if (isG(x, y)) { if (a < 0) a = x; b = x; } if (a > 2) L.push([a, y]); if (b >= 0 && b < W - 3) R.push([b, y]); }
for (let x = 0; x < W; x++) { let a = -1, b = -1; for (let y = 0; y < H; y++) if (isG(x, y)) { if (a < 0) a = y; b = y; } if (a > 2) T.push([x, a]); if (b >= 0 && b < H - 3) B.push([x, b]); }
function fit(pts) { let best = null, bestN = 0;
  for (let it = 0; it < 1500; it++) { const a = pts[(Math.random() * pts.length) | 0], b = pts[(Math.random() * pts.length) | 0];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); if (len < 60) continue; const nx = -dy / len, ny = dx / len; let n = 0;
    for (const q of pts) if (Math.abs((q[0] - a[0]) * nx + (q[1] - a[1]) * ny) < 1.5) n++; if (n > bestN) { bestN = n; best = { a, nx, ny }; } }
  const inl = pts.filter(q => Math.abs((q[0] - best.a[0]) * best.nx + (q[1] - best.a[1]) * best.ny) < 1.5);
  const mx = inl.reduce((s, q) => s + q[0], 0) / inl.length, my = inl.reduce((s, q) => s + q[1], 0) / inl.length;
  let sxx = 0, sxy = 0, syy = 0; for (const q of inl) { const u = q[0] - mx, v = q[1] - my; sxx += u * u; sxy += u * v; syy += v * v; }
  const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy); return { p: [mx, my], d: [Math.cos(ang), Math.sin(ang)] }; }
const meet = (l1, l2) => { const [x1, y1] = l1.p, [dx1, dy1] = l1.d, [x2, y2] = l2.p, [dx2, dy2] = l2.d; const den = dx1 * dy2 - dy1 * dx2; const t = ((x2 - x1) * dy2 - (y2 - y1) * dx2) / den; return [x1 + t * dx1, y1 + t * dy1]; };
const top = fit(T), left = fit(L), right = fit(R), bottom = fit(B);
const TL = meet(top, left), TR = meet(top, right), BR = meet(bottom, right), BL = meet(bottom, left);
// true aspect (Zhang & He, principal point at centre)
const u0 = W / 2, v0 = H / 2, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const m1 = [...BL, 1], m2 = [...BR, 1], m3 = [...TL, 1], m4 = [...TR, 1];
const k2 = dot(cross(m1, m4), m3) / dot(cross(m2, m4), m3), k3 = dot(cross(m1, m4), m2) / dot(cross(m3, m4), m2);
const n2 = m2.map((v, i) => k2 * v - m1[i]), n3 = m3.map((v, i) => k3 * v - m1[i]);
const f = Math.sqrt(Math.abs(-((n2[0] * n3[0] - (n2[0] * n3[2] + n2[2] * n3[0]) * u0 + n2[2] * n3[2] * u0 * u0) + (n2[1] * n3[1] - (n2[1] * n3[2] + n2[2] * n3[1]) * v0 + n2[2] * n3[2] * v0 * v0)) / (n2[2] * n3[2])));
const Ai = v => [(v[0] - u0 * v[2]) / f, (v[1] - v0 * v[2]) / f, v[2]];
const A = Math.sqrt(dot(Ai(n2), Ai(n2)) / dot(Ai(n3), Ai(n3)));
function homography(srcP, dst) { const M = [], Bv = [];
  for (let q = 0; q < 4; q++) { const [x, y] = srcP[q], [u, v] = dst[q]; M.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); Bv.push(u); M.push([0, 0, 0, x, y, 1, -v * x, -v * y]); Bv.push(v); }
  for (let i = 0; i < 8; i++) { let m = i; for (let r = i + 1; r < 8; r++) if (Math.abs(M[r][i]) > Math.abs(M[m][i])) m = r; [M[i], M[m]] = [M[m], M[i]]; [Bv[i], Bv[m]] = [Bv[m], Bv[i]];
    for (let r = 0; r < 8; r++) { if (r === i) continue; const k = M[r][i] / M[i][i]; for (let c = i; c < 8; c++) M[r][c] -= k * M[i][c]; Bv[r] -= k * Bv[i]; } }
  return [...Bv.map((b, i) => b / M[i][i]), 1]; }
const ap = (Hm, x, y) => { const w = Hm[6] * x + Hm[7] * y + Hm[8]; return [(Hm[0] * x + Hm[1] * y + Hm[2]) / w, (Hm[3] * x + Hm[4] * y + Hm[5]) / w]; };
const P = homography([[0, 0], [A, 0], [A, 1], [0, 1]], [TL, TR, BR, BL]);      // plane -> image
const Pi = homography([TL, TR, BR, BL], [[0, 0], [A, 0], [A, 1], [0, 1]]);     // image -> plane
// stand: dark pixels on a row below the monitor
const yS = Math.round(Math.max(BL[1], BR[1]) + 0.12 * H); let sx0 = -1, sx1 = -1;
for (let x = 0; x < W; x++) { const i = (yS * W + x) * 3; if (sc[i] < 90) { if (sx0 < 0) sx0 = x; sx1 = x; } }
const su0 = ap(Pi, sx0, yS)[0], su1 = ap(Pi, sx1, yS)[0];
const d = A - TO, mid = (su0 + su1) / 2, s = +(standHalf || 0.25);
// new plane u' -> old u: three pieces; the centre band (stand) is moved by d/2
const c0 = mid - d / 2 - s, c1 = mid - d / 2 + s;   // band in new coords: centred at mid - d/2
const E = 0.06, ss = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);   // soft cut: offsets ramp over ±E, no hard step
const map = u => u + (d / 2) * ss((u - c0 + E) / (2 * E)) + (d / 2) * ss((u - c1 + E) / (2 * E));

// Background: object mask (green, dark, dilated), smooth background by low-res diffusion fill,
// detail D = scene - background. Only D is warped, so the background never shows seams.
const lum = i => 0.3 * sc[i] + 0.59 * sc[i + 1] + 0.11 * sc[i + 2];
const S = 8, w8 = Math.ceil(W / S), h8 = Math.ceil(H / S);
const bg = [new Float32Array(w8 * h8), new Float32Array(w8 * h8), new Float32Array(w8 * h8)], msk = new Uint8Array(w8 * h8);
for (let y = 0; y < h8; y++) for (let x = 0; x < w8; x++) { let n = 0, acc = [0, 0, 0], obj = false;
  for (let yy = y * S; yy < Math.min(H, y * S + S); yy++) for (let xx = x * S; xx < Math.min(W, x * S + S); xx++) { const i = (yy * W + xx) * 3;
    if (key(i) > 30 || lum(i) < 175) obj = true; for (let c = 0; c < 3; c++) acc[c] += sc[i + c]; n++; }
  msk[y * w8 + x] = obj ? 1 : 0; for (let c = 0; c < 3; c++) bg[c][y * w8 + x] = acc[c] / n; }
// dilate mask by 6 cells (48px) to swallow the stand's blur
let mk = msk.slice(); for (let it = 0; it < 6; it++) { const nm = mk.slice(); for (let y = 1; y < h8 - 1; y++) for (let x = 1; x < w8 - 1; x++) if (mk[y * w8 + x]) { nm[y * w8 + x - 1] = nm[y * w8 + x + 1] = nm[(y - 1) * w8 + x] = nm[(y + 1) * w8 + x] = 1; } mk = nm; }
for (let c = 0; c < 3; c++) { const b = bg[c]; let mean = 0, k = 0; for (let p = 0; p < w8 * h8; p++) if (!mk[p]) { mean += b[p]; k++; } mean /= k;
  for (let p = 0; p < w8 * h8; p++) if (mk[p]) b[p] = mean;
  for (let it = 0; it < 4000; it++) for (let y = 0; y < h8; y++) for (let x = 0; x < w8; x++) { const p = y * w8 + x; if (!mk[p]) continue;
    let s2 = 0, n = 0; if (x > 0) { s2 += b[p - 1]; n++; } if (x < w8 - 1) { s2 += b[p + 1]; n++; } if (y > 0) { s2 += b[p - w8]; n++; } if (y < h8 - 1) { s2 += b[p + w8]; n++; } b[p] = s2 / n; } }
const bgAt = (x, y, c) => { x = Math.max(0, Math.min(w8 - 1.001, x / S - 0.5)); y = Math.max(0, Math.min(h8 - 1.001, y / S - 0.5)); const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, b = bg[c];
  return b[y0 * w8 + x0] * (1 - fx) * (1 - fy) + b[y0 * w8 + x0 + 1] * fx * (1 - fy) + b[(y0 + 1) * w8 + x0] * (1 - fx) * fy + b[(y0 + 1) * w8 + x0 + 1] * fx * fy; };
const D = new Float32Array(W * H * 3); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) D[(y * W + x) * 3 + c] = sc[(y * W + x) * 3 + c] - bgAt(x, y, c);
const sampD = (x, y, c) => { if (x < 0 || y < 0 || x > W - 1.001 || y > H - 1.001) return 0; const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0;
  const g = (xx, yy) => D[(yy * W + xx) * 3 + c]; return g(x0, y0) * (1 - fx) * (1 - fy) + g(x0 + 1, y0) * fx * (1 - fy) + g(x0, y0 + 1) * (1 - fx) * fy + g(x0 + 1, y0 + 1) * fx * fy; };
// framing: new monitor bbox, centred, filling --fill of the width
const corners = [[0, 0], [TO, 0], [TO, 1], [0, 1]].map(([u, v]) => ap(P, map(u) , v));
// (map(TO)=TO+d is the old right edge, so these are the new monitor's image corners after the warp's inverse) -> compute directly:
const nc = [[0, 0], [TO, 0], [TO, 1], [0, 1]].map(([u, v]) => ap(P, u, v));
const bx0 = Math.min(...nc.map(p => p[0])) - 0.02 * W, bx1 = Math.max(...nc.map(p => p[0])) + 0.02 * W, by0 = Math.min(...nc.map(p => p[1])) - 0.02 * W;
const FILL = +(process.env.FILL || 0.9), zoom = FILL * W / (bx1 - bx0);
const cx = (bx0 + bx1) / 2, top0 = by0 - 0.035 * H / zoom;
const outBuf = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const X = cx + (x - W / 2) / zoom, Y = top0 + y / zoom;           // position in the narrowed scene
  const [u, v] = ap(Pi, X, Y); const [sx, sy] = ap(P, map(u), v);
  const o = (y * W + x) * 3; for (let c = 0; c < 3; c++) outBuf[o + c] = Math.max(0, Math.min(255, Math.round(bgAt(X + (cx - W / 2) * 0, Y, c) + sampD(sx, sy, c)))); }
await sharp(outBuf, { raw: { width: W, height: H, channels: 3 } }).png().toFile(out);
console.log(JSON.stringify({ A: +A.toFixed(3), zoom: +zoom.toFixed(3), stand: [+su0.toFixed(3), +su1.toFixed(3)], cut: [c0, c1].map(v => +v.toFixed(3)) }));
