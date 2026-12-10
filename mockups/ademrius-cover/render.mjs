// Render the Ademrius card cover to public/work/ademrius/cover.webp (1600×1200).
// Run from the project root: node mockups/ademrius-cover/render.mjs
import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { serve } from '../wfv-workforce-video/serve.mjs';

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
const server = await serve(4800);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1 });
await page.goto('http://localhost:4800/mockups/ademrius-cover/scene.html');
await page.waitForFunction(() => document.getElementById('tablet').complete);
const png = await page.screenshot();
await sharp(png).toFile('mockups/ademrius-cover/cover.png');
await sharp(png).webp({ quality: 90 }).toFile('public/work/ademrius/cover.webp');
await browser.close(); server.close();
console.log('ok');
