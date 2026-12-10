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
- Ademrius website compare (Outcomes, `landing-clinic.webp` For doctors / `landing-patient.webp` For patients): the clinic landing and the patient landing in a browser on a monitor, after Dim's licensed reference mockup (`plates/reference.webp`, kept out of git): people's outlines traced from it (`mask.mjs`, flat fill), the hand on the mouse cut from the photo itself (`hand.mjs`), wall = the case boards' background. Screens: the landings' Figma SVG exports (clinic, solo, patient) (`mockups/ademrius/landings/plates/*.svg`, ~50 MB each, keep out of git) rasterized at 3× by `node mockups/ademrius/landings/raster.mjs` (`*@3x.png`). `mockups/ademrius/hero/`, `node mockups/ademrius/hero/render.mjs --screen clinic|patient --publish` writes 3000×2250 (`solo` also exists, unused; no `--screen` = the old 1× patient plate).
- Ademrius Input frame (`booking.webp`): the patient's Appointment booking on a monitor standing on a black slatted plinth, the wall = the case boards' background (orange glow top-left, teal right), after Dim's reference shot (`plates/reference.webp`, kept out of git); every edge measured on it (`measure.mjs`, `grooves.mjs`, `profile.mjs`, `crop.mjs`) and drawn as vectors, the screen mapped in by a homography. Screen = Figma 2238:2817, a copy of 2235:269725 with realistic content (Dim agreed: Allergist, daytime slots, prices, addresses, fictional English names, same across all Ademrius frames and the flow video (doctors Daniel Hartley, Emma Collins, Lucas Bennett, Ethan Walsh; user Michael Turner, family Sarah, James, Lily Turner; patients Chloe Morgan, Noah Fischer, Isabel Ruiz, Leo Novak); the clinics' original logos kept, Mayo Clinic named to match its logo; addresses in the US (Mayo Clinic · Rochester, 46 Elm St.; Health & Care Clinic · Minneapolis, 22 Oak Ave.; the start page's City list = US cities); Emma Collins's photo = the curly-haired doctor from the clinic landing). `mockups/ademrius/monitor/`, `node mockups/ademrius/monitor/render.mjs --publish` (3000×2250, also writes `compare.png` next to the reference).
- Ademrius investor deck (`deck.webp`, Outcomes): the four slides Dim picked (Figma section 2244:398049: Goals, Market Drivers, COVID-19, Value Proposition), SVG exports in `mockups/ademrius/boards/plates/`, 2×2 on the case boards' background: `node mockups/ademrius/boards/render.mjs deck --publish`.
- Ademrius Input, second frame (`problems.webp`): six patient problems → what was built, a white table card on the case boards' background, `mockups/ademrius/boards/board.html?problems`, `node mockups/ademrius/boards/render.mjs problems --publish`.
- Ademrius Approach: `medcard.webp` = the patient's Medical card (Figma copy 2253:3045, realistic content) on a tablet in two dark hands, the same scene as the WFV Job Functions shot (`mockups/wfv-craft/scenes/tablet.png` + `compose.mjs`), the grey wall matted out and replaced by the case boards' background; `node mockups/ademrius/tablet/render.mjs --publish` (3000×2250). `schedule.webp` = the doctor's schedule as Dr. Daniel Hartley (Figma copy 2253:3266, widened to 16:9 by repeating its edge columns) on a large aluminium monitor seen from the low left, after a reference Dim sent in chat (corners read by eye, not saved), drawn as vectors on the case background: `node mockups/ademrius/doctor/render.mjs --publish` (3000×2250).
- Ademrius booking flow video (`booking-flow.mp4`, Outcomes): flat screens on the case boards' background in the Centegix cascade video format without its step rail (an orange "Patient" cursor), `mockups/ademrius/flow/scene.html` (GSAP, 13.6 s: type "All" → Allergist → Daniel Hartley's Tue 10:15 AM slot → two reasons → Confirm → Booked!). Plates = vector exports of Figma copies with realistic content in the Booking section (start 2248:3528, search 2248:3667, results 2238:2817, form with the price 2257:3127, booked 2248:3981). `node mockups/ademrius/flow/record.mjs` (`--stills 1,5` for checks) writes the mp4 (1920 wide).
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
