// Render the Ademrius booking-on-a-monitor frame (scene.html, laid out at 1600×1200, written at 3000×2250).
// Run from the project root: node mockups/ademrius/monitor/render.mjs [--publish]
// Writes monitor.png next to this file, and compare.png (the reference | the render, for checking, needs plates/reference.webp);
// with --publish also public/work/ademrius/booking.webp.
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
const dir = 'mockups/ademrius/monitor';
const publish = process.argv.includes('--publish');
const { chromium } = await loadPlaywright();
const server = await serve(4799);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1.875 });
await page.goto(`http://localhost:4799/${dir}/scene.html`);
await page.waitForFunction(() => document.body.dataset.ready && [...document.images].every(i => i.complete && i.naturalWidth));
await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
const png = await page.screenshot();
await sharp(png).png().toFile(`${dir}/monitor.png`);
if (publish) await sharp(png).webp({ quality: 92 }).toFile('public/work/ademrius/booking.webp');
if (existsSync(`${dir}/plates/reference.webp`)) {
  const a = await sharp(`${dir}/plates/reference.webp`).resize(1600, 1200).png().toBuffer();
  const b = await sharp(png).resize(1600, 1200).png().toBuffer();
  await sharp({ create: { width: 3200, height: 1200, channels: 3, background: '#fff' } })
    .composite([{ input: a, left: 0, top: 0 }, { input: b, left: 1600, top: 0 }]).png().toFile(`${dir}/compare.png`);
}
await browser.close(); server.close();
console.log(publish ? 'rendered + published' : 'rendered');
