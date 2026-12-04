// Render map.html?before / ?after to 2000×1250 WebP for the case's compare block (supersampled 1.5×). Run from the project root:
//   node mockups/centegix/ia-compare/render.mjs
import { existsSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { serve } from '../ia-video/serve.mjs';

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
const port = 4795, server = await serve(port), browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2000, height: 1250 }, deviceScaleFactor: 1.5 });
const d = 'mockups/centegix/ia-compare';
for (const n of ['before', 'after']) {
  await page.goto(`http://localhost:${port}/${d}/map.html?${n}`);
  await page.waitForFunction(() => window.__done === true);
  console.log(await page.title());
  await page.screenshot({ path: `${d}/${n}.png` });
  await sharp(`${d}/${n}.png`).resize(2000, 1250).webp({ quality: 92 }).toFile(`public/work/centegix/ia-${n}.webp`);
}
await browser.close(); server.close();
