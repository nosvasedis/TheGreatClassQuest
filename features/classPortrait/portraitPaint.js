// features/classPortrait/portraitPaint.js: paints the class portrait: the place, the light on every hero, what is in
// front, and the name ribbon. The window shows these layers one over the other; the saved photo lays the same
// layers on one canvas. `k` is always pixels for one unit of the plan (portraitPlan.mjs#SHAPES).
import { heroPicture } from '../heroArt/element.js';
import logo from '../../assets/great-class-quest-logo.svg?url&no-inline';
import { FEET, FRAME, seeded, SHAPES } from './portraitPlan.mjs';
import { forgetPortraits, paintFrame } from './portraitFrame.js';
import { airOf, PLACES, villageAt } from './portraitPlaces.mjs';

const village = import.meta.glob(['../../assets/home-village/{wide,glade,foot}-*.avif', '../../assets/home-village/cloud-*.avif'], { eager: true, query: '?url&no-inline', import: 'default' });
const rooms = import.meta.glob('../../assets/home-house/room-*-day.avif', { eager: true, query: '?url&no-inline', import: 'default' });
const fair = import.meta.glob('../../assets/ceremony/art/castle-sunset.webp', { eager: true, query: '?url&no-inline', import: 'default' });
const read = new Map();
/** A picture, read once. The room keeps the last few only. */
function picture(url) {
    if (!read.has(url)) { const im = new Image(); im.src = url; read.set(url, im.decode().then(() => im).catch((e) => { read.delete(url); throw e; })); if (read.size > 14) read.delete(read.keys().next().value); }
    return read.get(url);
}
export const forgetPictures = () => { read.clear(); forgetPortraits(); };
export const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const pen = (cv) => { const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; return g; };
const rgb = (c, a) => `rgb(${c} / ${a})`;
function glow(g, x, y, r, colour, a) { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, rgb(colour, a)); l.addColorStop(0.45, rgb(colour, a * 0.4)); l.addColorStop(1, rgb(colour, 0)); g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); }
/** A soft picture: drawn small and large again, which every browser can do. */
function soft(im, w, h, by) { const small = canvasOf(w / by, h / by); pen(small).drawImage(im, 0, 0, small.width, small.height); return small; }

