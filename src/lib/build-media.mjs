/**
 * What the build does to the media in dist/work (the files in public/ stay as they are):
 *  - a smaller copy of every big image, `<name>-1280.webp`, for phones and for the Work cards (media-size.ts links them)
 *  - videos get their index (moov) moved to the front, so they start playing while they load. Nothing is re-encoded
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SMALL = 1280; // px wide: a phone's 3× screen, and as wide as a card is ever drawn (the cover videos are 1280 too)
export const smallOf = (/** @type {string} */ src) => src.replace(/\.webp$/, `-${SMALL}.webp`);
/** Whether an image gets a smaller copy: not worth it for one barely wider. */
export const hasSmall = (/** @type {string} */ src, /** @type {number} */ width) => src.startsWith('/work/') && src.endsWith('.webp') && width > SMALL * 1.1;

const CONTAINERS = ['moov', 'trak', 'mdia', 'minf', 'stbl'];
/** The mp4 boxes between two offsets. @param {Buffer} b */
export function boxes(b, from = 0, to = b.length) {
  const out = [];
  for (let o = from; o + 8 <= to; ) {
    let size = b.readUInt32BE(o);
    let head = 8;
    if (size === 1) {
      size = Number(b.readBigUInt64BE(o + 8));
      head = 16;
    } else if (size === 0) size = to - o;
    if (size < head) break;
    out.push({ type: b.toString('latin1', o + 4, o + 8), start: o, body: o + head, end: o + size });
    o += size;
  }
  return out;
}
/** Every box of a type, however deep. @param {Buffer} b @param {string} type @returns {ReturnType<typeof boxes>} */
export const findBoxes = (b, type, from = 0, to = b.length) =>
  boxes(b, from, to).flatMap((x) => (x.type === type ? [x] : CONTAINERS.includes(x.type) ? findBoxes(b, type, x.body, x.end) : []));

/** The video with its index up front, or null when it already is. @param {Buffer} b */
export function fastStart(b) {
  const top = boxes(b);
  const moov = top.find((x) => x.type === 'moov');
  const mdat = top.find((x) => x.type === 'mdat');
  if (!moov || !mdat || moov.start < mdat.start) return null;
  // the media moves back by the index's length, and so does every chunk offset in it
  const index = Buffer.from(b.subarray(moov.start, moov.end));
  const shift = index.length;
  for (const t of findBoxes(index, 'stco'))
    for (let i = 0, o = t.body + 8; i < index.readUInt32BE(t.body + 4); i++, o += 4) index.writeUInt32BE(index.readUInt32BE(o) + shift, o);
  for (const t of findBoxes(index, 'co64'))
    for (let i = 0, o = t.body + 8; i < index.readUInt32BE(t.body + 4); i++, o += 8) index.writeBigUInt64BE(index.readBigUInt64BE(o) + BigInt(shift), o);
  return Buffer.concat([b.subarray(0, mdat.start), index, b.subarray(mdat.start, moov.start), b.subarray(moov.end)]);
}

/** @returns {import('astro').AstroIntegration} */
export default function buildMedia() {
  return {
    name: 'build-media',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const { default: sharp } = await import('sharp');
        const root = fileURLToPath(dir);
        const files = readdirSync(join(root, 'work'), { recursive: true }).map((f) => join('work', String(f)));
        let videos = 0;
        for (const f of files.filter((f) => f.endsWith('.mp4'))) {
          const fast = fastStart(readFileSync(join(root, f)));
          if (!fast) continue;
          writeFileSync(join(root, f), fast);
          videos++;
        }
        const images = await Promise.all(
          files
            .filter((f) => f.endsWith('.webp'))
            .map(async (f) => {
              const img = sharp(join(root, f));
              if (!hasSmall(`/${f}`, (await img.metadata()).width)) return 0;
              await img.resize({ width: SMALL }).webp({ quality: 82, effort: 5 }).toFile(join(root, smallOf(f)));
              return 1;
            }),
        );
        logger.info(`${images.filter(Boolean).length} smaller images, ${videos} videos ready to stream`);
      },
    },
  };
}
