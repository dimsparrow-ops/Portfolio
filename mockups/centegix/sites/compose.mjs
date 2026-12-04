// Centegix "Sites" screen (no frame), same layout as the WFV staffing slide (2000×1500),
// background in Centegix blue + purple.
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

// soft blobs: blue top-left, purple bottom-right, a little lilac in between
const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="b" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(150 120) scale(1250 1000)">
      <stop offset="0" stop-color="#7FA2F5"/><stop offset="1" stop-color="#7FA2F5" stop-opacity="0"/></radialGradient>
    <radialGradient id="p" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(1900 1420) scale(1300 1050)">
      <stop offset="0" stop-color="#A98BF2" stop-opacity="0.45"/><stop offset="1" stop-color="#A98BF2" stop-opacity="0"/></radialGradient>
    <radialGradient id="l" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(1700 200) scale(900 700)">
      <stop offset="0" stop-color="#C9C2F0" stop-opacity="0.25"/><stop offset="1" stop-color="#C9C2F0" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="#E6E8F0"/>
  <rect width="100%" height="100%" fill="url(#b)"/>
  <rect width="100%" height="100%" fill="url(#l)"/>
  <rect width="100%" height="100%" fill="url(#p)"/>
</svg>`);

const panel = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><filter id="s" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="28"/></filter></defs>
  <rect x="${PX}" y="${PY + 24}" width="${SW}" height="${SH}" rx="${SR}" fill="#1E2250" opacity="0.10" filter="url(#s)"/>
</svg>`);

const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SW}" height="${SH}"><rect width="${SW}" height="${SH}" rx="${SR}" fill="#fff"/></svg>`);
const ui = await shot.resize(SW, SH, { kernel: 'lanczos3' }).ensureAlpha()
  .composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();

const bgBuf = await sharp(bg).blur(40).png().toBuffer();
const out = sharp(bgBuf).composite([
  { input: panel, left: 0, top: 0 },
  { input: ui, left: PX, top: PY },
]);
await out.clone().png().toFile(`${dir}/final-sites.png`);
await out.clone().webp({ quality: 90 }).toFile('public/work/centegix/final-sites.webp');
console.log({ SW, SH, PY });