// ─── Behind the heroes ───────────────────────────────────────────────────────
async function paintSky(g, light, W, H, rnd) {
    const l = g.createLinearGradient(0, 0, 0, H * 0.62); light.sky.forEach((c, i) => l.addColorStop(i / 2, c)); g.fillStyle = l; g.fillRect(0, 0, W, H);
    if (light.stars) for (let i = 0; i < 150; i++) { const x = rnd() * W; const y = rnd() ** 1.3 * H * 0.5; const r = 0.7 + rnd() ** 3 * 2.6; g.fillStyle = rgb('255 250 230', 0.35 + rnd() * 0.6); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (r > 2) glow(g, x, y, r * 7, '220 225 255', 0.35); }
    const [sx, sy, colour, a] = light.sun; glow(g, sx * W, sy * H, Math.max(W, H) * 0.6, colour, a);
    if (light.moon) { const x = light.moon[0] * W; const y = light.moon[1] * H; const r = W * 0.036; const m = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); m.addColorStop(0, '#fffef2'); m.addColorStop(1, '#ecd9a4'); g.fillStyle = m; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    const clouds = await Promise.all([0, 1, 2, 3].map((i) => picture(village[`../../assets/home-village/cloud-${i}.avif`])));
    [[0.02, 0.05, 0.2], [0.33, 0.02, 0.15], [0.5, 0.13, 0.12], [0.86, 0.09, 0.2]].forEach(([x, y, s], i) => { const im = clouds[i]; const w = s * W * 1.1; g.globalAlpha = light.cloud * 0.9; g.drawImage(im, x * W, y * H, w, (w * im.naturalHeight) / im.naturalWidth); }); g.globalAlpha = 1;
}
/** A far picture, a little out of focus, whose lower edge melts into what is painted under it. */
function melted(im, w, h, from) { const cv = soft(im, w, h, 1.15); const g = pen(cv); const y = cv.height * from; g.globalCompositeOperation = 'destination-out'; const melt = g.createLinearGradient(0, y, 0, cv.height * 0.985); melt.addColorStop(0, 'rgb(0 0 0 / 0)'); melt.addColorStop(1, 'rgb(0 0 0 / 1)'); g.fillStyle = melt; g.fillRect(0, y, cv.width, cv.height - y); return cv; }
async function paintVillage(g, place, month, S) {
    const { w: W, h: H } = S; const look = villageAt(month, place); const at = (n) => picture(village[`../../assets/home-village/${n}-${look}.avif`]); const [far, glade] = await Promise.all([at('wide'), at('glade')]);
    // The village as large as the picture asks, the castle in its upper right; below it the meadow comes nearer.
    const tall = Math.max(W * 1.1 * (far.naturalHeight / far.naturalWidth), H * 0.66); const wide = (tall * far.naturalWidth) / far.naturalHeight; const castle = W > H ? 0.745 : 0.74; const left = Math.min(0, Math.max(W - wide, castle * W - 0.655 * wide)); const top = H * (W > H ? -0.015 : 0.03); const foot = top + tall;
    const gw = Math.max(W * 1.25, (H - foot + tall * 0.2) * 1.7); const gh = (gw * glade.naturalHeight) / glade.naturalWidth; const from = foot - tall * 0.2;
    g.drawImage(soft(glade, gw, gh, 1.6), (W - gw) * 0.62, from - gh * 0.12, gw, gh);
    g.drawImage(melted(far, wide, tall, 0.8), left, top, wide, tall);
}
/** The place itself. */
export async function paintBack(cv, { place, month, room = 'hearth', shape }, k) {
    const S = SHAPES[shape]; const { w: W, h: H } = S; const P = PLACES[place]; const light = P.light; const rnd = seeded(11); const g = pen(cv); g.setTransform(k, 0, 0, k, 0, 0);
    if (place === 'room') {
        const im = await picture(rooms[`../../assets/home-house/room-${room}-day.avif`]); const l = g.createLinearGradient(0, 0, 0, H * 0.6); light.sky.forEach((c, i) => l.addColorStop(i / 2, c)); g.fillStyle = l; g.fillRect(0, 0, W, H);
        const tall = Math.max(H * 1.04, W * 1.02 * (im.naturalHeight / im.naturalWidth)); const wide = (tall * im.naturalWidth) / im.naturalHeight; g.drawImage(soft(im, wide, tall, 1.35), (W - wide) / 2, H * 0.0 - (tall - H) * 0.3, wide, tall); glow(g, W * 0.5, H * 0.2, W * 0.62, '255 226 160', 0.3);
    } else if (place === 'castle') {
        await paintSky(g, light, W, H, rnd); const [im, lawn] = await Promise.all([picture(Object.values(fair)[0]), picture(village['../../assets/home-village/glade-june-golden.avif'])]); const tall = Math.max(H * (W > H ? 0.94 : 0.6), W * 1.02 * (im.naturalHeight / im.naturalWidth)); const wide = (tall * im.naturalWidth) / im.naturalHeight; const y = W > H ? H * 0.05 : H * 0.14;
        const lw = Math.max(W * 1.3, H); g.drawImage(soft(lawn, lw, lw * 0.6, 1.6), (W - lw) * 0.6, y + tall * 0.8, lw, lw * 0.6); g.drawImage(melted(im, wide, tall, 0.86), (W - wide) / 2, y, wide, tall);
    } else { await paintSky(g, light, W, H, rnd); await paintVillage(g, place, month, S); }
    // The light over the land, a haze behind the group and a quiet shade below.
    const [sx, sy, colour, a] = light.sun || [0.5, 0.1, '255 240 200', 0.3]; g.globalCompositeOperation = 'soft-light'; glow(g, sx * W, sy * H, Math.max(W, H) * 0.95, colour, Math.min(1, a)); g.globalCompositeOperation = 'source-over'; glow(g, W / 2, H * 0.5, W * 0.6, light.warm[0], 0.12);
    const low = g.createLinearGradient(0, H * 0.72, 0, H); low.addColorStop(0, rgb(light.dusk[0], 0)); low.addColorStop(1, rgb(light.dusk[0], 0.28)); g.fillStyle = low; g.fillRect(0, H * 0.7, W, H * 0.3);
}

