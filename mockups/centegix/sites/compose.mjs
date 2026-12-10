// Centegix "Sites" screen (no frame), same layout as the WFV staffing slide (2000×1500),
// background shared with the other Centegix visuals.
// Run from the project root: node mockups/centegix/sites/compose.mjs
import sharp from 'sharp';

const dir = 'mockups/centegix/sites';
const W = 2000, H = 1500;
const PX = 100, PW = 1800, SR = 32;

// the Figma export has a few transparent / half-opaque px around the frame: crop to fully opaque pixels
const { data: px, info } = await sharp(`${dir}/sites-2x.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const opaque = (x, y) => px[(y * info.width + x) * 4 + 3] === 255;
const cy = info.height >> 1, cx = info.width >> 1;
let l = 0; while (!opaque(l, cy)) l++;
let r = info.width - 1; while (!opaque(r, cy)) r--;
let t = 0; while (!opaque(cx, t)) t++;
let b = info.height - 1; while (!opaque(cx, b)) b--;
const shot = sharp(`${dir}/sites-2x.png`).extract({ left: l + 1, top: t + 1, width: r - l - 1, height: b - t - 1 });
const sw0 = r - l - 1, sh0 = b - t - 1;
const SW = PW, SH = Math.round(SW * sh0 / sw0);
const PY = Math.round((H - SH) / 2);

// same background as the rest of the case (concepts.mjs, nav/scene.html):
// light grey, brand blue drifting in top-left, soft violet bottom-right
const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="b" cx="0.08" cy="0" r="0.75"><stop offset="0" stop-color="#d3def7"/><stop offset="1" stop-color="#d3def7" stop-opacity="0"/></radialGradient>
    <radialGradient id="t" cx="1" cy="1" r="0.55"><stop offset="0" stop-color="#e4e2f1"/><stop offset="1" stop-color="#e4e2f1" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="#eceef0"/>
  <rect width="100%" height="100%" fill="url(#b)"/>
  <rect width="100%" height="100%" fill="url(#t)"/>
</svg>`);

const panel = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><filter id="s" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="28"/></filter></defs>
  <rect x="${PX}" y="${PY + 24}" width="${SW}" height="${SH}" rx="${SR}" fill="#1c2433" opacity="0.10" filter="url(#s)"/>
</svg>`);

const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SW}" height="${SH}"><rect width="${SW}" height="${SH}" rx="${SR}" fill="#fff"/></svg>`);
const ui = await shot.resize(SW, SH, { kernel: 'lanczos3' }).ensureAlpha()
  .composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();

const bgBuf = await sharp(bg).png().toBuffer();
const out = sharp(bgBuf).composite([
  { input: panel, left: 0, top: 0 },
  { input: ui, left: PX, top: PY },
]);
await out.clone().png().toFile(`${dir}/final-sites.png`);
await out.clone().webp({ quality: 90 }).toFile('public/work/centegix/final-sites.webp');
console.log({ SW, SH, PY });
