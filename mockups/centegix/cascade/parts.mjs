// Cut the moving parts out of the 2x plates (plates/*.png come from Figma "Designer's path", CNTGX case:
// Global 2063:55364 / modal 2063:55482 / Account 2063:55604, each with Biohazard added on a temp clone; Site = Site admin | Map 2098:49653 with the Biohazard row switched on and three Biohazard pins on a temp clone).
// node mockups/centegix/cascade/parts.mjs
import sharp from 'sharp';
const d = new URL('.', import.meta.url).pathname;
const S = 2; // plates are 2x of the 1440×1024 frames
const cut = (src, [x, y, w, h], out) => sharp(`${d}plates/${src}.png`).extract({ left: x * S, top: y * S, width: w * S, height: h * S }).toFile(`${d}plates/${out}.png`);
await cut('global-after', [662, 468, 373, 140], 'card-global');
await cut('account-after', [1051, 312, 373, 140], 'card-account');
await cut('site-after', [289, 400, 283, 40], 'row-on');
const PINS = [[1081, 423], [1221, 576], [1059, 705]]; // 48 px pins + 2 px white ring
const mask = Buffer.from(`<svg width="104" height="104"><circle cx="52" cy="52" r="52" fill="#fff"/></svg>`);
for (const [i, [x, y]] of PINS.entries()) {
  const pin = await sharp(`${d}plates/site-after.png`).extract({ left: (x - 2) * S, top: (y - 2) * S, width: 52 * S, height: 52 * S }).toBuffer();
  await sharp(pin).composite([{ input: mask, blend: 'dest-in' }]).png().toFile(`${d}plates/pin-${i + 1}.png`);
}
// colours for the DOM toggle
const px = async (src, x, y) => { const { data } = await sharp(`${d}plates/${src}.png`).extract({ left: x * S, top: y * S, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true }); return '#' + [...data.slice(0, 3)].map(v => v.toString(16).padStart(2, '0')).join(''); };
console.log('on', await px('account-after', 592, 345), 'off', await px('account-after', 1370, 345), 'knob', await px('account-after', 1356, 345), 'offbg', await px('account-after', 1388, 345));