// ─── The heroes ──────────────────────────────────────────────────────────────
/** One hero in the light of the place, on a square canvas as large as its paper. Around it a little shade, so that the rows stand apart. */
export async function paintHero(cast, person, place, px) {
    // A portrait is never turned round and keeps its own colours: only a breath of the light falls on it.
    if (cast.picture) return lit(await paintFrame(cast, person, px), { ...person, flip: false }, place, px, 0.45);
    const bmp = await createImageBitmap(await heroPicture(cast.hero, px, { frame: 'stand', bare: true, pose: cast.pose })); const cv = lit(bmp, person, place, px); bmp.close?.(); return cv;
}
export async function paintPet(url, person, place, px) { const im = new Image(); im.src = url; await im.decode(); return lit(im, person, place, px, 0.75); }
function lit(im, person, place, px, much = 1) {
    const light = PLACES[place].light; const cv = canvasOf(px, px); const g = pen(cv); g.save(); if (person.flip) { g.translate(px, 0); g.scale(-1, 1); } g.drawImage(im, 0, 0, px, px); g.restore();
    g.globalCompositeOperation = 'source-atop'; const fall = g.createLinearGradient(px * 0.2, px * 0.05, px * 0.6, px * 0.98); fall.addColorStop(0, rgb(light.warm[0], light.warm[1] * 1.2 * much)); fall.addColorStop(0.5, rgb(light.warm[0], light.warm[1] * 0.35)); fall.addColorStop(1, rgb(light.dusk[0], light.dusk[1] * much)); g.fillStyle = fall; g.fillRect(0, 0, px, px);
    const far = Math.min(4, Math.max(0, Math.floor(person.row || 0))) * 0.022; g.fillStyle = rgb(light.dusk[0], light.dusk[1] * 0.06 + far * (place === 'night' ? 1.4 : 0.7)); g.fillRect(0, 0, px, px);
    const s = px / 13; const small = canvasOf(px / s + 8, px / s + 8); const q = pen(small); q.drawImage(cv, 4, 4, px / s, px / s); q.globalCompositeOperation = 'source-in'; q.fillStyle = rgb(light.ground, 1); q.fillRect(0, 0, small.width, small.height);
    g.globalCompositeOperation = 'destination-over'; g.globalAlpha = 0.34; const grown = soft(small, small.width * 4, small.height * 4, 1); g.drawImage(grown, -4 * s, -4 * s + px * 0.008, small.width * s, small.height * s); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; return cv;
}
/** The shadow on the ground; one who is in the air leaves a smaller, softer one, one who flies none. */
export function paintShadow(g, person, lift, place) {
    if (person.air) return; const { x, y, paper } = person; const away = Math.min(1, lift * 4); const colour = PLACES[place].light.ground; g.save(); g.translate(x + paper * 0.03, y - paper * 0.005); g.scale(1, 0.24); const r = paper * (0.25 - away * 0.05); const l = g.createRadialGradient(0, 0, 0, 0, 0, r); l.addColorStop(0, rgb(colour, 0.62 - away * 0.25)); l.addColorStop(0.5, rgb(colour, 0.34 - away * 0.12)); l.addColorStop(1, rgb(colour, 0)); g.fillStyle = l; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
}
/** Where the square of a hero goes: left, top and size in units. */
export const squareOf = ({ x, y, paper }, lift = 0) => ({ left: x - paper / 2, top: y - paper * FEET - lift * paper, size: paper });

