# Tone of voice

How the portfolio sounds. Read before writing or editing any copy: cases, About, Services, Design Lab, UI labels.
Site copy is English only. Agreed with Dim in December 2026.

Built on the industry standard: one constant **voice**, a **tone** that shifts with the place
(Mailchimp, Atlassian, Monzo), measured on the NN/g four dimensions, plain English first (GOV.UK).

## Profile (NN/g four dimensions)

| Dimension | Where we sit |
|---|---|
| Funny ↔ serious | Serious. Light **self-irony only on About and Services**. |
| Formal ↔ casual | Conversational. Normal sentence case in text and titles (Research & strategy, Working with AI); lowercase only in nav and UI labels (work · about · services, spiral, click to email me). Never all-lowercase body text. |
| Respectful ↔ irreverent | Slightly irreverent about conventions, the industry and himself. Never about clients, users or the team. Say plainly what was bad ("people rated it 1.9"). |
| Enthusiastic ↔ matter-of-fact | Moderate. The energy comes from facts, not from adjectives. |

## Three traits

### 1. Straight, not stiff
Plain words, one idea per sentence, active voice. Not corporate, not clipped.

> Before: The day AI tools showed up, my curiosity went into overdrive.
> After: I try every new model the week it comes out and plug the good ones into how I work.

### 2. Facts, not adjectives
Specific details carry the energy: numbers, names, what was at stake, what happened.
No superlatives, no hype.

> Before: I'm passionate about crafting delightful user experiences.
> After: We tested both versions with seven people each: six finished the old one, all seven finished the new one.

### 3. Decisions, not decoration
Say what was decided and why. Never describe what is on the screen: the visual stands next to the step.

> Before: A clean, intuitive home screen with customizable widgets.
> After: There was no single right home screen, so we decided to leave that choice to people.

## Role and credit

- **"I"** for the design decisions that were Dim's, **"we"** for the cross-functional team
  (working through requirements with the BA, shipping with developers, defending with the PM).
- Led or sole designer, so "I led" / "I designed": Centegix, Honu, WFV, Design System, Sidekick
  (Sidekick: the only designer in a full team of developers, BA, QA, PM and TL).
- Part of a team, so "I" only for his part: ila, Gulf Bank, Ademrius.
- The app's ratings, awards, users and logins are the app's, never worded as Dim's (Red Dot, iF).
- No invented metrics. No real number, then arrows or words.

## Tone map

| Place | Irony | Enthusiasm | How it sounds |
|---|---|---|---|
| Work cards (`task`) | no | medium | one sentence: what changed for people |
| Case: Input | no | medium | facts: the client, the request, what made it hard |
| Case: Approach and captions | no | medium | what we decided and why, step by step |
| Case: Outcomes | no | high | the result and what it gave, no hyperbole |
| About (intro, timeline) | **yes** | high | personal, first person, light self-irony |
| Services | **yes** | medium | the client's voice, ironic about a familiar pain |
| Design Lab | no | high | short, curious. The basement metaphor ("downstairs", "upstairs") stays: it is navigation |
| UI (nav, buttons, loader, Say hi) | no | low | one or two words, clear |

## Anti-tone: what we never sound like

- **Hype:** passionate, amazing, delightful, seamless, game-changer, elevate, cutting-edge.
- **AI-default writing:** "not just X, but Y", "In today's fast-paced world", reflexive triads, magic,
  actually (allowed in Services, where it is the client talking).
  The same opener in caption after caption ("Now people…" eight times in a row): keep it to two or three per case.
- **Corporate:** stakeholders aligned, end-to-end solutions, leverage.
- **Humblebrag:** "I was lucky to…", "humbled".
- **Borrowed credit:** the app's ratings, awards or metrics as Dim's.
- **Jokes in cases:** none, not even in captions.

## Check before publishing

1. Could any sentence be shorter or plainer?
2. Is every adjective earning its place, or can a fact replace it?
3. Does each caption say a decision, not what is on the screen?
4. Is "I" only where the decision was Dim's?
5. Any word from the anti-tone list?
6. Irony outside About and Services?
7. Is every fact confirmed by Dim? No invented numbers, details or exaggerations ("countless").
8. Will it still be true in a year? About and the timeline don't hang on projects that will end soon.

## Services (on the site, `services` in `src/data/site.ts`)

The page reads as a prompt typed to "dimAI", so every item is the client talking: an ironic, specific pain, then a plain request.
At most two "actually" on the page (Research & strategy, Design systems). Rewritten to this ToV in December 2026, shortened with Dim on 2026-12-23: all seven texts are approved.

## About (on the site, `intro` and `timeline` in `src/data/site.ts`)

Intro (the bold part renders grey):

> I'm **Dim** – a lead product designer in Lisbon who still designs. **Complicated products, mostly.
> One more version away from done.**

Timeline: the title is the role, so the list scans; company · years sit in the small line under it. The personality lives in the text.
AI stays on top (Dim's call). Changed on 2026-12-26 after a content designer's review: stage titles ("Today", "Growing a team") hid who Dim is.

| Title | Line | Text |
|---|---|---|
| Working with AI | Ongoing | I try every new model the week it comes out. The good ones join the way I work. The rest become odd little experiments, and a few of those turn into real products. |
| Lead Product Designer | Qubstudio · 2023 – now | I lead a design team and take the products with the most roles, rules and exceptions. I like those. |
| Design Manager / Product Designer | Qubstudio · 2021 – 2025 | Ten designers, plus my own product work. I was new to managing, so I wrote things down. That's how we got a competency matrix. |
| Product Designer | Qubstudio · 2020 – 2023 | I stopped getting tasks and started getting whole products. Research, flows, edge cases, and every question the developers had afterwards. |
| UX/UI Designer | PettersonApps · 2017 – 2020 | I drew wireframes, built prototypes and ran usability tests. Real people bravely tried my designs. I took notes. |
| UX Designer | Thinkmobiles · 2016 – 2017 | My first design job. Political science didn't lead anywhere. The factory led somewhere I didn't want to stay. A design course did the trick: Thinkmobiles hired me straight after. I spent the first year watching how senior designers made their calls. |

The intro and all timeline texts are approved by Dim. The intro and the timeline were rewritten on 2026-12-23, in short dry sentences and without lists of industries. In the intro Dim dropped the years of experience and the list of industries, and doesn't want political science or the factory in it (they stay in the timeline). The dash is an en dash: the em dash read as AI. The timeline names no single client project:
projects end, the timeline should not go stale.

Rejected on the way (don't bring back): a more explicit intro and a name + role line on Work (2026-12-26: the intro already says it), stage titles, titles that name one project ("Several products walk into one login")
or read as aphorisms ("A team is a system too"), "First job, first icons", a separate "Never again" block about the path.
