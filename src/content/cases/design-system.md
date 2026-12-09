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
mine: "I planned and ran the work: the audit, the principles and token structure, part of the components and review of all of them, team syncs, decisions with the client's leadership, then handover and support."
summary: "A design system for Al Baraka Group: one visual language for six web and mobile banking products in Jordan, Tunisia and Turkey."
cover: "/work/design-system/cover.webp"
hue: 10
metrics:
  - { value: "−47%", label: "Front-end time per feature", note: "client data, before vs after" }
  - { value: "+32%", label: "Features released", note: "client data" }
  - { value: "3 → more", label: "Banks in scope adopted it, then others in the group" }
sections:
  input:
    text: "Al Baraka Group runs banks in 13 countries. In Jordan, Tunisia and Turkey each bank built its apps on its own: six web and mobile products, three ways of doing the same thing, and every feature paid for three times.\n\nCustomers paid too. The audit found 113 usability issues, 22 of them critical, and most were the same few problems repeating: text that was hard to read, buttons that didn't show what they did, money moving without a check.\n\nThe brief: one system every bank can build on, web and mobile, English and Arabic, without taking any bank's products away from it. 15 weeks from audit to handover."
    media:
      - kind: compare
        alt: "One system"
        caption: "Where it ended up: the new Home, light and dark from the same components. Drag the line."
        compare:
          - { src: "/work/design-system/hero-light.webp", alt: "Light" }
          - { src: "/work/design-system/hero-dark.webp", alt: "Dark" }
      - kind: slides
        alt: "Before"
        slides:
          - { src: "/work/design-system/before-tunisia.webp", alt: "Tunisia, before", chip: "Before: Tunisia", caption: "Tunisia: colour without meaning. Customers couldn't tell what they could tap." }
          - { src: "/work/design-system/before-jordan.webp", alt: "Jordan, before", chip: "Before: Jordan", caption: "Jordan: active, disabled and clickable all looked the same." }
          - { src: "/work/design-system/before-turkey.webp", alt: "Turkey, before", chip: "Before: Turkey", caption: "Turkey: every screen in its own style. Each new feature started from scratch." }
      - { kind: image, src: "/work/design-system/audit.webp", alt: "Audit", caption: "One dot per issue across six products. Red ones are critical, and most are the same few problems repeating: fix one once, and every product gets the fix." }
  approach:
    text: "The key decision: a shared foundation, not a shared app. Every bank keeps its own products and builds them from the same parts, so the group looks like one bank and pays for each part once.\n\nThe rules live in the parts, not in reviews. Tokens hold colour, type and spacing in light and dark, so readable text is the default. Components carry the behaviour the audit found missing: forms can't go half-filled, sensitive actions ask first, everything mirrors for Arabic.\n\nSeven principles, written first, settled arguments faster than any review."
    media:
      - { kind: video, src: "/work/design-system/inventory.mp4", alt: "Component inventory", caption: "Every designer combed through a share of each bank's apps. We pulled out every component, sorted them into atoms, molecules and organisms, and merged the duplicates so no bank lost anything it needed. That set the exact scope." }
      - kind: compare
        alt: "Shared foundation"
        caption: "Before, each bank built alone. Now one foundation sits under every bank's products, and banks outside the original scope built on it too."
        compare:
          - { src: "/work/design-system/foundation-before.webp", alt: "Before" }
          - { src: "/work/design-system/foundation-after.webp", alt: "After" }
      - { kind: image, src: "/work/design-system/tokens.webp", alt: "Tokens", caption: "One decision, made once. A colour that reads well on light fails on dark, so the theme swaps it, and every field in every product follows." }
      - { kind: image, src: "/work/design-system/button.webp", alt: "Button", caption: "One component, all the way down: parts, spacing, states and the rules that ship with it. A team picks it up with the decisions already made." }
  outcomes:
    text: "All three banks moved onto the system, and banks outside the original scope picked it up too."
    media:
      - { kind: video, src: "/work/design-system/theme-rtl.mp4", alt: "Theme and direction", caption: "Dark mode and Arabic come with the system: the same screen switches theme and direction without being redrawn." }
      - { kind: image, src: "/work/design-system/system.webp", alt: "The system in numbers", caption: "What every team got on day one: 48 ready components, light and dark, English and Arabic." }
      - { kind: text, text: "Before, the group paid for the same work three times, and customers felt the difference from bank to bank. Now each part is built once, and every bank ships faster on top of it." }
link: { label: "visit Al Baraka", url: "https://www.albaraka.com/en" }
---
