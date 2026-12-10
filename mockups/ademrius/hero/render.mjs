// Render the Ademrius first frame (scene.html, 2000×1500, supersampled 1.5×).
// Run from the project root: node mockups/ademrius/hero/render.mjs [--publish]
// Without --publish it writes only hero.png next to this file; with it also public/work/ademrius/hero.webp.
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
const { chromium } = await loadPlaywright();
const server = await serve(4797);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2000, height: 1500 }, deviceScaleFactor: 1.5 });
await page.goto('http://localhost:4797/mockups/ademrius/hero/scene.html');
await page.waitForFunction(() => document.body.dataset.ready && [...document.images].every(i => i.complete));
await page.evaluate(() => document.fonts.ready);
const png = await page.screenshot();
await sharp(png).resize(2000, 1500).png().toFile('mockups/ademrius/hero/hero.png');
if (publish) await sharp(png).resize(2000, 1500).webp({ quality: 90 }).toFile('public/work/ademrius/hero.webp');
await browser.close(); server.close();
console.log(publish ? 'rendered + published' : 'rendered');
