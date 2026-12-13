// Honu · cockpit video: Overview → KPIs view → back. Plates (Figma, 2×, transparent) + DOM numbers/toggle + one GSAP timeline.
// Positions come from atlas.json (screen coordinates of the 1440×1024 design). Timings are in T below.
import { gsap } from '../../node_modules/gsap/index.js';

// ?cover: just the 1440×1024 screen, no backdrop, a soft touch dot for the cursor (the cover's tablet, mockups/honu-cover/pool)
const COVER = new URLSearchParams(location.search).has('cover');
const SIZE = COVER ? [1440, 1024] : [2000, 1250], FPS = 60, SCALE = COVER ? 1 : 1.1;
const RECORD = new URLSearchParams(location.search).has('record');
const { manifest, nums } = await (await fetch('atlas.json')).json();
const M = Object.fromEntries(manifest.map(m => [m.name, m]));

// easing (design system): out = reveals, io = layout/page, ui = hovers, in = exits
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
  return p => { if (p <= 0) return 0; if (p >= 1) return 1; let t = p;
    for (let i = 0; i < 8; i++) { const e = X(t) - p, d = dX(t); if (Math.abs(e) < 1e-6 || !d) break; t -= e / d; } return Y(Math.min(1, Math.max(0, t))); };
}
const E = { out: bezier(.16, 1, .3, 1), io: bezier(.45, 0, .15, 1), ui: bezier(.215, .61, .355, 1), in: bezier(.5, 0, .75, 0), pop: bezier(.34, 1.4, .64, 1) };

// ── DOM ──
const $ = (tag, cls, parent, css) => { const e = document.createElement(tag); if (cls) e.className = cls; if (css) Object.assign(e.style, css); parent && parent.appendChild(e); return e; };
const stage = document.getElementById('stage');
Object.assign(stage.style, { width: SIZE[0] + 'px', height: SIZE[1] + 'px' });
const blobs = [
  { c: 'rgba(127,213,178,.42)', x: -260, y: -320, s: 1100 },   // finance mint
  { c: 'rgba(108,169,240,.34)', x: 1250, y: -420, s: 1150 },   // sky
  { c: 'rgba(220,169,240,.40)', x: 1300, y: 640, s: 1100 },    // operational lilac
  { c: 'rgba(251,211,176,.42)', x: -300, y: 700, s: 1000 },    // sales peach
].map(b => Object.assign($('div', 'blob', stage, { left: b.x + 'px', top: b.y + 'px', width: b.s + 'px', height: b.s + 'px', background: `radial-gradient(circle, ${b.c}, rgba(255,255,255,0) 70%)` }), { b }));
const frame = $('div', '', stage); frame.id = 'frame';
const FX = (SIZE[0] - 1440) / 2, FY = (SIZE[1] - 1024) / 2;   // frame scales around its centre
$('div', '', frame).id = 'glass';
const screen = $('div', '', frame); screen.id = 'screen';

const plate = (name, parent = screen) => { const m = M[name]; const d = $('div', 'el', parent, { left: m.sx + 'px', top: m.sy + 'px', width: m.sw + 'px', height: m.sh + 'px' });
  const img = $('img', '', d); img.src = 'plates/' + name + '.png'; d.m = m; return d; };
const origin = (el, x, y) => { el.style.transformOrigin = `${x - el.m.sx}px ${y - el.m.sy}px`; return el; };

// cards (DOM, so the overview card can change width)
const card = $('div', 'card', screen, { left: '128px', top: '96px', height: '904px', width: '1288px' });
const nav = plate('nav'), date = plate('date'), avatar = plate('avatar'), showside = plate('showside'), hideside = plate('hideside'), search = plate('search');
// toggle
const toggle = $('div', '', screen); toggle.id = 'toggle';
const pill = $('div', '', toggle); pill.id = 'pill';
const lblO = $('span', '', toggle), lblK = $('span', '', toggle); lblO.textContent = 'Overview'; lblK.textContent = 'KPIs view';
const TG = { O: { x: 650, pill: [5, 118], k: [127, 112] }, K: { x: 442, pill: [124, 115], o: [5, 115] } };

