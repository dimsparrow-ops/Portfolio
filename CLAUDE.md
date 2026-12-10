# Dim Sivetskyi — portfolio

Personal portfolio of Dim Sivetskyi, Lead Product Designer (Qubstudio, Lisbon).
Owner talks in Ukrainian; site copy is **English only**.
Brief: impress by look and motion first, cases second. Simple structure, easy case management.

## Stack & deploy
- Astro 7 (static, `build.format: directory`), GSAP 3 (CustomEase, ScrollTrigger, quickTo), Lenis.
- Hosting: Cloudflare Workers static assets (`wrangler.jsonc`, `./dist`, 404 page). Auto-deploys on every push to `main`
  → https://portfolio.defin8cut.workers.dev. Node pinned in `.node-version`.
- `npm run dev` / `npm run build` / `npm run preview`.
- `vite.build.cssMinify: false` on purpose: the minifier dropped unprefixed `backdrop-filter`.
  Always write blur as `--glass: blur(…); backdrop-filter: var(--glass); -webkit-backdrop-filter: var(--glass);`.
- Commit as Dim (`dimsparrow-ops`), small focused commits, push to `main`.

## Structure
Full detail per file: `docs/architecture.md`. **Read its section before editing that file.**
- `src/pages`: `index` (Work), `about`, `services`, `lab` (Design Lab), `work/[slug]` (case as overlay with its own URL).
- `src/layouts/Base.astro`: loader, logo, Work controls, bottom nav, Say hi keycap, theme switch, case layer.
- `src/scripts/app.ts`: client router (fetch + swap `main.page`), horizontal page slides; Design Lab is a "basement" (`descend`/`ascend`); Work is parked as the Lab's ceiling, not torn down.
- `src/scripts/work.ts` + `stage-gl.ts` + `WorkStage.astro`: Work stage, 3 views (spiral default, showcase = "circle", slider), one render loop, all covers drawn by ONE WebGL canvas, CSS cards on top carry chips, hover, focus, clicks.
  Hard rules: never read layout in the draw path; a card is never a backdrop root (no `will-change: opacity`, opacity snaps to 1, `.card` stays `transform-style: flat`); skip the draw when nothing moved.
- `src/scripts/case.ts`: case overlay, Input/Approach/Outcomes accordion (scroll-synced from 901px, tap-only on phones). Media left, story right.
- Page modules: `services.ts` (hover list), `about.ts` (`initSummon`, `initDeck`, `initReveals`, `initSayHiKey`), `flock.ts` (`initFlock`, the AI item), `lab.ts` (pull-back). quickTo — never `overwrite`.
- `src/scripts/motion.ts`: motion tokens + `rise`, `riseOnScroll`, `splitWords`, `typer`, `hoverLabel`, `isTyping`, `Destroy`. `reduced` is live.
- `src/data/site.ts`: site info, nav, socials, services, timeline, lab items, records.

## Content
- Cases: one Markdown file per case in `src/content/cases/`, schema in `src/content.config.ts`.
  Media kinds: image, video, quote, slides, compare, text. Field list and how each kind behaves: `docs/architecture.md` § Case content.
  Case structure and what visuals to pick: `docs/case-template.md`.
- Images in `public/work/<case>/` (cover.webp, m1…m6.webp). A card can play a looping video instead (`coverVideo`, see `docs/architecture.md` § work.ts). Current 5 cases were imported from the old Framer site
  (dimsi.framer.website) at 1600px WebP — swap in originals later. Copy still needs a rewrite (shorter, decision-focused).
- Add a case = add an `.md` + its images. No layout work needed.
- Ila Bank and Sidekick are content-pending: placeholder copy (like Centegix), year 2026 and platform desktop as stand-ins,
  generated gradient covers with the name (`public/work/<case>/cover.svg`) until real media arrive.
