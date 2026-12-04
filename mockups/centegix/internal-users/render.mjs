// Render board.html to 2000×1250 PNG + WebP (concept slides size). Run from the project root.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import sharp from 'sharp';
const d = 'mockups/centegix/internal-users';
execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
  '--force-device-scale-factor=2.5', '--window-size=800,500', '--virtual-time-budget=2000',
  `--screenshot=${resolve(d, 'board.png')}`, `file://${resolve(d, 'board.html')}`,
], { stdio: 'ignore' });
await sharp(`${d}/board.png`).webp({ quality: 90 }).toFile('public/work/centegix/internal-users.webp');
console.log('done');
