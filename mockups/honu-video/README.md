# Honu · cockpit video

Overview → KPIs view (wheel sweep, side panel) → hover one KPI → back to Overview. ~13 s loop, 2000×1250, silent.
Used in the Honu case as `public/work/honu-ai/cockpit.mp4` (the web encode).

| File | What it is |
|---|---|
| `scene.html` / `scene.js` | Plates + DOM numbers/toggle + one GSAP timeline. Timings in `T` and the `*In/*Out` functions. |
| `atlas.json` | Where each plate sits on the 1440×1024 screens (Figma "Key Metrics · v2" 2123:6425, "KPIs View · v2" 2119:6411), plus the live numbers. |
| `plates/` | Transparent 2× plates, cut by `cut.mjs` from Figma atlases shot on #F5F5F5 and on black (alpha from the difference). |
| `record.mjs` | Frame-by-frame render to `out/` (reuses the WFV server and `encode.swift`). |

```bash
node mockups/wfv-workforce-video/serve.mjs 4793   # preview: http://localhost:4793/mockups/honu-video/scene.html
node mockups/honu-video/record.mjs                 # render the mp4
node mockups/honu-video/record.mjs --stills 3,6,8.4
```