// overview
const PO = [772, 512];                                       // pie centre
const otabs = plate('otabs'), ring = origin(plate('ring'), ...PO), well = origin(plate('well'), ...PO);
const oKeys = ['fin', 'sal', 'ops'];
const oGlow = oKeys.map(k => origin(plate('o_' + k + '_glow'), ...PO)), oSl = oKeys.map(k => origin(plate('o_' + k), ...PO));
const oHub = origin(plate('o_hub'), ...PO), oLogo = origin(plate('o_logo'), ...PO);
const stems = [0, 1, 2].map(i => { const s = plate(`pin${i}_stem`); s.style.transformOrigin = '50% 47px'; return s; });   // stem starts under the pill (pill 49 px, overlaps 2)
const pills = [0, 1, 2].map(i => plate(`pin${i}_pill`));
const titles = ['fin_title', 'sal_title', 'ops_title'].map(n => plate(n));
const mets = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => plate('m' + i));
// kpis view
const PK = [564, 546];                                       // wheel centre
const side = ['prod', 'sugtoday', 'suggs'].map(n => plate(n));
const detail = ['kdetail', 'kother'].map(n => plate(n));       // KPI side panel after a click on a segment
const pop = plate('kpop'); Object.assign(pop.style, { transformOrigin: '80% 100%', zIndex: 5 });
const kpis = [0, 1, 2].map(i => plate('kpi' + i));
const base = origin(plate('base'), ...PK), tracks = origin(plate('tracks'), ...PK);
const kGlow = oKeys.map(k => origin(plate('k_' + k + '_glow'), ...PK)), kSl = oKeys.map(k => origin(plate('k_' + k), ...PK));
const wedge = origin(plate('k_sal'), ...PK);                  // hover: one Sales wedge (40°–60°), isolated with a conic mask
const lbls = Array.from({ length: 18 }, (_, i) => plate('lbl' + i));
const kHub = origin(plate('k_hub'), ...PK), kLogo = origin(plate('k_logo'), ...PK);
const conicAt = (el, c) => `${c[0] - el.m.sx}px ${c[1] - el.m.sy}px`;
// angle of each % label around the wheel (0 = up, clockwise), for the sweep
const lblAng = lbls.map(l => { const x = l.m.sx + l.m.sw / 2 - PK[0], y = l.m.sy + l.m.sh / 2 - PK[1]; return (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360; });

// live numbers
const RIGHT = new Set(['m0', 'm1', 'm3', 'm4', 'm5', 'm8', 'kpi0', 'kpi1', 'kpi2']);
const numEls = nums.map(n => {
  const e = $('div', 'num', screen, { top: n.y + 'px', height: n.h + 'px', fontSize: n.size + 'px', lineHeight: n.h + 'px', letterSpacing: (n.ls / 100 * n.size) + 'px' });
  if (RIGHT.has(n.item)) Object.assign(e.style, { right: (1440 - n.x - n.w) + 'px', textAlign: 'right' }); else e.style.left = n.x + 'px';
  const mt = n.text.match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/); const val = +mt[2].replace(/,/g, ''), dec = (mt[2].split('.')[1] || '').length;
  return { e, n, pre: mt[1], suf: mt[3], val, dec, comma: mt[2].includes(','), p: 1, host: n.item.startsWith('kpi') ? kpis[+n.item.slice(3)] : mets[+n.item.slice(1)] };
});
const fmt = (v, d, comma) => { let s = v.toFixed(d); if (comma) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); return s; };

// cursor (stage space)
const cursor = $('div', 'cursor', stage);
cursor.innerHTML = `<div class="ring"></div><svg width="46" height="46" viewBox="0 0 30 30"><path d="M6 3.5 L6 24 L11.2 19.2 L14.8 27 L18.6 25.3 L15 17.6 L22 17.4 Z" fill="#1c1c1e" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>`;

