// Ademrius website: the clinic landing vs the solo-practice landing as a compare pair (2000×1250 each, same panel, same place),
// on the warm Ademrius background of the case boards (mockups/ademrius/boards).
// Sources (Designer's path, Section 3): plates/clinic.png = "Langing_for_clinic_v1" 2221:90295 ("Make More Care"),
// plates/solo.png = "Langing_pattern" 2221:100250 ("Your Digital Healthcare Hub", "Gear up your practice"), both 1440 wide at 1×.
// The crop starts under the top bar and its active-tab notch (y 56) and ends at the hero's bottom edge: 1440×697.
// Run from the project root: node mockups/ademrius/landings/compose.mjs [--publish]
import sharp from 'sharp';

const dir = 'mockups/ademrius/landings';
const publish = process.argv.includes('--publish');
const W = 2000, H = 1250;
const CROP = { left: 0, top: 56, width: 1440, height: 697 };
const PW = 1600, PH = Math.round(PW * CROP.height / CROP.width), PX = (W - PW) / 2, PY = Math.round((H - PH) / 2), R = 24;

const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="o" cx="0.01" cy="0" r="0.75"><stop offset="0" stop-color="#fab984" stop-opacity=".62"/><stop offset="1" stop-color="#fab984" stop-opacity="0"/></radialGradient>
    <radialGradient id="t" cx="1" cy="1" r="0.7"><stop offset="0" stop-color="#80cdda" stop-opacity=".55"/><stop offset="1" stop-color="#80cdda" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="#f1f0ee"/>
  <rect width="100%" height="100%" fill="url(#o)"/>
  <rect width="100%" height="100%" fill="url(#t)"/>
</svg>`);
const shadow = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><filter id="s" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="28"/></filter></defs>
  <rect x="${PX}" y="${PY + 24}" width="${PW}" height="${PH}" rx="${R}" fill="#1c2433" opacity="0.10" filter="url(#s)"/>
</svg>`);
const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}"><rect width="${PW}" height="${PH}" rx="${R}" fill="#fff"/></svg>`);
const bgBuf = await sharp(bg).composite([{ input: shadow }]).png().toBuffer();

for (const n of ['clinic', 'solo']) {
  const ui = await sharp(`${dir}/plates/${n}.png`).extract(CROP).resize(PW, PH, { kernel: 'lanczos3' }).ensureAlpha()
    .composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  const out = sharp(bgBuf).composite([{ input: ui, left: PX, top: PY }]);
  await out.clone().png().toFile(`${dir}/landing-${n}.png`);
  if (publish) await out.clone().webp({ quality: 90 }).toFile(`public/work/ademrius/landing-${n}.webp`);
}
console.log({ PW, PH, PX, PY, publish });