// ─── In front ────────────────────────────────────────────────────────────────
const CONFETTI = ['#ffcf4d', '#f26b8f', '#5cc8f2', '#8ed85f', '#b08af0', '#ff9a4d'];
function paintAir(g, what, W, H, place, party) {
    const rnd = seeded(23); const edge = () => { const t = rnd(); return t < 0.5 ? rnd() * 0.26 : 1 - rnd() * 0.26; };
    const many = party ? 110 : { snow: 90, petals: 34, leaves: 26, fireflies: 40, motes: 46 }[what];
    for (let i = 0; i < many; i++) {
        const x = (party ? rnd() : edge()) * W; const y = (party ? rnd() ** 1.5 * 0.95 : rnd()) * H; const s = 0.5 + rnd() ** 2 * 1.4; g.save(); g.translate(x, y); g.rotate(rnd() * 6.3);
        if (party) { const c = CONFETTI[i % 6]; const w = 9 * s; const h = 5.5 * s; const l = g.createLinearGradient(-w, 0, w, 0); l.addColorStop(0, '#fff'); l.addColorStop(0.35, c); l.addColorStop(1, c); g.globalAlpha = 0.95; g.fillStyle = l; g.transform(1, 0.3 * rnd(), 0, 1, 0, 0); if (i % 3) g.fillRect(-w / 2, -h / 2, w, h); else { g.beginPath(); g.ellipse(0, 0, w * 0.42, w * 0.34, 0, 0, 7); g.fill(); } }
        else if (what === 'snow') glow(g, 0, 0, 7 * s, '255 255 255', 0.95);
        else if (what === 'petals' || what === 'leaves') { const [a, b] = what === 'petals' ? ['#ffe3ee', '#f59abb'] : [['#ffd069', '#e0722a'], ['#ff9a5a', '#c23a26']][i % 2]; const l = g.createLinearGradient(-8 * s, 0, 8 * s, 0); l.addColorStop(0, a); l.addColorStop(1, b); g.globalAlpha = 0.92; g.fillStyle = l; g.beginPath(); g.moveTo(-9 * s, 0); g.quadraticCurveTo(0, -8 * s, 9 * s, 0); g.quadraticCurveTo(0, 6 * s, -9 * s, 0); g.fill(); }
        else { const c = place === 'night' ? '255 236 140' : '255 244 205'; glow(g, 0, 0, 13 * s, c, 0.75); g.fillStyle = rgb('255 255 245', 0.95); g.beginPath(); g.arc(0, 0, 1.5 * s, 0, 7); g.fill(); }
        g.restore();
    }
}
export const portraitFonts = () => Promise.all(['400 40px "Fredoka One"', '600 30px "Fredoka"', '600 30px "GCQ Round Greek"'].map((f) => document.fonts.load(f, 'Aa Ωω').catch(() => {})));
const TITLE = '"GCQ Line", "Fredoka One", "Fredoka", sans-serif'; const TEXT = '"GCQ Line", "Fredoka", sans-serif';
function star(g, x, y, r) { const face = g.createLinearGradient(x, y - r, x, y + r); face.addColorStop(0, '#fff6c9'); face.addColorStop(0.5, '#ffcf4d'); face.addColorStop(1, '#d98a1c'); g.fillStyle = face; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const q = i % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
const goldAcross = (g, x0, x1) => { const l = g.createLinearGradient(x0, 0, x1, 0); ['#b87516', '#ffe9a3', '#e0a02d', '#fff3c4', '#d08c20', '#ffe59a', '#b87516'].forEach((c, i) => l.addColorStop(i / 6, c)); return l; };
/** The silk ribbon with the name of the class and the seal of the Great Class Quest. */
async function paintRibbon(g, { title, sub }, W, H) {
    const s = Math.min(1, W / 1300) * (W < H ? 1.08 : 1); const high = 84 * s; const y = H - high - 25 * s; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let font = 45 * s; g.font = `400 ${font}px ${TITLE}`;
    const most = W * 0.66; while (g.measureText(title).width > most && font > 20 * s) { font *= 0.94; g.font = `400 ${font}px ${TITLE}`; } const name = g.measureText(title).width; g.font = `600 ${19 * s}px ${TEXT}`; const half = Math.max(name, g.measureText(sub).width, 250 * s) / 2 + 66 * s; const x0 = W / 2 - half; const x1 = W / 2 + half;
    const silk = (a, b, c) => { const l = g.createLinearGradient(0, y, 0, y + high); l.addColorStop(0, a); l.addColorStop(0.45, b); l.addColorStop(1, c); return l; };
    // The two ends hang behind and are cut like a swallow's tail.
    for (const d of [-1, 1]) { const at = d < 0 ? x0 : x1; const l = g.createLinearGradient(at, 0, at + d * 62 * s, 0); l.addColorStop(0, '#2c1c78'); l.addColorStop(1, '#6a4fcd'); g.fillStyle = l; g.beginPath(); g.moveTo(at - d * 22 * s, y + 15 * s); g.lineTo(at + d * 62 * s, y + 15 * s); g.lineTo(at + d * 40 * s, y + 15 * s + high * 0.46); g.lineTo(at + d * 62 * s, y + 13 * s + high * 0.93); g.lineTo(at - d * 22 * s, y + 13 * s + high * 0.93); g.closePath(); g.fill(); }
    const body = () => { g.beginPath(); g.roundRect(x0, y, half * 2, high, 24 * s); };
    g.save(); g.shadowColor = 'rgb(20 10 60 / .55)'; g.shadowBlur = 22 * s * g.getTransform().a; g.shadowOffsetY = 8 * s * g.getTransform().a; body(); g.fillStyle = silk('#9a7df0', '#6a4bd0', '#4530a0'); g.fill(); g.restore();
    g.save(); body(); g.clip(); const sheen = g.createLinearGradient(x0, y, x1, y + high); [[0, 0], [0.2, 0.22], [0.32, 0.02], [0.55, 0.2], [0.7, 0.02], [1, 0.14]].forEach(([at, a]) => sheen.addColorStop(at, rgb('255 255 255', a))); g.fillStyle = sheen; g.fillRect(x0, y, half * 2, high); g.restore();
    g.strokeStyle = goldAcross(g, x0, x1); g.lineWidth = 3 * s; g.beginPath(); g.roundRect(x0 + 5 * s, y + 5 * s, half * 2 - 10 * s, high - 10 * s, 19 * s); g.stroke();
    g.shadowColor = 'rgb(24 10 80 / .7)'; g.shadowBlur = 5 * s * g.getTransform().a; g.shadowOffsetY = 2 * s * g.getTransform().a; g.fillStyle = '#fff8dc'; g.font = `400 ${font}px ${TITLE}`; g.fillText(title, W / 2, y + 47 * s); g.fillStyle = '#ffe9ac'; g.font = `600 ${19 * s}px ${TEXT}`; g.fillText(sub, W / 2, y + 70 * s); g.shadowColor = 'transparent';
    star(g, x1 - 34 * s, y + high / 2, 15 * s); const seal = await picture(logo); const r = 50 * s; g.save(); g.shadowColor = 'rgb(20 10 60 / .5)'; g.shadowBlur = 14 * s * g.getTransform().a; g.fillStyle = goldAcross(g, x0 - r, x0 + r); g.beginPath(); g.arc(x0 + 6 * s, y + high / 2, r, 0, 7); g.fill(); g.restore(); g.save(); g.beginPath(); g.arc(x0 + 6 * s, y + high / 2, r - 4 * s, 0, 7); g.clip(); const q = (r - 4 * s) * 2 * 1.165; g.drawImage(seal, x0 + 6 * s - q / 2, y + high / 2 - q / 2, q, q); g.restore();
}
function paintNames(g, plan, names) {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const p of [...plan.people].sort((a, b) => b.row - a.row)) { const name = names.get(p.id); if (!name) continue; const f = Math.max(13, Math.min(24, p.paper * 0.062)); g.font = `600 ${f}px ${TEXT}`; const w = g.measureText(name).width + f * 1.1; const y = p.y - p.paper * (p.framed ? FRAME.up - p.frame * 0.5 : p.id === 'teacher' ? 0.24 : 0.17); const l = g.createLinearGradient(0, y - f, 0, y + f); l.addColorStop(0, '#fffdf4'); l.addColorStop(1, '#f6e3b4'); g.save(); g.shadowColor = 'rgb(40 20 60 / .5)'; g.shadowBlur = 6 * g.getTransform().a; g.shadowOffsetY = 2 * g.getTransform().a; g.fillStyle = l; g.beginPath(); g.roundRect(p.x - w / 2, y - f * 0.78, w, f * 1.56, f * 0.78); g.fill(); g.restore(); g.fillStyle = '#3d2b63'; g.fillText(name, p.x, y + f * 0.06); }
}
/** Everything before the heroes: the edge of the wood, what drifts in the air, the gold line, the names and the ribbon. */
export async function paintFront(cv, { place, month, shape, mood, plan, names = null, title, sub }, k) {
    const { w: W, h: H } = SHAPES[shape]; const g = pen(cv); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, 0, 0); const light = PLACES[place].light;
    if (PLACES[place].hour) { const im = await picture(village[`../../assets/home-village/foot-${villageAt(month, place)}.avif`]); const w = Math.max(W * 1.16, H * 1.05); const h = (w * im.naturalHeight) / im.naturalWidth; g.drawImage(soft(im, w, h, 1.8), (W - w) / 2, H - h * 0.74, w, h); }
    const dark = g.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.55, W / 2, H * 0.46, Math.hypot(W, H) * 0.58); dark.addColorStop(0, rgb(light.dusk[0], 0)); dark.addColorStop(1, rgb(light.ground, 0.42)); g.fillStyle = dark; g.fillRect(0, 0, W, H);
    if (light.sun && !light.moon) { g.globalCompositeOperation = 'screen'; glow(g, light.sun[0] * W, light.sun[1] * H * 0.4, W * 0.36, light.sun[2], 0.1); g.globalCompositeOperation = 'source-over'; }
    paintAir(g, airOf(month, place), W, H, place, mood === 'cheer'); if (names) paintNames(g, plan, names);
    g.strokeStyle = goldAcross(g, 0, W); g.lineWidth = 4; g.beginPath(); g.roundRect(15, 15, W - 30, H - 30, 20); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.roundRect(23, 23, W - 46, H - 46, 14); g.stroke(); await paintRibbon(g, { title, sub }, W, H);
}