if (COVER) { document.body.classList.add('cover'); cursor.innerHTML = '<div class="ring"></div>'; }

// ── state ──
const st = { tog: 0, card: 0, sweep: 0, hover: 0, cur: { x: 1180, y: 860, o: 0, press: 0, ring: 0 } };
const S = (el, v) => gsap.set(el, v);

// initial (hidden)
S([pop, ...detail, nav, date, avatar, showside, hideside, search, toggle, card, otabs, ring, well, ...oGlow, ...oSl, oHub, oLogo, ...stems, ...pills, ...titles, ...mets,
  ...side, ...kpis, base, tracks, ...kGlow, ...kSl, wedge, ...lbls, kHub, kLogo], { opacity: 0 });
S(frame, { x: FX, y: FY + 70, scale: SCALE * .97, opacity: 0, transformOrigin: '50% 50%' });

// ── timeline ──
const tl = gsap.timeline({ paused: true });
const T = { intro: 0, toK: 4.55, hover: 8.0, click: 8.75, details: 9.75, toO: 12.7, out: 15.55, end: 16.25 };

// intro: frame rises, chrome, card
tl.to(frame, { y: FY, scale: SCALE, opacity: 1, duration: 1.0, ease: E.out }, .05);
tl.fromTo(nav, { x: -24 }, { x: 0, opacity: 1, duration: .8, ease: E.out }, .3);
tl.fromTo([date, toggle, showside, avatar], { y: -12 }, { y: 0, opacity: 1, duration: .7, ease: E.out, stagger: .07 }, .4);
tl.fromTo(card, { scale: .985 }, { scale: 1, opacity: 1, duration: .8, ease: E.out }, .45);

