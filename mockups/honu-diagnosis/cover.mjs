// Honu card cover (10:11, 1600×1760): the finished diagnosis map floating on the case's soft background.
// Run from the project root: node mockups/honu-diagnosis/cover.mjs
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
const server = await serve(4799);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2000, height: 1250 }, deviceScaleFactor: 2 });
await page.goto('http://localhost:4799/mockups/honu-diagnosis/scene.html?t=8');
await page.evaluate(() => window.__ready);
// the map card alone, flat (no frame scale), on a transparent page
await page.addStyleTag({ content: '#frame{transform:none!important} html,body,#stage,#screen{background:transparent!important} .blob,#glass{display:none}' });
const card = await page.locator('#card').screenshot({ omitBackground: true }); // 1288×904 @2x
const W = 1600, H = 1760, cw = 1440, chh = 2 * Math.round(904 * cw / 1288 / 2);
const map = await sharp(card).resize(cw, chh).toBuffer();
const shadow = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="40"/></filter></defs>
  <rect x="${(W - cw) / 2}" y="${(H - chh) / 2 + 40}" width="${cw}" height="${chh}" rx="45" fill="rgba(36,48,80,.16)" filter="url(#f)"/></svg>`)).png().toBuffer();
const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>
  <radialGradient id="a" cx=".1" cy=".05" r=".7"><stop offset="0" stop-color="#7fd5b2" stop-opacity=".45"/><stop offset="1" stop-color="#e9ecf1" stop-opacity="0"/></radialGradient>
  <radialGradient id="b" cx=".95" cy=".1" r=".7"><stop offset="0" stop-color="#6ca9f0" stop-opacity=".4"/><stop offset="1" stop-color="#e9ecf1" stop-opacity="0"/></radialGradient>
  <radialGradient id="c" cx=".9" cy=".95" r=".7"><stop offset="0" stop-color="#dca9f0" stop-opacity=".5"/><stop offset="1" stop-color="#e9ecf1" stop-opacity="0"/></radialGradient>
  <radialGradient id="d" cx=".05" cy=".95" r=".7"><stop offset="0" stop-color="#fbd3b0" stop-opacity=".5"/><stop offset="1" stop-color="#e9ecf1" stop-opacity="0"/></radialGradient></defs>
  <rect width="100%" height="100%" fill="#e9ecf1"/><rect width="100%" height="100%" fill="url(#a)"/><rect width="100%" height="100%" fill="url(#b)"/>
  <rect width="100%" height="100%" fill="url(#c)"/><rect width="100%" height="100%" fill="url(#d)"/></svg>`);
await sharp(bg).composite([{ input: shadow }, { input: map, left: (W - cw) / 2, top: (H - chh) / 2 }])
  .webp({ quality: 88 }).toFile('public/work/honu-ai/cover.webp');
await browser.close(); server.close();
console.log('ok');
