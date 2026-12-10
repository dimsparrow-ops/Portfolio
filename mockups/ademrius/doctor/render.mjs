// Render the Ademrius doctor-schedule-on-a-monitor frame (scene.html, laid out at 2000×1500, written at 3000×2250).
// Run from the project root: node mockups/ademrius/doctor/render.mjs [--publish]
// Writes doctor.png next to this file; with --publish also public/work/ademrius/schedule.webp.
import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { serve } from '../../wfv-workforce-video/serve.mjs';

async function loadPlaywright() {
  try { return await import('playwright-core'); } catch {}
  const npx = join(homedir(), '.npm/_npx');
  for (const d of existsSync(npx) ? await readdir(npx) : []) {
    const p = join(npx, d, 'node_modules/playwright-core/index.mjs');
    if (existsSync(p)) return await import(p);
  }
  throw new Error('playwright-core not found');
}
const dir = 'mockups/ademrius/doctor';
const publish = process.argv.includes('--publish');
// the screen: the schedule's SVG at 3×, widened from 1440 to 1820 (16:9) by repeating its edge columns
await sharp('mockups/ademrius/boards/plates/screen-schedule.svg', { density: 216 }).png().toBuffer()
  .then(b => sharp(b).extend({ left: 570, right: 570, extendWith: 'copy' }).png().toFile(`${dir}/screen.png`));
const { chromium } = await loadPlaywright();
const server = await serve(4798);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2000, height: 1500 }, deviceScaleFactor: 1.5 });
await page.goto(`http://localhost:4798/${dir}/scene.html`);
await page.waitForFunction(() => document.body.dataset.ready && [...document.images].every(i => i.complete && i.naturalWidth));
await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
const png = await page.screenshot();
await sharp(png).png().toFile(`${dir}/doctor.png`);
if (publish) await sharp(png).webp({ quality: 92 }).toFile('public/work/ademrius/schedule.webp');
await browser.close(); server.close();
console.log(publish ? 'rendered + published' : 'rendered');
