// Render the Ademrius monitor frame (scene.html, laid out at 2000×1500, rendered at 2× and written at 3000×2250).
// Run from the project root: node mockups/ademrius/hero/render.mjs [--screen clinic|solo] [--publish]
// Without --screen: the patient landing, hero.png (+ public/work/ademrius/hero.webp with --publish).
// With --screen clinic|solo: that website landing on the monitor, hero-<screen>.png (+ public/work/ademrius/landing-<screen>.webp),
// the two halves of the clinic vs solo compare pair.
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
const publish = process.argv.includes('--publish');
const si = process.argv.indexOf('--screen'), screen = si > 0 ? process.argv[si + 1] : null;
const out = screen ? `hero-${screen}` : 'hero', pub = screen ? `landing-${screen}` : 'hero';
const { chromium } = await loadPlaywright();
const server = await serve(4797);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2000, height: 1500 }, deviceScaleFactor: 2 });
await page.goto(`http://localhost:4797/mockups/ademrius/hero/scene.html${screen ? `?screen=${screen}` : ''}`);
await page.waitForFunction(() => document.body.dataset.ready && [...document.images].every(i => i.complete && i.naturalWidth));
await page.evaluate(() => document.fonts.ready);
const png = await page.screenshot();
await sharp(png).resize(3000, 2250, { kernel: 'lanczos3' }).png().toFile(`mockups/ademrius/hero/${out}.png`);
if (publish) await sharp(png).resize(3000, 2250, { kernel: 'lanczos3' }).webp({ quality: 92 }).toFile(`public/work/ademrius/${pub}.webp`);
await browser.close(); server.close();
console.log(publish ? 'rendered + published' : 'rendered');