function overviewIn(t, fast = 1) {
  const f = d => d * fast;
  tl.fromTo(otabs, { y: 10 }, { y: 0, opacity: 1, duration: f(.6), ease: E.out }, t);
  tl.fromTo([ring, well], { scale: .86 }, { scale: 1, opacity: 1, duration: f(.9), ease: E.out, stagger: .06 }, t + f(.05));
  oSl.forEach((s, i) => tl.fromTo(s, { scale: 0, rotation: -14 }, { scale: 1, rotation: 0, opacity: 1, duration: f(1.0), ease: E.out }, t + f(.25 + i * .14)));
  oGlow.forEach((g, i) => tl.fromTo(g, { scale: .6 }, { scale: 1, opacity: 1, duration: f(1.1), ease: E.out }, t + f(.45 + i * .14)));
  tl.fromTo(oHub, { scale: .3 }, { scale: 1, opacity: 1, duration: f(.7), ease: E.pop }, t + f(.75));
  tl.fromTo(oLogo, { scale: .5, rotation: -60 }, { scale: 1, rotation: 0, opacity: 1, duration: f(.8), ease: E.out }, t + f(.85));
  stems.forEach((s, i) => tl.fromTo(s, { scaleY: 0 }, { scaleY: 1, opacity: 1, duration: f(.5), ease: E.out }, t + f(1.15 + i * .12)));
  pills.forEach((p, i) => tl.fromTo(p, { y: -18, scale: .92 }, { y: 0, scale: 1, opacity: 1, duration: f(.7), ease: E.pop }, t + f(1.1 + i * .12)));
  // metric columns: titles, then each metric; numbers count up from 0
  titles.forEach((e, i) => tl.fromTo(e, { y: 12 }, { y: 0, opacity: 1, duration: f(.6), ease: E.out }, t + f(.3 + [0, .08, .5][i])));
  const order = [0, 3, 1, 4, 2, 5, 6, 7, 8];
  order.forEach((mi, k) => { const at = t + f(.45 + (mi >= 6 ? .55 + (mi - 6) * .08 : k * .08));
    tl.fromTo(mets[mi], { y: 14 }, { y: 0, opacity: 1, duration: f(.7), ease: E.out }, at);
    const ne = numEls.find(n => n.n.item === 'm' + mi); tl.fromTo(ne, { p: 0 }, { p: 1, duration: f(1.3), ease: E.out }, at); });
}
function overviewOut(t) {
  tl.to(pills, { y: -12, opacity: 0, duration: .3, ease: E.in, stagger: .04 }, t);
  tl.to(stems, { scaleY: 0, opacity: 0, duration: .3, ease: E.in, stagger: .04 }, t + .02);
  tl.to([oLogo, oHub], { scale: .4, opacity: 0, duration: .35, ease: E.in }, t + .08);
  tl.to(oGlow, { opacity: 0, duration: .25, ease: E.in }, t + .05);
  tl.to(oSl, { scale: 0, rotation: 10, opacity: 0, duration: .45, ease: E.in, stagger: .05 }, t + .12);
  tl.to([ring, well], { scale: .88, opacity: 0, duration: .4, ease: E.in }, t + .25);
  tl.to([titles[0], ...mets.slice(0, 3)], { x: -20, opacity: 0, duration: .35, ease: E.in, stagger: .03 }, t);
  tl.to([titles[1], ...mets.slice(3, 6)], { x: 20, opacity: 0, duration: .35, ease: E.in, stagger: .03 }, t);
  tl.to([titles[2], ...mets.slice(6)], { y: 16, opacity: 0, duration: .35, ease: E.in, stagger: .03 }, t + .05);
  tl.to([otabs, showside], { opacity: 0, duration: .25, ease: E.in }, t);
  tl.set([...pills, ...stems, oLogo, oHub, ...oSl, ring, well, ...titles, ...mets], { x: 0, y: 0 }, t + .8);
}
function kpisIn(t) {
  tl.fromTo([search, hideside], { y: -10 }, { y: 0, opacity: 1, duration: .6, ease: E.out, stagger: .05 }, t + .1);
  side.forEach((s, i) => tl.fromTo(s, { x: 70 }, { x: 0, opacity: 1, duration: .9, ease: E.out }, t + .15 + i * .1));
  tl.fromTo(base, { scale: .86 }, { scale: 1, opacity: 1, duration: .9, ease: E.out }, t);
  tl.to(tracks, { opacity: 1, duration: .6, ease: E.ui }, t + .15);
  tl.set([...kSl, ...kGlow], { opacity: 1 }, t + .3);
  tl.fromTo(st, { sweep: 0 }, { sweep: 360, duration: 1.25, ease: E.io }, t + .3);
  tl.fromTo(kHub, { scale: .3 }, { scale: 1, opacity: 1, duration: .7, ease: E.pop }, t + .55);
  tl.fromTo(kLogo, { scale: .5, rotation: -60 }, { scale: 1, rotation: 0, opacity: 1, duration: .8, ease: E.out }, t + .65);
  kpis.forEach((k, i) => { const at = t + .35 + i * .12; tl.fromTo(k, { y: 14 }, { y: 0, opacity: 1, duration: .7, ease: E.out }, at);
    tl.fromTo(numEls.find(n => n.n.item === 'kpi' + i), { p: 0 }, { p: 1, duration: 1.2, ease: E.out }, at); });
}
function kpisOut(t) {
  tl.to([...detail, ...side], { x: 60, opacity: 0, duration: .4, ease: E.in, stagger: .05 }, t);
  tl.to([search, hideside], { opacity: 0, duration: .25, ease: E.in }, t);
  tl.to(kpis, { y: 12, opacity: 0, duration: .3, ease: E.in, stagger: .04 }, t);
  tl.to([kLogo, kHub], { scale: .4, opacity: 0, duration: .3, ease: E.in }, t + .05);
  tl.to(st, { sweep: 0, duration: .55, ease: E.in }, t + .05);
  tl.to([tracks, base], { scale: .9, opacity: 0, duration: .4, ease: E.in }, t + .25);
  tl.set([...side, ...detail, ...kpis, tracks, base, ...kSl, ...kGlow], { x: 0, y: 0, scale: 1, opacity: 0 }, t + .75);
}
const toggleTo = (t, k) => { tl.to(st, { tog: k, duration: .7, ease: E.io }, t); tl.to(st, { card: k, duration: .8, ease: E.io }, t + .2); };
const move = (t, x, y, d = .9) => tl.to(st.cur, { x, y, duration: d, ease: E.io }, t);
const click = t => { tl.to(st.cur, { press: 1, duration: .08, ease: E.ui }, t); tl.to(st.cur, { press: 0, duration: .18, ease: E.ui }, t + .08);
  tl.fromTo(st.cur, { ring: 0 }, { ring: 1, duration: .5, ease: E.out, immediateRender: false }, t); };

