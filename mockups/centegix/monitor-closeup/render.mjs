// Render scene.html to 2000×1500 PNG (+ WebP for the case). Run from the project root.
// Optional: node render.mjs "x=..&y=.." out.png  for tuning shots.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import sharp from 'sharp';
const d = 'mockups/centegix/monitor-closeup';
const qs = process.argv[2] || 'x=290px&y=375px&s=2.05&ry=-40deg&rx=7deg&p=1700px&d=70px&po=75%25%2085%25', out = resolve(d, process.argv[3] || 'closeup.png');
execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--hide-scrollbars', '--allow-file-access-from-files',
  '--force-device-scale-factor=1', '--window-size=2000,1500', '--virtual-time-budget=3000',
  `--screenshot=${out}`, `file://${resolve(d, 'scene.html')}${qs ? '?' + qs : ''}`,
], { stdio: 'ignore' });
if (!process.argv[3]) await sharp(out).webp({ quality: 90 }).toFile('public/work/centegix/final-site-admin.webp');
console.log('done', out);
