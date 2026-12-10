// Rasterize the hero of each landing from its Figma SVG export (vectors: text in outlines, photos embedded),
// at 3× so the monitor frames stay sharp: plates/<name>.svg → plates/<name>@3x.png, the page from just under its top bar.
// Sources (Designer's path): clinic = "Langing_for_clinic_v1" 2221:90295, solo = "Langing_pattern" 2221:100250 (Section 3;
// Figma fits these tall pages into 4096, so they come 696 wide and the img scales them back to 1440);
// patient = "Langing_patient_2" 2223:102445 (the patient landing inside the cover, 1361 wide), cut just above its logo, without the scrollbar strip at its right edge (`cut`).
// Run from the project root: node mockups/ademrius/landings/raster.mjs
import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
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
const { chromium } = await loadPlaywright();
const server = await serve(4797);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 3 });
const PAGES = { clinic: { w: 1440, y: 56, h: 800 }, solo: { w: 1440, y: 56, h: 800 }, patient: { w: 1361, y: 57, h: 740, cut: 18 } };
for (const [n, { w, y, h, cut = 0 }] of Object.entries(PAGES)) {
  await page.setContent(`<style>*{margin:0}body{overflow:hidden}img{display:block;width:${w}px}</style>
    <img src="http://localhost:4797/mockups/ademrius/landings/plates/${n}.svg">`);
  await page.waitForFunction(() => { const i = document.images[0]; return i.complete && i.naturalWidth; }, null, { timeout: 120000 });
  await page.evaluate(() => document.images[0].decode());
  await page.screenshot({ path: `mockups/ademrius/landings/plates/${n}@3x.png`, clip: { x: 0, y, width: w - cut, height: h } });
  console.log(n);
}
await browser.close(); server.close();