overviewIn(.75);
// → KPIs view
tl.to(st.cur, { o: 1, duration: .4, ease: E.ui }, T.toK - 1.0);
move(T.toK - 1.0, 833, 52);
click(T.toK);
toggleTo(T.toK + .05, 1);
overviewOut(T.toK + .05);
kpisIn(T.toK + .7);
move(T.toK + .35, 760, 300, 1.4);
// hover one KPI segment
move(T.hover - .8, 708, 438, .8);
tl.to(st, { hover: 1, duration: .45, ease: E.ui }, T.hover);
// click a segment: its popover; click "See details": the side panel swaps to this KPI
click(T.click);
tl.fromTo(pop, { y: 10, scale: .92 }, { y: 0, scale: 1, opacity: 1, duration: .55, ease: E.pop }, T.click + .05);
move(T.click + .35, 478, 399, .6);
click(T.details);
tl.to(pop, { scale: .96, opacity: 0, duration: .3, ease: E.in }, T.details + .12);
tl.to(side, { x: 50, opacity: 0, duration: .3, ease: E.in, stagger: .04 }, T.details + .05);
detail.forEach((d, i) => tl.fromTo(d, { x: 70 }, { x: 0, opacity: 1, duration: .9, ease: E.out }, T.details + .45 + i * .12));
tl.set(side, { x: 0 }, T.details + .7);
move(T.details + .6, 1150, 640, 1.3);
tl.to(st, { hover: 0, duration: .35, ease: E.ui }, T.toO - 1.1);
// → back to Overview
move(T.toO - 1.0, 504, 52);
click(T.toO);
toggleTo(T.toO + .05, 0);
kpisOut(T.toO + .05);
tl.to(showside, { opacity: 1, duration: .5, ease: E.out }, T.toO + .8);
overviewIn(T.toO + .4, .85);
tl.to(st.cur, { x: 1200, y: 1060, o: 0, duration: 1.0, ease: E.io }, T.toO + .5);
// outro: the whole screen settles away, so the loop restarts on the rise
tl.to(frame, { y: FY + 50, scale: SCALE * .975, opacity: 0, duration: .7, ease: E.in }, T.out);
tl.set({}, {}, T.end);

