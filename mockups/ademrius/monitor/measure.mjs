import sharp from 'sharp';
const { data, info } = await sharp('mockups/ademrius/monitor/plates/reference.webp').removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const L = (x, y) => { const i = (y * W + x) * 3; return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]; };
const fit = pts => { // least squares y = a x + b or x = a y + b
  const n = pts.length; let sx=0, sy=0, sxx=0, sxy=0; for (const [u,v] of pts) { sx+=u; sy+=v; sxx+=u*u; sxy+=u*v; }
  const a = (n*sxy - sx*sy)/(n*sxx - sx*sx); return [a, (sy - a*sx)/n]; };
const robust = pts => { let f = fit(pts); for (let k=0;k<3;k++){ const r = pts.map(([u,v])=>Math.abs(v-(f[0]*u+f[1]))); const s=[...r].sort((a,b)=>a-b)[Math.floor(r.length*0.7)]; pts = pts.filter((p,i)=>r[i]<=Math.max(s,0.8)); f = fit(pts);} return f; };
// screen inner edges, scanning out from a point inside the screen
const cx = 800, cy = 600;
const top = [], bot = [], lef = [], rig = [];
for (let x = 260; x <= 1400; x += 10) { // top: walk up from y 600 until dark
  let y = 500; while (y > 0 && L(x, y) > 60) y--; top.push([x, y + 0.5]);
  y = 700; while (y < H - 1 && L(x, y) > 60) y++; bot.push([x, y - 0.5]); }
for (let y = 300; y <= 850; y += 10) {
  let x = 500; while (x > 0 && L(x, y) > 60) x--; lef.push([y, x + 0.5]);
  x = 1300; while (x < W - 1 && L(x, y) > 60) x++; rig.push([y, x - 0.5]); }
const T = robust(top), B = robust(bot), Lf = robust(lef), Rt = robust(rig);
const inter = (h, v) => { // h: y = a x + b ; v: x = c y + d
  const [a, b] = h, [c, d] = v; const y = (a * d + b) / (1 - a * c); return [+(c * y + d).toFixed(1), +y.toFixed(1)]; };
console.log('screen TL', inter(T, Lf), 'TR', inter(T, Rt), 'BR', inter(B, Rt), 'BL', inter(B, Lf));
console.log('lines', { T, B, Lf, Rt });
// sample a few rows / columns raw
for (const y of [120, 300, 600, 900]) { const row = []; for (let x = 120; x < 260; x += 4) row.push(Math.round(L(x, y))); console.log('row', y, row.join(' ')); }
for (const y of [400, 700, 1000]) { const row = []; for (let x = 1400; x < 1520; x += 3) row.push(Math.round(L(x, y))); console.log('rrow', y, row.join(' ')); }
// columns above the screen top: bezel, vent strip, background
for (const x of [200, 400, 800, 1200, 1400]) { const yt = Math.round(T[0] * x + T[1]); const col = []; for (let y = yt - 50; y < yt + 2; y += 2) col.push(Math.round(L(x, y))); console.log('col', x, 'top', yt, col.join(' ')); }
// columns below the screen bottom
for (const x of [250, 600, 1000, 1300, 1420]) { const yb = Math.round(B[0] * x + B[1]); const col = []; for (let y = yb - 2; y < Math.min(H, yb + 60); y += 2) col.push(Math.round(L(x, y))); console.log('colb', x, 'bot', yb, col.join(' ')); }
// left outer edge of bezel: rows, walk left from screen edge over black to background
for (let y = 130; y <= 760; y += 70) { let x = Math.round(Lf[0] * y + Lf[1]) - 2; while (x > 0 && L(x, y) < 40) x--; console.log('outerL', y, x); }
for (let y = 340; y <= 1100; y += 80) { let x = Math.round(Rt[0] * y + Rt[1]) + 2; while (x < W && L(x, y) < 25) x++; let x2 = x; while (x2 < W && Math.abs(L(x2, y) - L(x, y)) < 25) x2++; console.log('outerR', y, 'bezel to', x, 'side to', x2, Math.round(L(x + 3, y))); }
