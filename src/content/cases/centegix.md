---
title: "Centegix"
task: "Turned seven separate safety products into one platform, run from one place"
order: 1
year: 2025
country: "USA"
services: ["Platform unification", "Product design"]
platform: desktop
industry: "Safety Tech"
product: "B2G SaaS platform"
role: "Lead designer"
team: "3 designers + BA"
mine: "Leading the design process, the client relationship, the team's AI workflow, and parts of the platform by hand."
summary: "Safety platform for schools, hospitals and correctional facilities: seven products built at different times by different people, brought together into one consistent, account-centric platform."
cover: "/work/centegix/cover.webp"
coverVideo: "/work/centegix/cover.mp4"
hue: 160
metrics:
  - { value: "1 month", label: "Customer onboarding", before: "4–5 months" }
  - { value: "−48%", label: "Support requests", note: "after the MVP release, against the old figures" }
  - { value: "+51%", label: "Discoverability", note: "usability test across the whole platform" }
sections:
  input:
    text: "CENTEGIX sells safety as a service to schools, hospitals and correctional facilities: wearable panic badges, digital maps, visitor check-in, reunification. Seven products, built at different times by different people, each with its own look, logic and login. A company selling one ecosystem had a product that didn't feel like one.\n\nUnderneath sat a bigger business problem. Everything was set up site by site, so a district with 250 schools meant 250 rounds of the same work, and a new customer took four to five months to go live. The cost landed on CENTEGIX's own teams: onboarding, support and account managers, buried in manual work and customer calls.\n\nThe goal: one platform, run from the account down, built on top of a legacy that couldn't simply be replaced."
    media:
      - { kind: image, src: "/work/centegix/hero.webp", alt: "After unification" }
      - kind: slides
        alt: "Before unification"
        slides:
          - { src: "/work/centegix/before-1.webp", alt: "CrisisAlert map, before", caption: "Seven products, seven experiences. Each opens on its own page, with its own login, navigation and look: this map lives in CrisisAlert, and its twin in Safety Blueprint looks nothing like it. Staff hop between apps to finish one job." }
          - { src: "/work/centegix/before-2.webp", alt: "Safety Blueprint sites, before", caption: "Site by site. A district shows up as a list of separate sites, page 1 of 312, each set up on its own. One change across 250 schools is 250 changes." }
          - { src: "/work/centegix/before-3.webp", alt: "Users, before", caption: "Who's who, per site. Users, roles and badges are managed one site at a time, and people on several sites are hidden by default. Customers can't fix a contact themselves, so every small change is a call to CENTEGIX." }
          - { src: "/work/centegix/before-4.webp", alt: "Installer app, before", caption: "Months to go live. Installation runs in its own app, cut off from the rest of the platform, while site lists and floor plans arrive by email and spreadsheet. A new customer takes four to five months to go live." }
  approach:
    text: "The first call: don't reskin seven products, change what they're built around. Everything now starts from the account, not the site: global → account → site, one place to create people, roles and settings, and anything set at the top reaches every site below.\n\nResearch started inside CENTEGIX, with the teams doing the manual work: onboarding, support, account managers, installers. Client workshops turned that into one structure, tested with users. To cover seven products with four designers, I built an AI workflow: it turns each client meeting into Figma screens the same day, and builds the design system with its docs."
    media:
      - { kind: image, src: "/work/centegix/internal-users.webp", alt: "Internal users", caption: "Start with the people doing the work. Every CENTEGIX team that touches the product, from account managers to mappers and installers, was mapped by what they do and where it hurts. One pain ran through all of them: an account manager looks after 260–300 sites, and every change still goes site by site." }
      - { kind: video, src: "/work/centegix/cardsort.mp4", alt: "Card sorting", caption: "Then let them sort it. The client's leads, from the VP of Software to product managers and the lead developer, grouped the features of all seven products by the job they do, not the product they came from. A structure they had sorted themselves felt like their own decision." }
      - kind: compare
        alt: "Information architecture"
        caption: "Their groups became one structure. Three product menus turned into Global → Account → Site, with every page given a single home: duplicates gone, paths shorter, and users, sites, devices and roles set once at the level they belong to."
        compare:
          - { src: "/work/centegix/ia-before.webp", alt: "Before unification" }
          - { src: "/work/centegix/ia-after.webp", alt: "After unification" }
      - { kind: video, src: "/work/centegix/yesno.mp4", alt: "Yes/No map", caption: "Agreeing on the look before drawing it. References were picked for complexity, not looks: tangled navigation, several verticals under one roof, dense data made readable. The client's lead designer sorted them into yes and no, and the brief came out clear: calm colour, a hierarchy you read at a glance." }
      - kind: compare
        alt: "Concepts"
        caption: "Two concepts, one direction. Two very different takes on the same screen. Rather than pick one, the client kept the best of both, and two rounds of feedback merged them."
        compare:
          - { src: "/work/centegix/concept-1.webp", alt: "Concept 1" }
          - { src: "/work/centegix/concept-2.webp", alt: "Concept 2" }
      - { kind: image, src: "/work/centegix/final-sites.webp", alt: "Agreed direction", caption: "Where we landed: one calm, consistent look, run from the account down. Public schools and hospitals buy it, so every screen meets WCAG 2.1 AA and Section 508, and holds up in the product's VPAT." }
      - { kind: image, src: "/work/centegix/navigation.webp", alt: "Scalable navigation", caption: "Built to grow with the levels. One top bar and a sidebar that changes with the level: Global for CENTEGIX staff, who set the defaults every new account starts with; Account and Site with a picker to move between them." }
      - { kind: image, src: "/work/centegix/ai-workflow.webp", alt: "AI workflow", caption: "Seven products, four designers. Research, transcripts and decisions sit in one repository the whole team feeds and AI reads, so the screens from a client meeting are in Figma the same day, and components with their docs reach developers through Storybook." }
  outcomes:
    text: "One structure for all seven products, built on global → account → site. Set something once at the top and every site below inherits it, so the site-by-site work that kept CENTEGIX's teams busy is gone: new customers go live in a month, and support hears from them far less.\n\nThe client's trust grew with the work. CENTEGIX extended the scope with a design system, branding and one more designer on the team."
    media:
      - { kind: video, src: "/work/centegix/cascade.mp4", alt: "Set once, at the top", caption: "Set once, at the top. CENTEGIX staff create an asset type in Global admin, it turns up in every account for its admin to switch on, and it is already on every site's map, one click from showing. No one sets sites up one by one. The site-by-site work this case began with is gone." }
      - kind: slides
        alt: "After unification"
        slides:
          - { src: "/work/centegix/final-monitor.webp", alt: "Responder view", caption: "What responders see, decided once. In Global admin, CENTEGIX chooses which assets, alerts and labels appear on the map during an incident, for every account and site." }
          - { src: "/work/centegix/final-roles.webp", alt: "Roles & permissions", caption: "People and roles, in one place. Internal roles live in Global admin, external ones at the account level, kept apart, so a role is added or removed once, not site by site. Customers now manage their own people at the account level, with no call to CENTEGIX." }
          - { src: "/work/centegix/final-site-admin.webp", alt: "Site admin", caption: "And at the site, it stays simple. A site admin picks an asset type, places it on the floor map and adds its details. Only the types enabled for the account are on the list." }
      - { kind: text, text: "CENTEGIX sells one ecosystem, and now ships one platform. A school district, a hospital network or a corrections department runs as one account, and the teams behind it spend their time on customers, not on settings." }
      - { kind: quote, quote: "I have worked with Dim for a year and counting, and have been extremely impressed with his work. His design skills allow him to address familiar problems with industry best practices, as well as solve novel problems with creativity and pragmatism. And his collaboration skills and temperament are perfect for the complex negotiation of product design, with product managers, developers, and stakeholders alike.", author: "Jason Vacare · VP, Software Development, CENTEGIX", url: "https://www.linkedin.com/in/dimsi/details/recommendations/" }
link: { label: "visit CENTEGIX", url: "https://www.centegix.com/" }
---
