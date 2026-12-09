// Render the Centegix card cover (1600×1200) from scene.html. Run from the project root:
//   node mockups/centegix-cover/render.mjs [ms] [out.png]
// ms = the moment of the strobe to freeze (default 280: the first pulse, fully on).
// With out.png, only that PNG is written (a tuning shot). Without it, the case cover is written too:
//   mockups/centegix-cover/cover.png and public/work/centegix/cover.webp.
import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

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
const ms = Number(process.argv[2] || 280);
const out = process.argv[3];
const browser = await chromium.launch();
// rendered at 2× and scaled down: the warped screen is minified a lot, supersampling keeps its text clean
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 2 });
await page.goto('file://' + resolve('mockups/centegix-cover/scene.html'));
await page.waitForFunction(() => [...document.images].every((i) => i.complete));
const n = await page.evaluate((t) => window.__seek(t), ms);
console.log('animations frozen:', n);
await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const png = await sharp(await page.screenshot()).resize(1600, 1200, { kernel: 'lanczos3' }).png().toBuffer();
if (out) {
  await sharp(png).toFile(out);
} else {
  await sharp(png).toFile('mockups/centegix-cover/cover.png');
  await sharp(png).webp({ quality: 90 }).toFile('public/work/centegix/cover.webp');
}
await browser.close();
console.log('ok', ms, out || 'cover written');
