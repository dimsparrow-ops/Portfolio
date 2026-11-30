import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Pixel size of an image in /public, read from its header at build time, so case images carry width/height and keep
 * their room before they load: a lazy image arriving mid-scroll no longer shifts the page or forces a re-measure.
 * WebP (VP8 / VP8L / VP8X), PNG, JPEG, GIF and SVG (width/height or viewBox); anything else → undefined.
 */
const cache = new Map<string, { width: number; height: number } | undefined>();

export function mediaSize(src: string | undefined) {
  if (!src || !src.startsWith('/')) return undefined;
  if (cache.has(src)) return cache.get(src);
  let size: { width: number; height: number } | undefined;
  try {
    size = read(readFileSync(join(process.cwd(), 'public', decodeURIComponent(src.split(/[?#]/)[0]))));
  } catch {
    size = undefined;
  }
  cache.set(src, size);
  return size;
}

function read(b: Buffer): { width: number; height: number } | undefined {
  const ascii = (o: number, n: number) => b.toString('latin1', o, o + n);
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') {
    const kind = ascii(12, 4);
    if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') {
      const v = b.readUInt32LE(21);
      return { width: (v & 0x3fff) + 1, height: ((v >> 14) & 0x3fff) + 1 };
    }
    if (kind === 'VP8X') return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
  }
  if (b.readUInt32BE(0) === 0x89504e47) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (ascii(0, 3) === 'GIF') return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
  if (b[0] === 0xff && b[1] === 0xd8) {
    let o = 2;
    while (o < b.length) {
      if (b[o] !== 0xff) return undefined;
      const m = b[o + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { width: b.readUInt16BE(o + 7), height: b.readUInt16BE(o + 5) };
      o += 2 + b.readUInt16BE(o + 2);
    }
  }
  const text = ascii(0, Math.min(b.length, 2048));
  if (/<svg[\s>]/.test(text)) {
    const tag = text.match(/<svg[^>]*>/)?.[0] ?? '';
    const num = (a: string) => parseFloat(tag.match(new RegExp(`\\s${a}="([\\d.]+)(px)?"`))?.[1] ?? '');
    const [w, h] = [num('width'), num('height')];
    if (w && h) return { width: w, height: h };
    const vb = tag.match(/viewBox="[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)"/);
    if (vb) return { width: +vb[1], height: +vb[2] };
  }
  return undefined;
}
