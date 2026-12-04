// Centegix Outcomes: the Responder view screen (Figma 2028:20017, cropped to the screen's aspect) on the green screen of an AI-generated monitor scene.
// Corners are fitted from the green mask's edges, the UI is warped with a homography (3×3 supersampling) and keyed in by greenness.
// Run from the project root: node mockups/centegix/monitor/warp.cjs  →  public/work/centegix/final-monitor.webp
const sharp = require('sharp');
const D = 'mockups/centegix/monitor/';
const OUT_W = 2000, OUT_H = 1500;
const K = +(process.env.K || 0.84);               // horizontal squash: the generated monitor reads too wide
const CW = 4320, CH = Math.min(3072, Math.round(2430 / K));   // UI crop follows the squashed screen (16:9 / K)

function solve(A, b) { const n = b.length; for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } } const x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; } return x; }
function homog(from, to) { const A = [], b = []; for (let i = 0; i < 4; i++) { const [x, y] = from[i], [u, v] = to[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); } return [...solve(A, b), 1]; }
const fit = pts => { const n = pts.length; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [a, b] of pts) { sx += a; sy += b; sxx += a * a; sxy += a * b; } const m = (n * sxy - sx * sy) / (n * sxx - sx * sx); return [m, (sy - m * sx) / n]; };
const X = (V, Hh) => { const [a, b] = V, [m, c] = Hh; const y = (m * b + c) / (1 - m * a); return [a * y + b, y]; };

(async () => {
  // squash the scene horizontally, then fill the sides by repeating the edge columns (plain wall + blurred foreground)
  const SW = Math.round(OUT_W * K), padL = Math.floor((OUT_W - SW) / 2);
  const squashed = await sharp(D + 'scene.png').resize(SW, OUT_H, { kernel: 'lanczos3', fit: 'fill' }).removeAlpha().png().toBuffer();
  const { data: S, info } = await sharp(squashed).extend({ left: padL, right: OUT_W - SW - padL, extendWith: 'copy' }).raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, C = info.channels;
  const g = (x, y) => { const i = (y * W + x) * C; return S[i + 1] - Math.max(S[i], S[i + 2]) > 60; };
  // rough corners from the extremes of the green area, then each edge fitted only along its own span
  const pts = [];
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (g(x, y)) pts.push([x, y]);
  const ext = f => pts.reduce((m, p) => (f(p) > f(m) ? p : m));
  const tl = ext(p => -p[0] - p[1]), tr = ext(p => p[0] - p[1]), br = ext(p => p[0] + p[1]), bl = ext(p => p[1] - p[0]);
  const inner = (lo, hi) => [lo + (hi - lo) * .12, hi - (hi - lo) * .12];
  const rowEdge = (y, side) => { if (side < 0) { for (let x = 0; x < W; x++) if (g(x, y)) return x; } else { for (let x = W - 1; x >= 0; x--) if (g(x, y)) return x + 1; } return null; };
  const colEdge = (x, side) => { if (side < 0) { for (let y = 0; y < H; y++) if (g(x, y)) return y; } else { for (let y = H - 1; y >= 0; y--) if (g(x, y)) return y + 1; } return null; };
  const span = (a, b) => { const [lo, hi] = inner(a, b), o = []; for (let v = Math.ceil(lo); v <= hi; v += 2) o.push(v); return o; };
  const L = fit(span(tl[1], bl[1]).map(y => [y, rowEdge(y, -1)]));      // x = m*y + c
  const R = fit(span(tr[1], br[1]).map(y => [y, rowEdge(y, 1)]));
  const T = fit(span(tl[0], tr[0]).map(x => [x, colEdge(x, -1)]));      // y = m*x + c
  const B = fit(span(bl[0], br[0]).map(x => [x, colEdge(x, 1)]));
  const Q = [X(L, T), X(R, T), X(R, B), X(L, B)];
  console.log('corners', JSON.stringify(Q.map(p => p.map(v => +v.toFixed(1)))));

  const ui = await sharp(D + 'ui3x.png').extract({ left: 0, top: 0, width: CW, height: CH }).removeAlpha().raw().toBuffer();
  const h = homog(Q, [[0, 0], [CW, 0], [CW, CH], [0, CH]]);
  const samp = (u, v) => {
    if (u < 0 || v < 0 || u > CW - 1 || v > CH - 1) return [8, 8, 10];
    const x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0, x1 = Math.min(x0 + 1, CW - 1), y1 = Math.min(y0 + 1, CH - 1);
    const r = [0, 0, 0];
    for (let c = 0; c < 3; c++) { const a = ui[(y0 * CW + x0) * 3 + c], b = ui[(y0 * CW + x1) * 3 + c], d = ui[(y1 * CW + x0) * 3 + c], e = ui[(y1 * CW + x1) * 3 + c]; r[c] = (a * (1 - fx) + b * fx) * (1 - fy) + (d * (1 - fx) + e * fx) * fy; }
    // glass: a soft sheen from the top left, a little falloff toward the far right side
    const s = Math.max(0, 1 - (u / CW * .9 + v / CH * .7)); const sheen = 12 * s * s; const fall = 1 - .06 * Math.pow(u / CW, 2);
    return r.map(x => Math.min(255, x * fall + sheen));
  };
  const out = Buffer.from(S), N = 4;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * C, Rr = S[i], G = S[i + 1], Bb = S[i + 2];
    const a = Math.max(0, Math.min(1, (G - Math.max(Rr, Bb) - 6) / 40)); if (a <= 0) continue;
    const acc = [0, 0, 0];
    for (let sy = 0; sy < N; sy++) for (let sx = 0; sx < N; sx++) { const Xp = x + (sx + .5) / N, Yp = y + (sy + .5) / N; const w = h[6] * Xp + h[7] * Yp + 1; const s = samp((h[0] * Xp + h[1] * Yp + h[2]) / w, (h[3] * Xp + h[4] * Yp + h[5]) / w); acc[0] += s[0]; acc[1] += s[1]; acc[2] += s[2]; }
    const sg = Math.min(G, Math.max(Rr, Bb));        // despill the green fringe
    out[i] = Math.round(acc[0] / (N * N) * a + Rr * (1 - a)); out[i + 1] = Math.round(acc[1] / (N * N) * a + sg * (1 - a)); out[i + 2] = Math.round(acc[2] / (N * N) * a + Bb * (1 - a));
  }
  await sharp(out, { raw: { width: W, height: H, channels: C } }).png().toFile(D + 'final-monitor.png');
  await sharp(out, { raw: { width: W, height: H, channels: C } }).webp({ quality: 90 }).toFile('public/work/centegix/final-monitor.webp');
  console.log('done');
})();
