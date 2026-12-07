// Honu · business diagnosis: the scan in motion. Frame by frame (deterministic), then encoded like the cockpit video.
//   node mockups/honu-diagnosis/record.mjs                  → out/honu-diagnosis.mp4 + out/honu-diagnosis-web.mp4
//   node mockups/honu-diagnosis/record.mjs --stills 1,3,5,7.5 → out/still-<t>.png
// Preview in a browser: node mockups/wfv-workforce-video/serve.mjs 4796 → http://localhost:4796/mockups/honu-diagnosis/scene.html
import { mkdir, rm, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '../wfv-workforce-video/serve.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith('--') ? a.push([v.slice(2), all[i + 1] ?? true]) : 0, a), []));
async function loadPlaywright() {
  try { return await import('playwright-core'); } catch {}
  const npx = join(homedir(), '.npm/_npx');
  for (const d of existsSync(npx) ? await readdir(npx) : []) { const p = join(npx, d, 'node_modules/playwright-core/index.mjs'); if (existsSync(p)) return await import(p); }
  throw new Error('playwright-core not found');
}
const { chromium } = await loadPlaywright();
const port = 4798, server = await serve(port), browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2000, height: 1250 }, deviceScaleFactor: 1 });
await page.goto(`http://localhost:${port}/mockups/honu-diagnosis/scene.html?record`);
await page.evaluate(() => window.__ready);
const { duration, fps } = await page.evaluate(() => ({ duration: window.__scene.duration, fps: window.__scene.fps }));
const out = join(here, 'out'); await mkdir(out, { recursive: true });
if (args.stills) {
  for (const t of String(args.stills).split(',').map(Number)) {
    await page.evaluate(t => window.__scene.seek(t), t);
    await page.screenshot({ path: join(out, `still-${t.toFixed(2)}.png`) });
  }
  console.log('stills ok');
} else {
  const frames = join(out, 'frames'); await rm(frames, { recursive: true, force: true }); await mkdir(frames, { recursive: true });
  const n = Math.round(duration * fps);
  for (let i = 0; i < n; i++) {
    await page.evaluate(t => window.__scene.seek(t), i / fps);
    await page.screenshot({ path: join(frames, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 95 });
    if (i % fps === 0) process.stdout.write(`\r${i}/${n} frames`);
  }
  console.log(`\r${n}/${n} frames`);
  const enc = join(here, '../wfv-workforce-video/encode.swift');
  execFileSync('swift', [enc, frames, join(out, 'honu-diagnosis.mp4'), String(fps)], { stdio: 'inherit' });
  execFileSync('swift', [enc, frames, join(out, 'honu-diagnosis-web.mp4'), String(fps), '1920', '5'], { stdio: 'inherit' });
  await rm(frames, { recursive: true, force: true });
  console.log('ok');
}
await browser.close(); server.close();
