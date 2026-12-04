// Render scene.html to 2000×1500 PNG (+ WebP for the case). Run from the project root.
// Optional: node render.mjs "" out.png  writes only a tuning shot, no WebP.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import sharp from 'sharp';
const d = 'mockups/centegix/monitor-closeup';
const qs = process.argv[2] || '', out = resolve(d, process.argv[3] || 'closeup.png');
execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--hide-scrollbars', '--allow-file-access-from-files',
  '--force-device-scale-factor=1', '--window-size=2000,1500', '--virtual-time-budget=3000',
  `--screenshot=${out}`, `file://${resolve(d, 'scene.html')}${qs ? '?' + qs : ''}`,
], { stdio: 'ignore' });
if (!process.argv[3]) await sharp(out).webp({ quality: 90 }).toFile('public/work/centegix/final-site-admin.webp');
console.log('done', out);
