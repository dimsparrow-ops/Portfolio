// Record one seamless loop of scene.html (12s: camera drift and ten siren pulses) to public/work/centegix/cover.mp4, frame by frame.
// Run from the project root: node mockups/centegix-cover/video.mjs [fps]
// The still cover (public/work/centegix/cover.webp, the first flash) comes from render.mjs.
import { mkdir, readdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';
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

const LOOP = 12000;                      // ms: the camera drift in scene.html, ten siren pulses
const fps = Number(process.argv[2] || 30);
const n = Math.round(LOOP / 1000 * fps);
const frames = join(tmpdir(), 'centegix-cover-frames');
await rm(frames, { recursive: true, force: true });
await mkdir(frames, { recursive: true });

const { chromium } = await loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 2 });   // supersampled, see render.mjs
await page.goto('file://' + resolve('mockups/centegix-cover/scene.html'));
await page.waitForFunction(() => [...document.images].every((i) => i.complete));
for (let i = 0; i < n; i++) {
  await page.evaluate((t) => window.__seek(t), (i * LOOP) / n);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await sharp(await page.screenshot()).resize(1600, 1200, { kernel: 'lanczos3' }).jpeg({ quality: 95 }).toFile(join(frames, String(i).padStart(4, '0') + '.jpg'));
}
await browser.close();

const out = resolve('public/work/centegix/cover.mp4');
execFileSync('swift', [resolve('mockups/wfv-workforce-video/encode.swift'), frames, out, String(fps), '1600', '3'], { stdio: 'inherit' });
await rm(frames, { recursive: true, force: true });
console.log(n, 'frames →', out);
