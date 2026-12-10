// Side-by-side crops of the reference and the render (same 1600×1200 frame) for checking: node crop.mjs x y w h out.png
import sharp from 'sharp';
const [x, y, w, h, out] = process.argv.slice(2); const r = { left: +x, top: +y, width: +w, height: +h };
const dir = 'mockups/ademrius/monitor';
const a = await sharp(`${dir}/plates/reference.webp`).extract(r).resize(800).png().toBuffer();
const m = await sharp(`${dir}/monitor.png`).resize(1600, 1200).png().toBuffer();
const b = await sharp(m).extract(r).resize(800).png().toBuffer();
const hh = Math.round(800 * h / w);
await sharp({ create: { width: 1610, height: hh, channels: 3, background: '#f0f' } }).composite([{ input: a, left: 0, top: 0 }, { input: b, left: 810, top: 0 }]).png().toFile(out);
