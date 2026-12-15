import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Case content model (see brief → "Модель контенту кейсу").
 * One Markdown file per case in src/content/cases. A CMS (Keystatic/Tina)
 * will later edit exactly these fields, so the site never needs re-layout
 * to add a case.
 */
const media = z.object({
  kind: z.enum(['image', 'video', 'quote', 'slides', 'compare', 'text']),
  src: z.string().optional(), // path in /public, empty = placeholder
  // kind: slides — same-size images that crossfade in one frame (every 8s, press and hold to pause); alt = the chip label for the whole set; each slide may carry its own caption
  slides: z.array(z.object({ src: z.string(), alt: z.string().optional(), caption: z.string().optional(), chip: z.string().optional() })).optional(), // chip: this slide's corner chip, replaces the set's alt while it shows
  // kind: compare — two same-size images under a draggable vertical line (first on the left, second on the right); each alt is its corner chip; alt = the chip label for the pair, caption works as for an image
  compare: z.tuple([z.object({ src: z.string(), alt: z.string() }), z.object({ src: z.string(), alt: z.string() })]).optional(),
  alt: z.string().optional(),
  caption: z.string().optional(), // image/video: what this screen is and the challenge behind it; shown on hover in the strip the image's bottom edge lifts away from (2–3 lines)
  // kind: text — a block of story copy among the media (paragraphs split by a blank line)
  text: z.string().optional(),
  quote: z.string().optional(),
  author: z.string().optional(), // stakeholder name · role
  url: z.string().optional(), // kind: quote — where the full quote lives (a LinkedIn recommendation), shown as a link under the author
});

const section = z.object({
  text: z.string(), // may be empty when the copy sits among the media as kind: text
  media: z.array(media).min(1),
});

const cases = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/cases' }),
  schema: z.object({
    title: z.string(),
    task: z.string(), // the design task, typed into the card's hover label (2–3 lines max)
    client: z.string().optional(),
    order: z.number(),
    year: z.number(),
    country: z.string(),
    services: z.array(z.string()),
    platform: z.enum(['mobile', 'desktop', 'web-mobile']),
    summary: z.string(), // one line: the case page's meta description
    cover: z.string().optional(), // empty = placeholder
    // a muted looping video drawn on the card instead, once it plays (the stage, work.ts); cover stays its still: shown
    // until the video has a frame and under reduced motion. Same size as the cover
    coverVideo: z.string().optional(),
    glow: z.boolean().optional(), // a super case: its card on Work stands in a golden aura (stage-gl.ts AURA_FRAG)
    hue: z.number().default(220), // placeholder tint until real covers exist
    industry: z.string().optional(), // e.g. "EdTech"; the card's middle chip and a header tag after the services
    product: z.string().optional(), // product type, e.g. "B2B platform"; joins the header tags; the card chip when there is no industry
    chip: z.string().optional(), // short card chip when `product` is too long for one row of chips, e.g. "E-commerce"
    role: z.string().optional(), // "Lead Product Designer" — shown in the header row
    team: z.string().optional(), // "Team of 6" — shown in the header row
    mine: z.string().optional(), // one sentence: what exactly was mine (no "we did")
    metrics: z
      .array(
        z.object({
          value: z.string(), // the result, big number
          label: z.string(),
          before: z.string().optional(), // baseline; with it the row gets a small before → after scale
          when: z.string().optional(), // when the result was measured, e.g. "at release", "+3 months"
          note: z.string().optional(), // how it was measured: A/B test, analytics, usability test
        }),
      )
      .max(4)
      .optional(),
    sections: z.object({
      input: section,
      approach: section, // the key decision first, then how we got there
      outcomes: section,
    }),
    link: z.object({ label: z.string(), url: z.string() }).optional(),
  }),
});

export const collections = { cases };
