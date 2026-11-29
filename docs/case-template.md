---
# ─────────────────────────────────────────────────────────────────────────────
# CASE TEMPLATE. Copy to src/content/cases/<slug>.md, images to public/work/<slug>/.
# Lines starting with # are guidance; delete them in the real case.
# Rule of thumb: every visual answers "what was wrong", "what I decided" or "what changed".
# If a visual answers none of these, it doesn't go in.
# ─────────────────────────────────────────────────────────────────────────────

title: "Product name"
# Card hover label. The problem in business terms + what you did. 2–3 lines max.
task: "Turned a feature-heavy ERP into a tool people learn in a day"
client: "Client company"
order: 1
year: 2025
country: "USA"
services: ["Platform redesign", "UX/UI"]
platform: desktop
# The client looks for "someone who did my kind of product": say it plainly.
product: "B2B SaaS · HRTech"
role: "Lead product designer"
team: "2 designers, 1 BA, 6 engineers"
# One sentence, first person. Only what was yours. Hiring managers read this first.
mine: "I ran discovery, made the IA and role model calls, and designed the core modules; a second designer took settings and reports."
# One line: product + problem + result. Most people stop reading here.
summary: "HRTech platform redesign: same features, half the paths to reach them."
cover: "/work/slug/cover.webp"

# Real numbers only (see memory: no invented metrics).
# No numbers yet → arrows + words. Add before/when/note as soon as you have them.
metrics:
  - { value: "↓", label: "Steps to the main task", before: "7", when: "at release", note: "usability test, 8 users" }

sections:
  # ── INPUT: the problem. 1–3 visuals. ──────────────────────────────────────
  # Text: context in business terms → what hurt (for users and the business) → constraints (deadline, legacy, regulation, stakeholders).
  # Visuals:
  #   0. FIRST frame of the whole case = your strongest AFTER shot (no caption). People decide in seconds whether to read on;
  #      opening on the client's old UI shows their work, not yours. The before screens follow right under it as the contrast.
  #   1. BEFORE screen: the old product, with the pain visible. Caption names the problem, not the screen.
  #   2. ONE research finding that set the direction: an interview quote (kind: quote), a funnel drop, a support-ticket theme.
  #      Not a photo of the call or an unreadable wall of stickies: show the insight, not the activity.
  #   3. (optional) Context: who uses it and where (a warehouse tablet, a nurse at a desk). Explains constraints in one look.
  input:
    text: "Context and who it is for.\n\nWhat hurt: for users and for the business.\n\nConstraints we had to work within."
    media:
      - { kind: image, src: "/work/slug/m1.webp", alt: "Before", caption: "The old dashboard: 40 items in one menu. The challenge: people found the feature they needed in one try out of three." }
      - { kind: quote, quote: "I keep a sticky note with the clicks I need for payroll.", author: "Payroll admin, user interview" }

  # ── APPROACH: the decisions. 3–5 visuals. ─────────────────────────────────
  # Text: the key call first (option A vs B, why I chose B, what we gave up), then 1–2 more decisions. Not a list of process steps.
  # Visuals, pick what drove a decision:
  #   - Information architecture: before → after, simplified and readable at half the screen width. Big type, crop hard.
  #     Worth showing when the structure WAS the decision (ERPs, dashboards, multi-role products).
  #   - Options compared: 2–3 explored directions side by side + which one won and why (caption). Shows judgement best of all.
  #     Two directions on the same screen: kind: compare, a draggable line between them (export both at the same size, same background, same screen position).
  #   - Flow: the core task, old vs new path. Count the steps in the caption.
  #   - Sketch/wireframe → final for one screen: shows the thinking, keep to one pair.
  #   - Usability test: one finding and what you changed because of it (a heatmap, a quote, a before/after detail).
  #   - Design system: only if building it was part of the work; show tokens/components in use, not the whole library.
  # Skip: personas with stock photos, empty journey maps, double diamond diagrams, user flows nobody can read.
  approach:
    text: "The key decision: what I chose, what the alternative was and why.\n\nSecond decision and how research or testing backed it.\n\nHow we shipped: rounds, validation, what changed after testing."
    media:
      - { kind: image, src: "/work/slug/m2.webp", alt: "Information architecture", caption: "Old vs new structure. The challenge: keep every feature but group them by the job people do, not by the database." }
      - kind: compare
        alt: "Two directions"
        caption: "Tabs vs a role-based home. We picked the home: admins and managers see different first screens from one login."
        compare:
          - { src: "/work/slug/m3a.webp", alt: "Tabs" }
          - { src: "/work/slug/m3b.webp", alt: "Role-based home · picked" }
      - { kind: image, src: "/work/slug/m4.webp", alt: "Usability test", caption: "Round 2: 5 of 8 users missed the filter. We moved it next to the search and the next round found it." }

  # ── OUTCOMES: the result. 3–5 visuals, the strongest of the case. ─────────
  # Text: what changed (metrics are in the rows below the text), then one sentence of reflection: what I'd do differently.
  # Visuals:
  #   - Hero final screens, big, one idea per image. Caption: the problem this screen solves.
  #   - A short video of the core flow (kind: video, silent loop, 10–20s). Motion sells on this site.
  #   - A detail: a component or state that shows craft (empty state, error, a dense table done well).
  #   - Product in context: device mockup or photo. One is enough.
  #   - Client quote (kind: quote). Persuades clients more than anything you write.
  outcomes:
    text: "What changed for users and the business.\n\nWhat I'd do differently next time."
    media:
      - { kind: image, src: "/work/slug/m5.webp", alt: "Dashboard", caption: "Role-based home. The challenge: one screen that works for someone managing 300 people and someone managing 3." }
      - { kind: video, src: "/work/slug/flow.mp4", alt: "Core flow" }
      - { kind: image, src: "/work/slug/m6.webp", alt: "On a tablet" }
      - { kind: quote, quote: "Our support tickets about navigation basically stopped.", author: "Name, Head of Product at Client" }

link: { label: "visit Product", url: "https://…" }
---
