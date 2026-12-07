// Render the Honu onboarding board to public/work/honu-ai/onboarding.webp (2000×1250).
// Run from the project root: node mockups/honu-onboarding/render.mjs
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
const server = await serve(4795);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2000, height: 1250 }, deviceScaleFactor: 1 });
await page.goto('http://localhost:4795/mockups/honu-onboarding/board.html');
await page.evaluate(() => document.fonts.ready);
const png = await page.screenshot();
await sharp(png).toFile('mockups/honu-onboarding/onboarding.png');
await sharp(png).webp({ quality: 90 }).toFile('public/work/honu-ai/onboarding.webp');
await browser.close(); server.close();
console.log('ok');
