// Cut the Figma atlases into transparent plates.
// Each atlas is screenshotted twice: on Figma's #F5F5F5 canvas (a*.png) and on black (b*.png);
// alpha comes from the difference, so soft shadows and glows keep their transparency.
// node mockups/honu-video/cut.mjs <dir with a0..aN.png, b0..bN.png>
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const sharp = createRequire(new URL('../../package.json', import.meta.url))('sharp');
const here = new URL('.', import.meta.url).pathname;
const dir = process.argv[2];
const { manifest } = JSON.parse(readFileSync(here + 'atlas.json', 'utf8'));
const BG = 245;
const load = async f => sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const A = [], B = [];
const N = Math.max(...manifest.map(m => m.atlas)) + 1;
for (let i = 0; i < N; i++) { A[i] = await load(`${dir}/a${i}.png`); B[i] = await load(`${dir}/b${i}.png`); }
for (const m of manifest) {
  const a = A[m.atlas], b = B[m.atlas], W = a.info.width;
  const w = Math.min(m.aw, W - m.ax), h = Math.min(m.ah, a.info.height - m.ay);
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = ((m.ay + y) * W + m.ax + x) * 3, o = (y * w + x) * 4;
    let d = 0; for (let c = 0; c < 3; c++) d += a.data[i + c] - b.data[i + c];
    let al = 1 - d / 3 / BG; al = al < 0 ? 0 : al > 1 ? 1 : al;
    for (let c = 0; c < 3; c++) out[o + c] = al > 0.004 ? Math.min(255, Math.round(b.data[i + c] / al)) : 0;
    out[o + 3] = Math.round(al * 255);
  }
  await sharp(out, { raw: { width: w, height: h, channels: 4 } }).png({ compressionLevel: 9 }).toFile(`${here}plates/${m.name}.png`);
}
console.log('cut', manifest.length);
