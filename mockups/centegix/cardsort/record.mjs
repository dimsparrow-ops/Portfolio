// Render the scene to mp4, frame by frame (deterministic, any machine speed).
//   node mockups/centegix/cardsort/record.mjs                 → out/centegix-cardsort.mp4
//   node mockups/centegix/cardsort/record.mjs --stills 1.2,6,9 → out/still-<t>.png (quick checks)
//   --fps 30   override the frame rate from config.mjs
import { mkdir, rm, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '../../wfv-workforce-video/serve.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith('--') ? a.push([v.slice(2), all[i + 1] ?? true]) : 0, a), []));

async function loadPlaywright() {
  try { return await import('playwright-core'); } catch {}
  const npx = join(homedir(), '.npm/_npx');
  for (const d of existsSync(npx) ? await readdir(npx) : []) {
    const p = join(npx, d, 'node_modules/playwright-core/index.mjs');
    if (existsSync(p)) return await import(p);
  }
  throw new Error('playwright-core not found: run `npx playwright@1.59.1 --version` once, or npm i playwright-core');
}

const { chromium } = await loadPlaywright();
const port = 4794;
const server = await serve(port);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2000, height: 1250 }, deviceScaleFactor: 1 });
await page.goto(`http://localhost:${port}/mockups/centegix/cardsort/scene.html?record`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
const { duration, fps: cfgFps, size } = await page.evaluate(() => window.__scene);
await page.setViewportSize({ width: size[0], height: size[1] });
const out = join(here, 'out');
await mkdir(out, { recursive: true });

if (args.stills) {
  for (const t of String(args.stills).split(',').map(Number)) {
    await page.evaluate(t => window.__scene.seek(t), t);
    await page.screenshot({ path: join(out, `still-${t.toFixed(2)}.png`) });
    console.log('still', t);
  }
} else {
  const fps = +(args.fps || cfgFps);
  const frames = join(out, 'frames');
  await rm(frames, { recursive: true, force: true }); await mkdir(frames, { recursive: true });
  const n = Math.round(duration * fps);
  for (let i = 0; i < n; i++) {
    await page.evaluate(t => window.__scene.seek(t), i / fps);
    await page.screenshot({ path: join(frames, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 95 });
    if (i % fps === 0) process.stdout.write(`\r${i}/${n} frames`);
  }
  console.log(`\r${n}/${n} frames`);
  const mp4 = join(out, 'centegix-cardsort.mp4'), web = join(out, 'centegix-cardsort-web.mp4');
  execFileSync('swift', [join(here, '../../wfv-workforce-video/encode.swift'), frames, mp4, String(fps)], { stdio: 'inherit' });          // master, 2000 px, 24 Mbit/s
  execFileSync('swift', [join(here, '../../wfv-workforce-video/encode.swift'), frames, web, String(fps), '1920', '5'], { stdio: 'inherit' }); // site, like the other case videos
  await rm(frames, { recursive: true, force: true });
  console.log(mp4 + '\n' + web);
}
await browser.close();
server.close();
