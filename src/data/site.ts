// Site-wide content. Imported from the old Framer portfolio (dimsi.framer.website); review before launch.

export const site = {
  name: 'Dim Sivetskyi',
  role: 'Lead Product Designer',
  email: 'hello@dimsi.me',
  resume: '/resume.pdf',
  location: 'Lisbon, PT',
};

/** Page order drives the direction of the horizontal page slide. */
export const pages = [
  { id: 'work', label: 'work', href: '/' },
  { id: 'about', label: 'about', href: '/about/' },
  { id: 'services', label: 'services', href: '/services/' },
  { id: 'lab', label: 'design lab', href: '/lab/' },
] as const;

export type PageId = (typeof pages)[number]['id'];

export const services = [
  { title: 'Research & strategy', text: "Strong opinions, a long backlog, zero evidence. Find out what our users actually struggle with, then give us a direction we can defend in front of the board." },
  { title: 'Product design', text: "Users drop off halfway and we have five theories about why. Find the real reason and fix it. Please don’t start with the button colour." },
  { title: 'Enterprise UX', text: "Seven products, seven logins and an admin panel only one person understands. Turn it into one product. That person goes on holiday in June." },
  { title: 'Design systems', text: "Five teams, five shades of blue, and every button is slightly different. Build us one system, with docs people will actually read." },
  { title: 'Design engineering', text: "Skip the 30-page spec. We need a working prototype by Friday. Code, AI, duct tape: whatever gets us there." },
  { title: 'Design leadership', text: "Good designers, no direction, and every team ships its own version of the product. Take the lead, make the hard calls and help the people grow while you’re at it." },
  { title: 'Uncharted problems', text: "We can’t explain it yet, but we’re very excited about it. Help us work out what it is, then make it real." },
];

/** About intro: the name and the closing phrase (tail) are set apart (rendered grey). Tone: docs/tone-of-voice.md. */
export const intro = {
  lead: "I'm ",
  accent: 'Dim',
  text: '\u00a0– a lead product designer in Lisbon who still designs. ', // no-break space: the dash never starts a line
  tail: 'Complicated products, mostly. One more version away from done.',
};

/** About "Listening to" record deck. One record is picked at random on every visit — add yours to the list.
 *  sleeve: image in public/player/. Disc: `vinyl` = texture image (coloured/marbled pressing), otherwise `disc` = flat colour (black by default).
 *  label = colour of the centre label. */
export type Vinyl = { artist: string; track: string; meta: string; sleeve: string; vinyl?: string; disc?: string; label?: string };
export const nowPlaying = { label: 'Listening to' };
export const records: Vinyl[] = [
  { artist: 'MF DOOM', track: 'Rapp Snitch Knishes feat. Mr. Fantastik', meta: 'Mm..Food · 2004', sleeve: '/player/mm-food-sleeve.jpg', vinyl: '/player/mm-food-vinyl.jpg', label: '#3b0f2a' },
  { artist: 'Black Sabbath', track: 'Planet Caravan', meta: 'Paranoid · 1970', sleeve: '/player/paranoid-sleeve.jpg', disc: '#121212', label: '#8c1d2f' },
  { artist: 'Bonobo', track: 'Eyesdown', meta: 'Black Sands · 2010', sleeve: '/player/black-sands-sleeve.jpg', disc: '#121212', label: '#2f6f6a' },
  { artist: 'Arctic Monkeys', track: 'Star Treatment', meta: 'Tranquility Base Hotel & Casino · 2018', sleeve: '/player/tranquility-base-sleeve.jpg', disc: '#121212', label: '#b8782e' },
  { artist: 'Queens of the Stone Age', track: 'Mosquito Song', meta: 'Songs for the Deaf · 2002', sleeve: '/player/songs-for-the-deaf-sleeve.jpg', disc: '#121212', label: '#b3202a' },
];

/** About timeline, newest first. Each entry: a title (a stage, not a job title), then a small line
 *  (the AI entry's free label, the rest company · years · role), then the text. Name no single client project:
 *  projects end, the timeline should not go stale (docs/tone-of-voice.md). */
export const timeline: { ai?: boolean; title: string; label?: string; company?: string; years?: string; role?: string; text: string }[] = [
  { ai: true, title: 'New model, new week', label: 'AI · Ongoing · Everywhere', text: 'I try every new one the week it comes out. The good ones join the way I work. The rest become odd little experiments, and a few of those turn into real products.' },
  { title: 'Today', company: 'Qubstudio', years: '2023 — Now', role: 'Lead Product Designer', text: 'I lead a design team and take the products with the most roles, rules and exceptions. I like those.' },
  { title: 'Growing a team', company: 'Qubstudio', years: '2021 — 2025', role: 'Product Designer + Design Manager', text: 'Ten designers, plus my own product work. I was new to managing, so I wrote things down. That’s how we got a competency matrix.' },
  { title: 'The deep-end years', company: 'Qubstudio', years: '2020 — 2023', role: 'Product Designer', text: 'I stopped getting tasks and started getting whole products. Research, flows, edge cases, and every question the developers had afterwards.' },
  { title: 'Where the fundamentals stuck', company: 'PettersonApps', years: '2017 — 2020', role: 'UX/UI Designer', text: 'I drew wireframes, built prototypes and ran usability tests. Real people bravely tried my designs. I took notes.' },
  { title: 'First design job', company: 'Thinkmobiles', years: '2016 — 2017', role: 'UX Designer', text: 'Political science didn’t lead anywhere. The factory led somewhere I didn’t want to stay. A design course did the trick: Thinkmobiles hired me straight after. I spent the first year watching how senior designers made their calls.' },
];

/** Design Lab items. Empty for now: the Lab shows a WIP block until the first real item goes in.
 *  h = height / width of its tile, hue = placeholder colour, demo = a "Demo" chip on it. */
export const labItems: { title: string; h: number; hue: number; demo?: boolean }[] = [];
