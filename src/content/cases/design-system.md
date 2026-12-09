---
title: "Design System"
task: "One bank, six apps, three countries: a design system that makes them one product"
client: "Al Baraka Group"
order: 5
year: 2024
country: "Jordan · Tunisia · Turkey"
services: ["Design system", "UX audit", "Product design"]
platform: web-mobile
industry: "Fintech"
role: "Lead designer"
team: "4 designers"
mine: "I planned the design process and ran it: the audit, design principles and token architecture, part of the components and review of all of them, sync sessions for the team, decisions presented to the client's leadership, then handover and support after it."
summary: "A design system for Al Baraka Group: one visual language for six web and mobile banking products in Jordan, Tunisia and Turkey."
cover: "/work/design-system/cover.webp"
hue: 10
metrics:
  - { value: "−47%", label: "Front-end time per feature", note: "client data, before vs after" }
  - { value: "+32%", label: "Features released", note: "client data" }
  - { value: "3 → more", label: "Banks in scope adopted it, then others in the group" }
sections:
  input:
    text: "Al Baraka Group is a banking group present in 13 countries. Its banks built their apps on their own, so in Jordan, Tunisia and Turkey one group ran six web and mobile products that looked and behaved like three different banks.\n\nThe audit put a number on it: 113 usability issues, 22 of them critical. Most were the same few problems repeated from product to product: text that was hard to read, controls that didn't show what they would do, and sensitive actions with no safety net.\n\nThe brief: one system for every bank and platform, in English and Arabic, without taking each bank's products away from it. 15 weeks from audit to handover."
    media:
      - kind: compare
        alt: "One system"
        caption: "The new Home in light and dark. Drag the line: same components, only the theme tokens change."
        compare:
          - { src: "/work/design-system/hero-light.webp", alt: "Light" }
          - { src: "/work/design-system/hero-dark.webp", alt: "Dark" }
      - kind: slides
        alt: "Before"
        slides:
          - { src: "/work/design-system/before-tunisia.webp", alt: "Tunisia, before", chip: "Before: Tunisia", caption: "Tunisia: colour without meaning. Nothing marked what was an action and what was not." }
          - { src: "/work/design-system/before-jordan.webp", alt: "Jordan, before", chip: "Before: Jordan", caption: "Jordan: states you couldn't read. Active, disabled and clickable all looked alike." }
          - { src: "/work/design-system/before-turkey.webp", alt: "Turkey, before", chip: "Before: Turkey", caption: "Turkey: every screen in its own style. No shared rules for buttons, tabs or icons." }
      - { kind: image, src: "/work/design-system/audit.webp", alt: "Audit", caption: "One dot per issue across six products. Red ones were rated critical, and most of them were the same few problems repeating." }
  approach:
    text: "The key decision: a shared foundation, not a shared app. Each bank keeps its own products and builds them from the same tokens and components, so the group speaks one language and every bank keeps room to move.\n\nTokens carry the rules. Primitives, then semantic, then component tokens, light and dark from day one, with contrast settled at the semantic layer so no product can ship 1.08:1 again.\n\nComponents carry the behaviour the audit found missing: Continue stays disabled until the form is valid, sensitive actions ask before they run, and every component mirrors for Arabic, right to left. Seven principles, written before the first component, settled arguments faster than any review."
    media:
      - kind: compare
        alt: "Shared foundation"
        caption: "Three banks, three silos. One shared foundation now sits under every bank's products, and banks outside the original scope built on it too."
        compare:
          - { src: "/work/design-system/foundation-before.webp", alt: "Before" }
          - { src: "/work/design-system/foundation-after.webp", alt: "After" }
      - { kind: image, src: "/work/design-system/tokens.webp", alt: "Tokens", caption: "One red, two themes. Red 500 drops to 3.37:1 on dark, so text-error switches to Red 400 (4.94:1). The field's own tokens point to text-error and border-error, never to a colour." }
      - { kind: image, src: "/work/design-system/button.webp", alt: "Button", caption: "One component, all the way down: anatomy, spacing and states in tokens, and the rules that ship with it. 52 px to tap, one primary per screen." }
  outcomes:
    text: "All three banks moved onto the system, and banks outside the original scope picked it up too. Front-end time per feature fell by almost half, and teams shipped a third more features.\n\nWhat I'd do differently: track adoption from day one, to show how far it spread in numbers."
    media:
      - { kind: video, src: "/work/design-system/theme-rtl.mp4", alt: "Theme and direction", caption: "One screen, two switches. The theme changes only the tokens, and Arabic mirrors every component while numbers keep reading left to right." }
      - { kind: image, src: "/work/design-system/system.webp", alt: "The system in numbers", caption: "What the teams got: 48 components for web and mobile, 105 semantic tokens with a light and a dark value, and a type scale of its own for Arabic." }
link: { label: "visit Al Baraka", url: "https://www.albaraka.com/en" }
---
