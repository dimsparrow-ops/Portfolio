// Cut the hand on the mouse (with the mouse) out of Dim's reference mockup, as a photo patch for the scene.
// Unlike the people's silhouettes (mask.mjs, flat fill), this keeps the photo's own pixels.
// Run from the project root: node mockups/ademrius/hero/hand.mjs <reference 2000×1500 image>
// Writes plates/hand.png (2000×1500 RGBA, transparent outside the hand).
import sharp from 'sharp';

const src = process.argv[2];
if (!src) throw new Error('usage: node hand.mjs <reference.webp>');
const img = sharp(src).resize(2000, 1500).removeAlpha();
const { data: rgb, info } = await img.clone().raw().toBuffer({ resolveWithObject: true });
const { data: L } = await img.clone().greyscale().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;

// where the patch may be: the hand, forearm and mouse, and a strip past the fingertip to blend into the scene
const inside = (x, y) => {
  if (y < 1185 || y > 1384 || x < 440 || x > 910) return false;
  return true;
};
const clamp = v => Math.max(0, Math.min(1, v));
const out = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (!inside(x, y)) continue;
  const i = y * W + x, l = L[i];
  let a = clamp((150 - l) / 60);                               // the bright wall drops out, the hand, mouse and desk stay
  // past the fingertip the photo's own stand, keyboard and desk come along, fading into the scene's over 862–910
  a *= clamp((910 - x) / 48);
  a *= clamp((x - 440) / 24) * clamp((1384 - y) / 6);          // feather into the body on the left and the desk below
  out[i * 4] = rgb[i * 3]; out[i * 4 + 1] = rgb[i * 3 + 1]; out[i * 4 + 2] = rgb[i * 3 + 2]; out[i * 4 + 3] = Math.round(a * 255);
}
await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toFile(new URL('plates/hand.png', import.meta.url).pathname);
console.log('hand.png written');
