import { defineConfig } from 'astro/config';
import buildMedia from './src/lib/build-media.mjs';

export default defineConfig({
  site: 'https://dimsi.me', // full URLs for the link preview (Base.astro)
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  integrations: [buildMedia()],
  vite: {
    // the CSS minifier merges backdrop-filter with its -webkit- twin and drops one, so the CSS goes out as written…
    build: { cssMinify: false },
    // …only without its comments, a third of the file
    css: { postcss: { plugins: [{ postcssPlugin: 'strip-comments', Comment: (c) => void c.remove() }] } },
  },
});