// ── render (things GSAP doesn't own) ──
const lerp = (a, b, t) => a + (b - a) * t;
function render() {
  const t = tl.time(), D = T.end;
  blobs.forEach((b, i) => { const a = (t / D) * Math.PI * 2 + i * 1.7; b.style.transform = `translate(${Math.cos(a) * 40}px, ${Math.sin(a) * 30}px)`; });
  // toggle + card
  const g = st.tog;
  toggle.style.left = lerp(TG.O.x, TG.K.x, st.card) + 'px';
  pill.style.left = lerp(TG.O.pill[0], TG.K.pill[0], g) + 'px'; pill.style.width = lerp(TG.O.pill[1], TG.K.pill[1], g) + 'px';
  Object.assign(lblO.style, { left: lerp(5, TG.K.o[0], g) + 'px', width: lerp(118, TG.K.o[1], g) + 'px', fontWeight: Math.round(lerp(600, 400, g)), color: g < .5 ? '#fff' : '#1c1c1e' });
  Object.assign(lblK.style, { left: lerp(TG.O.k[0], 124, g) + 'px', width: lerp(TG.O.k[1], 115, g) + 'px', fontWeight: Math.round(lerp(400, 600, g)), color: g > .5 ? '#fff' : '#1c1c1e' });
  card.style.width = lerp(1288, 872, st.card) + 'px';
  // wheel sweep (clockwise from 12 o'clock), labels pop as the sweep passes them
  const sw = st.sweep, F = 14;
  for (const el of [...kSl, ...kGlow]) {
    const m = sw >= 360 ? 'none' : `conic-gradient(from 0deg at ${conicAt(el, PK)}, #000 ${Math.max(0, sw - F)}deg, transparent ${sw}deg)`;
    el.style.webkitMaskImage = el.style.maskImage = m;
  }
  lbls.forEach((l, i) => { const k = Math.min(1, Math.max(0, (sw - lblAng[i] - 4) / 22)); l.style.opacity = k * (1 - .55 * st.hover * (i === 8 ? 0 : 1)); l.style.transform = `scale(${.8 + .2 * k})`; });
  // hover: one segment lifts, the rest dims
  const h = st.hover;
  [...kSl, ...kGlow].forEach(el => { if (sw >= 360 || h > 0) el.style.filter = h > 0 ? `saturate(${1 - .55 * h}) opacity(${1 - .55 * h})` : ''; });
  wedge.style.opacity = h; wedge.style.transform = `scale(${1 + .045 * h})`;
  wedge.style.webkitMaskImage = wedge.style.maskImage = `conic-gradient(from 0deg at ${conicAt(wedge, PK)}, transparent 40deg, #000 40deg 60deg, transparent 60deg)`;
  wedge.style.filter = `drop-shadow(0 ${10 * h}px ${18 * h}px rgba(227,91,192,${.35 * h}))`;
  // numbers follow their plate's opacity/transform
  for (const n of numEls) { const host = n.host; n.e.style.opacity = host.style.opacity; n.e.style.transform = host.style.transform;
    const s = n.pre + fmt(n.val * n.p, n.dec, n.comma) + n.suf; if (n.e._t !== s) { n.e.textContent = s; n.e._t = s; } }
  // cursor: screen coords → stage
  const c = st.cur, fx = gsap.getProperty(frame, 'x'), fy = gsap.getProperty(frame, 'y'), fs = gsap.getProperty(frame, 'scale');
  const ox = 720 * (1 - fs) + fx, oy = 512 * (1 - fs) + fy;  // frame scales around its centre
  cursor.style.transform = `translate(${ox + c.x * fs - 9}px, ${oy + c.y * fs - 5}px) scale(${1 - .14 * c.press})`;
  cursor.style.opacity = c.o; cursor.style.setProperty('--ring', c.ring.toFixed(3));
}

await document.fonts.load('400 40px Urbanist'); await document.fonts.load('600 16px Urbanist');
await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
window.__scene = { duration: T.end, fps: FPS, size: SIZE, seek(t) { tl.seek(t, false); render(); } };
tl.seek(0); render();
window.__ready = true;

if (!RECORD) {
  document.body.classList.add('preview');
  const fit = () => { const k = Math.min(innerWidth / SIZE[0], (innerHeight - 56) / SIZE[1]); stage.style.transform = `scale(${k})`; };
  fit(); addEventListener('resize', fit);
  const bar = document.getElementById('bar'), btn = bar.querySelector('button'), range = bar.querySelector('input'), lab = bar.querySelector('span');
  range.max = T.end; let playing = true, last = performance.now();
  btn.onclick = () => { playing = !playing; btn.textContent = playing ? 'Pause' : 'Play'; };
  addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); btn.onclick(); } });
  range.oninput = () => { playing = false; btn.textContent = 'Play'; tl.seek(+range.value); render(); };
  const loop = now => { const dt = (now - last) / 1000; last = now;
    if (playing) { let t = tl.time() + dt; if (t > T.end) t = 0; tl.seek(t, false); render(); range.value = t; lab.textContent = t.toFixed(2) + 's'; }
    requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
