import { reduced, saveData } from './motion';
import type { StageGL } from './stage-gl';

/** A video cover (the case's coverVideo): one hidden <video> per source, shared by the case's repeats, feeds one texture. */
export interface Clip {
  el: HTMLVideoElement;
  tex: WebGLTexture | null; // made once the video has a frame; until then the card draws its still cover
  fresh: boolean; // a new frame was decoded and is not uploaded yet
  near: number; // how near the eye its nearest card drawn this frame is (px); -Infinity if none was drawn
  refused: boolean; // the browser will not play it (autoplay off, Low Power Mode): the still stays
}
interface Still {
  bmp: ImageBitmap | HTMLImageElement | null; // decoded, waiting for its upload
  tex: WebGLTexture | null;
  aspect: number;
}

// a video a card is a decode and an upload each per frame, so only the nearest few run; the others hold their last frame
const LIVE_CLIPS = 4;
const rvfc = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;

/** The covers' textures for the stage's WebGL: stills decoded off the main thread, videos frame by frame. `light`: phones. */
export function createCovers(stage: HTMLElement, gl: StageGL, light: boolean) {
  const clips = new Map<string, Clip>();
  const stills = new Map<string, Still>();
  let gone = false; // disposed: a decode that lands later is dropped
  let uploaded = false; // a still went up this frame

  // texImage2D on an <img> decodes it on the main thread (~20ms each, a visible freeze for the whole set), so the file is
  // decoded off it (createImageBitmap). Phones squeeze it into a 1024px square (the plate stretches it back by `aspect`):
  // a power of two can carry mipmaps, which the light blur reads (stage-gl.ts)
  const decode = (img: HTMLImageElement): Still => {
    const c: Still = { bmp: null, tex: null, aspect: img.naturalWidth / img.naturalHeight };
    stills.set(img.src, c);
    fetch(img.src)
      .then((r) => r.blob())
      .then((b) => (light ? createImageBitmap(b, { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high' }) : createImageBitmap(b)))
      .then((b) => (gone ? b.close() : (c.bmp = b)))
      .catch(() => (c.bmp = img)); // an SVG, or no createImageBitmap: straight from the <img>
    return c;
  };
  const stop = () => clips.forEach((c) => c.el.paused || c.el.pause());

  return {
    /** The still cover's texture, null until it is up: at most one goes up per frame, the card shows its CSS image until then. */
    still(img: HTMLImageElement): { tex: WebGLTexture | null; aspect: number } {
      const c = stills.get(img.src) ?? decode(img);
      if (!c.tex && c.bmp && !uploaded) {
        c.tex = gl.texture(c.bmp);
        if ('close' in c.bmp) c.bmp.close();
        c.bmp = null;
        uploaded = true;
      }
      return c;
    },
    /** The video cover for a source; null under Save-Data. It loads only once it first plays. */
    clip(src: string): Clip | null {
      if (saveData) return null;
      const known = clips.get(src);
      if (known) return known;
      const el = document.createElement('video');
      el.className = 'stage-clip';
      el.setAttribute('aria-hidden', 'true');
      el.muted = true;
      el.loop = true;
      el.playsInline = true;
      el.preload = 'none';
      el.src = src;
      stage.append(el);
      const c: Clip = { el, tex: null, fresh: true, near: -Infinity, refused: false };
      if (rvfc) {
        const onFrame = () => {
          c.fresh = true;
          el.requestVideoFrameCallback(onFrame);
        };
        el.requestVideoFrameCallback(onFrame);
      }
      clips.set(src, c);
      return c;
    },
    /**
     * Ends a frame: plays the nearest videos drawn in it (each one's `near`), pauses the rest (all of them under reduced
     * motion) and uploads the frames newly decoded. True when a texture changed, so the stage has to be drawn again.
     */
    play(): boolean {
      uploaded = false;
      let changed = false;
      const cut = [...clips.values()].map((c) => c.near).sort((a, b) => b - a)[LIVE_CLIPS - 1] ?? -Infinity;
      for (const c of clips.values()) {
        const run = c.near > -Infinity && c.near >= cut && !reduced && !c.refused;
        c.near = -Infinity;
        if (run === c.el.paused) {
          if (run) c.el.play().catch((e: DOMException) => e.name === 'NotAllowedError' && (c.refused = true));
          else c.el.pause();
        }
        if (!run || c.el.readyState < 2) continue; // no frame yet
        if (!c.tex) {
          c.tex = gl.texture(c.el); // drawn from the next frame on (each card's tex changes then)
          c.fresh = false;
        } else if (c.fresh || !rvfc) {
          gl.refresh(c.tex, c.el);
          c.fresh = false;
          changed = true;
        }
      }
      return changed;
    },
    stop,
    dispose() {
      gone = true;
      stills.forEach((c) => c.bmp && 'close' in c.bmp && c.bmp.close());
      clips.forEach(({ el }) => {
        el.pause();
        el.removeAttribute('src');
        el.load(); // drops its buffers
        el.remove();
      });
    },
  };
}
