// Measuring aid for scene.html: bright groove ridges along vertical scans of the reference's plinth.
import sharp from 'sharp';
const { data, info } = await sharp('mockups/ademrius/monitor/plates/reference.webp').removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const L = (x, y) => { const i = (y * W + x) * 3; return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]; };
const ridges = (x, y0, y1) => { const r = []; for (let y = y0 + 1; y < y1 - 1; y++) { const v = L(x, y); if (v > 25 && v >= L(x, y - 1) && v > L(x, y + 1)) r.push(y); } return r; };
const ridgesX = (y, x0, x1) => { const r = []; for (let x = x0 + 1; x < x1 - 1; x++) { const v = L(x, y); if (v > 25 && v >= L(x - 1, y) && v > L(x + 1, y)) r.push(x); } return r; };
const arg = process.argv.slice(2);
if (arg[0] === 'col') console.log(ridges(+arg[1], +arg[2], +arg[3]).join(' '));
if (arg[0] === 'row') console.log(ridgesX(+arg[1], +arg[2], +arg[3]).join(' '));
if (arg[0] === 'lum') { const [, x, y0, y1, step = 1] = arg.map(Number); const o = []; for (let y = y0; y < y1; y += step) o.push(Math.round(L(x, y))); console.log(o.join(' ')); }
if (arg[0] === 'lumx') { const [, y, x0, x1, step = 1] = arg.map(Number); const o = []; for (let x = x0; x < x1; x += step) o.push(Math.round(L(x, y))); console.log(o.join(' ')); }
if (arg[0] === 'rgb') { for (const p of arg.slice(1)) { const [x, y] = p.split(',').map(Number); const i = (y * W + x) * 3; console.log(p, data[i], data[i + 1], data[i + 2]); } }
// track a ridge from (x0,y0) stepping dx, following the nearest ridge
if (arg[0] === 'track') { let [, x, y, x1, dx = 2] = arg.map(Number); const pts = []; 
  while ((dx > 0 ? x <= x1 : x >= x1)) { let best = null; for (let d = -3; d <= 3; d++) { const yy = Math.round(y) + d; const v = L(x, yy); if (v > 20 && v >= L(x, yy - 1) && v >= L(x, yy + 1) && (best === null || Math.abs(d) < Math.abs(best - y))) best = yy; }
    if (best === null) break; pts.push([x, best]); const n = pts.length; if (n > 2) y = best + (best - pts[n - 3][1]) / 2; else y = best; x += dx; }
  const n = pts.length; console.log(n, pts[0], pts[n - 1], 'slope', ((pts[n - 1][1] - pts[0][1]) / (pts[n - 1][0] - pts[0][0])).toFixed(4)); }
if (arg[0] === 'peaks') { const [, x, y0, y1] = arg.map(Number); const o = []; for (let y = y0 + 1; y < y1 - 1; y++) { const v = L(x, y); if (v > 15 && v >= L(x, y - 1) && v > L(x, y + 1)) o.push(`${y}:${Math.round(v)}`); } console.log(o.join(' ')); }
if (arg[0] === 'peaksx') { const [, y, x0, x1] = arg.map(Number); const o = []; for (let x = x0 + 1; x < x1 - 1; x++) { const v = L(x, y); if (v > 8 && v >= L(x - 1, y) && v > L(x + 1, y)) o.push(`${x}:${Math.round(v)}`); } console.log(o.join(' ')); }
