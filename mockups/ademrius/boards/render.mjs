// Render board.html?competitors / ?ecosystem / ?deck to 2000×1250 (supersampled 1.5×).
// Run from the project root: node mockups/ademrius/boards/render.mjs [competitors|ecosystem|deck …] [--publish] (no names = all)
// Without --publish it writes only the PNGs next to this file (for review); with it also public/work/ademrius/<name>.webp.
import { existsSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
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
const port = 4796, server = await serve(port), browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2000, height: 1250 }, deviceScaleFactor: 1.5 });
const d = 'mockups/ademrius/boards';
for (const n of (process.argv.slice(2).filter(a => !a.startsWith('--')).length ? process.argv.slice(2).filter(a => !a.startsWith('--')) : ['competitors', 'ecosystem', 'deck'])) {
  await page.goto(`http://localhost:${port}/${d}/board.html?${n}`);
  await page.waitForFunction(() => window.__done === true);
  await page.screenshot({ path: `${d}/${n}.png` });
  if (publish) await sharp(`${d}/${n}.png`).resize(2000, 1250).webp({ quality: 92 }).toFile(`public/work/ademrius/${n}.webp`);
}
await browser.close(); server.close();
console.log(publish ? 'rendered + published' : 'rendered');