- Centegix cover: the Site Admin map on a massive monitor seen from low left, a school alarm siren flashing orange-red on the wall and in the metal, a CENTEGIX badge on its lanyard (hung over the near top corner, lying flat along the slab, drawn 2.16× with its clip and strap scaled up, a slim body centred on the slab and standing out past both its edges) (Figma 2212-85701; a raster there, used at native size: `plates/badge.png`, `strap.png`, `clip.png`; placed through a camera matched to the monitor), the camera drifting left-right (12 s loop = 10 siren pulses). Scene `mockups/centegix-cover/scene.html`; `node mockups/centegix-cover/render.mjs` writes the still `cover.webp`, `node mockups/centegix-cover/video.mjs 30` the loop `cover.mp4` (≈7 min).
- Honu is complete: v2 restyles (Honu UI style, N-mark instead of client logos, neutral lenders, £) rendered from `mockups/honu-*/`; cover = the Honu turtle logo (vector redrawn from the Figma raster, `mockups/honu-cover/plates/honu-logo.svg`) on the light board background, `cover-logo.html`; the earlier monitor cover is `cover.html` (`node mockups/honu-cover/render.mjs [scene]`).
- WFV cover: the iPad (Availability screen) in a mint airport tray on a roller conveyor (generated photo `mockups/tray-rollers-scene.png`), squared to the belt;
  5 s loop: the belt carries it off up-left and the next one in from the bottom-right (3 s), the tray rides the belt on a spring (`SPRING` in `scene.html`), so it slides ~35px past the stop and bounces back, then rests. `mockups/wfv-tray-cover/`: `mask.mjs` → `geom.mjs` (belt plane fitted from the rollers) → `plate.mjs` (empty belt rebuilt under the tray) → `build.mjs` (tray/shadow layers, `params.js`) → `scene.html`; `render.mjs` writes the still, `video.mjs 30` the loop `cover.mp4`.
- Ademrius cover: Dim's Figma frame "Patient Landing" (2223:102435), the "Find Your Best Doctor" landing on a tablet over four colour blocks, the tablet scaled into the card's centre 10:11 crop. `mockups/ademrius-cover/` (`plates/` = Figma exports), `node mockups/ademrius-cover/render.mjs` writes `cover.webp`.
- Ademrius Input frame (`hero.webp`): the patient landing in a browser on a monitor, after Dim's licensed reference mockup (`plates/reference.webp`, kept out of git): people's outlines traced from it (`mask.mjs`, flat fill), the hand on the mouse cut from the photo itself (`hand.mjs`), wall = the case boards' background. `mockups/ademrius/hero/`, `node mockups/ademrius/hero/render.mjs --publish`.
- About "Listening to" deck: list `records` in `src/data/site.ts` (artist, track, meta, sleeve in `public/player/`, optional `vinyl` texture or `disc` colour, `label` colour).
  One is picked at random per visit (never the same twice in a row), see `initDeck` in `about.ts`. Add a record = add an entry + its sleeve image.

## Design system (tokens live in `src/styles/global.css` `:root`)
- **4px grid** for every size; only exceptions are 1px hairlines and the 2px focus ring. Don't add in-between values.
- Colour: white `--bg`, `--ink` #1c1c1e, `--ink-body/-2/-3`, `--line`; dark spaces `--lab` #0d0d0e (Design Lab + SUMMON ME share it);
  `--scrim` for nav glass/backdrops; `--key` #F26D90 + `--key-edge` #C4456A = Say hi keycap only (white label).
- Type: Geist (UI + text) and Geist Mono (captions, labels), both OFL via `@fontsource-variable`; Archivo wdth 62% / 900 only for SUMMON ME.
  Scale 12 / 16 / 20 / 32 / 80 / 120 (big ones via clamp); About intro is 40 (set apart on purpose). Line heights 1 / 1.2 / 1.5.
- About: two-tone intro (name in grey `#6b6b70`), then a 560px timeline centred under the 800px intro; local greys `--about-sub` / `--about-body`.
- Radius: `--r-s` 4, `--r-m` 12, `--r-card` 8, `--r-l` 32 (white page → dark space corners), `--r-pill`. Shadows: s / m / l.
- Theme: light default, `html[data-theme=dark]` overrides `:root` tokens only. New colours = tokens with a dark value, never hard-coded.
- Nav: bottom pill, dark glass, items `work · about · services`, lowercase. Work controls: `spiral · circle · slider` bottom-left, `cases · design lab` bottom-right.
- Cards: 10:11 portrait, radius 8, cover only at rest; hover = tilt, glass chips, pointer label from `data-task`.
- Motion: ease-out (0.16,1,0.3,1) reveals; ease-inout (0.45,0,0.15,1) layout/page; ease-ui (0.215,0.61,0.355,1) hovers.
  Durations 0.2 / 0.45 / 0.75 / 0.85-in 0.5-out. Respect `prefers-reduced-motion` live. Loops run only while seen. Mobile = simplified.
  Detail: `docs/architecture.md` § Design system detail.
- Full UI kit with component notes: https://claude.ai/artifact/CztnpuM9zBNaH4N9JhsMRQ (may lag behind the code).

## Open items
- Logo (yellow smiley "DiM"), tone of voice, real case copy and original images, timeline dates on About.
- White label on #F26D90 is ~2.9:1 contrast — darken toward #D94F75 if readability suffers.
