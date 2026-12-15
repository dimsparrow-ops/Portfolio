// Site-wide content. Imported from the old Framer portfolio (dimsi.framer.website); review before launch.

export const site = {
  name: 'Dim Sivetskyi',
  role: 'Lead Product Designer',
  email: 'hello@dimsi.me',
  resume: '/resume.pdf',
  location: 'Lisbon, PT',
};

export const socials = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/dimsi/' },
];

/** Page order drives the direction of the horizontal page slide. */
export const pages = [
  { id: 'work', label: 'work', href: '/' },
  { id: 'about', label: 'about', href: '/about/' },
  { id: 'services', label: 'services', href: '/services/' },
  { id: 'lab', label: 'design lab', href: '/lab/' },
] as const;

export type PageId = (typeof pages)[number]['id'];

export const services = [
  { title: 'Research & strategy', text: "We have strong opinions, a long backlog and zero evidence. Find out what our users actually struggle with, then turn it into a direction we can defend in front of the board." },
  { title: 'Product design', text: "Conversion is flat, users drop off halfway and nobody knows why. Dig into the numbers, talk to real users and design changes that show up in revenue. No templates, please." },
  { title: 'Enterprise UX', text: "We have seven products, seven logins, hundreds of edge cases and an admin panel only one person understands. Turn it all into one product that feels simple, without breaking anything." },
  { title: 'Design systems', text: "Five teams, five shades of blue, and every button is slightly different. Build us a system that lets us ship like one team, with docs people will actually read." },
  { title: 'Design engineering', text: "Skip the 30-page spec. We need a working prototype by Friday to test with real users. Code, AI, duct tape: whatever gets us there." },
  { title: 'Design leadership', text: "Talented designers, no direction: every team ships its own version of the product. Take the lead, make the hard calls and grow the people while you’re at it." },
  { title: 'Uncharted problems', text: "Our idea doesn’t fit any template, and that’s the point. Help us work out what it should be, then make it real. Are you in?" },
];

/** About intro: the name and the closing phrase (tail) are set apart (rendered grey). Tone: docs/tone-of-voice.md. */
export const intro = {
  lead: "I'm ",
  accent: 'Dim',
  text: ', a lead product designer in Lisbon. Ten years in, I design ',
  tail: 'the products schools, banks, hospitals and HR teams depend on. Lately, with a lot of AI.',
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
  { ai: true, title: 'Half playground, half power tool', label: 'AI · Ongoing · Everywhere', text: 'I try every new model the week it comes out and plug the good ones into how I work. Some become odd little experiments, some become real products.' },
  { title: 'Today', company: 'Qubstudio', years: '2023 — Now', role: 'Lead Product Designer', text: 'I lead a design team at Qubstudio and take on the complex products: safety platforms, banking apps, design systems, HR tools and AI.' },
  { title: 'Growing a team', company: 'Qubstudio', years: '2021 — 2025', role: 'Product Designer + Design Manager', text: 'I managed ten designers without stepping away from my own product work. The competency matrix I built turned “How do I grow?” into a map.' },
  { title: 'The deep-end years', company: 'Qubstudio', years: '2020 — 2023', role: 'Product Designer', text: 'Dashboards, SaaS platforms and mobile apps for fintech, healthcare and safety clients, each one from research to handoff.' },
  { title: 'Where the fundamentals stuck', company: 'PettersonApps', years: '2017 — 2020', role: 'UX/UI Designer', text: 'Wireframes, prototypes and usability tests where real people bravely tried my designs.' },
  { title: 'First design job', company: 'Thinkmobiles', years: '2016 — 2017', role: 'UX Designer', text: 'Political science didn’t lead anywhere, and the factory led somewhere I didn’t want to stay. A design course did the trick: Thinkmobiles hired me straight after. First year: layouts, flows, prototypes, and watching how senior designers made their calls.' },
];

/** Design Lab items. h = placeholder height ratio for the masonry. */
/** Design Lab items. Empty for now: the Lab shows a WIP block until the first real item goes in.
 *  h = height / width of its tile, hue = placeholder colour, demo = a "Demo" chip on it. */
export const labItems: { title: string; h: number; hue: number; demo?: boolean }[] = [];
