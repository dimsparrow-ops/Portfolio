// Luminance profiles of the reference and the render along a row or a column, for checking edges: node profile.mjs row|col n from to [step]
import sharp from 'sharp';
const [mode, n, a, b, step = 2] = process.argv.slice(2); const dir = 'mockups/ademrius/monitor';
const load = async f => sharp(await sharp(f).resize(1600, 1200).png().toBuffer()).removeAlpha().raw().toBuffer();
const R = await load(`${dir}/plates/reference.webp`), M = await load(`${dir}/monitor.png`);
const L = (d, x, y) => { const i = (y * 1600 + x) * 3; return Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]); };
for (const [name, d] of [['ref', R], ['our', M]]) { const o = []; for (let t = +a; t < +b; t += +step) o.push(mode === 'row' ? L(d, t, +n) : L(d, +n, t)); console.log(name, o.join(' ')); }
