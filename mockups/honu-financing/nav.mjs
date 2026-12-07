// Nav plate with Financing active (from the cockpit nav plate, where Cockpit is active).
// node mockups/honu-financing/nav.mjs
import sharp from 'sharp';
const src = 'mockups/honu-video/plates/nav.png';
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, px = (x, y) => (y * W + x) * 4;
const out = Buffer.from(data);
// 1 · pie icon from the active circle → grey glyph
const A = { x: 120, y: 343, s: 96 };   // active circle bbox
const pie = Buffer.alloc(A.s * A.s * 4);
for (let y = 0; y < A.s; y++) for (let x = 0; x < A.s; x++) {
  const dx = x - A.s / 2, dy = y - A.s / 2, inside = dx * dx + dy * dy < 40 * 40;
  const i = px(A.x + x, A.y + y), r = data[i], a = inside ? Math.max(0, Math.min(1, (r - 140) / 110)) : 0;
  const o = (y * A.s + x) * 4; pie[o] = 142; pie[o + 1] = 142; pie[o + 2] = 147; pie[o + 3] = Math.round(a * 255);
}
// 2 · financing icon (grey) → white glyph
const S = { x: 120, y: 842, s: 96 };
const ico = Buffer.alloc(S.s * S.s * 4);
for (let y = 0; y < S.s; y++) for (let x = 0; x < S.s; x++) {
  const i = px(S.x + x, S.y + y), r = data[i], a = Math.max(0, Math.min(1, (250 - r) / 100));
  const o = (y * S.s + x) * 4; ico[o] = 255; ico[o + 1] = 255; ico[o + 2] = 255; ico[o + 3] = Math.round(a * 255);
}
// 3 · clear both spots to the nav's white
const clear = (b, R) => { for (let y = b.y - 8; y < b.y + b.s + 8; y++) for (let x = b.x - 8; x < b.x + b.s + 8; x++) {
  const dx = x - (b.x + b.s / 2), dy = y - (b.y + b.s / 2); if (dx * dx + dy * dy > R * R) continue;
  const i = px(x, y); out[i] = out[i + 1] = out[i + 2] = 255; out[i + 3] = 255; } };
clear(A, 56); clear(S, 52);
// centre the circle on the icon column and the glyph inside the circle
let x0 = S.s, x1 = 0, y0 = S.s, y1 = 0;
for (let y = 0; y < S.s; y++) for (let x = 0; x < S.s; x++) if (ico[(y * S.s + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const gx = (x0 + x1 + 1) / 2, gy = (y0 + y1 + 1) / 2;
const CX = Math.round(S.x + gx), CY = Math.round(S.y + gy);
const circle = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#7db6ff"/><stop offset="1" stop-color="#3f7ff3"/></linearGradient></defs><circle cx="48" cy="48" r="48" fill="url(#g)"/></svg>`);
await sharp(out, { raw: { width: W, height: info.height, channels: 4 } })
  .composite([
    { input: pie, raw: { width: A.s, height: A.s, channels: 4 }, left: A.x, top: A.y },
    { input: circle, left: CX - 48, top: CY - 48 },
    { input: ico, raw: { width: S.s, height: S.s, channels: 4 }, left: CX - Math.round(gx), top: CY - Math.round(gy) },
  ]).png().toFile('mockups/honu-financing/plates/nav.png');
console.log('ok');
