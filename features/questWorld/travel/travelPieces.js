/**
 * What moves in the travelling view: the pictures it is made of and, for each moment, where every piece stands.
 * Positions are worked out from the clock, so nothing has to be remembered and a paused view costs nothing.
 */
import { PORTAL_SWIRL } from '../../questArt/questCrests.mjs';
import { CAMP_CLOTHS } from '../land/campModel.mjs';
import { BANNERS, CHIMNEYS, STAIR_STEPS, WINDMILLS, propImg } from '../worldArt.mjs';
import { PORTAL, lanternPositions, pointAtProgress } from '../worldGeometry.mjs';
import { lookOf } from '../monthLook.mjs';
import { dressProps } from '../worldPainter.js';

const SIZE = 2048;
/** How much of each drifts by. */
const AIR_OF = { leaf: 1, petal: 1, seed: 0.6 };
const PROPS = ['cloud-0', 'cloud-1', 'cloud-2', 'cloud-3', ...CAMP_CLOTHS.map((_, i) => `camp-${i}`), 'balloon', 'sails', 'islet-0', 'islet-1', 'kite', 'geese-up', 'geese-down', 'dragon-up', 'dragon-down', 'swan', 'cygnet', 'eagle', 'lantern'];

/** A sheet that pictures are laid on side by side: `parts[name]` is where each lies, `shape[name]` its width ÷ height. */
export function packSheet(width, height) {
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    const parts = {}; const shape = {};
    let x = 4; let y = 4; let row = 0;
    return {
        canvas, parts, shape,
        lay(name, w, h, draw) {
            if (x + w + 8 > width) { x = 4; y += row + 8; row = 0; }
            draw(ctx, x, y, w, h);
            parts[name] = [x / width, y / height, (x + w) / width, (y + h) / height]; shape[name] = w / h;
            x += w + 8; row = Math.max(row, h);
        }
    };
}

const atlases = new Map();
/** The sheet of a month, made once while the page lives. */
export function atlasFor(season) {
    if (!atlases.has(season)) { atlases.clear(); const made = paintAtlas(season); atlases.set(season, made); made.catch(() => atlases.delete(season)); }
    return atlases.get(season);
}
/** Every picture on one sheet: `parts[name]` is where it lies ([u0, v0, u1, v1]) and `shape[name]` its width ÷ height. */
async function paintAtlas(season) {
    const holder = document.createElement('div');
    holder.innerHTML = PROPS.map((name) => propImg(name)).join('');
    await dressProps(holder, season);
    const swirl = new Image(); swirl.src = PORTAL_SWIRL.open; await swirl.decode().catch(() => {});
    const sheet = packSheet(SIZE, SIZE); const { lay } = sheet;
    [...holder.children].sort((a, b) => b.naturalHeight - a.naturalHeight).forEach((img) => {
        if (!img.naturalWidth) return;
        const k = Math.min(1, 560 / img.naturalWidth);
        lay(img.dataset.qwProp, Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k), (ctx, ...at) => ctx.drawImage(img, ...at));
    });
    if (swirl.naturalWidth) lay('swirl', 192, 192, (ctx, ...at) => ctx.drawImage(swirl, ...at));
    lay('puff', 96, 96, (ctx, px, py) => {
        for (let i = 0; i < 9; i += 1) { const a = i * 2.4; const r = i ? 20 : 0; const cx = px + 48 + Math.cos(a) * r; const cy = py + 48 + Math.sin(a) * r; const g = ctx.createRadialGradient(cx, cy - 4, 0, cx, cy, 26); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(px, py, 96, 96); }
    });
    [['leaf-0', '#f6b13c', '#c2561c'], ['leaf-1', '#e8622c', '#9c2a18'], ['leaf-2', '#ffd45c', '#cf8420']].forEach(([name, light, deep]) => lay(name, 72, 48, (ctx, px, py, w, h) => {
        const g = ctx.createLinearGradient(px, py, px + w, py + h); g.addColorStop(0, light); g.addColorStop(1, deep);
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(px + 2, py + h / 2); ctx.bezierCurveTo(px + 18, py - 4, px + 52, py + 2, px + w - 3, py + h / 2); ctx.bezierCurveTo(px + 50, py + h, px + 20, py + h + 4, px + 2, py + h / 2); ctx.fill();
        ctx.strokeStyle = 'rgba(120,50,10,.35)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(px + 4, py + h / 2); ctx.quadraticCurveTo(px + 36, py + h / 2 - 5, px + w - 6, py + h / 2); ctx.stroke();
    }));
    [['petal-0', '#ffd9e6', '#ff9fc2'], ['petal-1', '#fff3f7', '#ffc4da'], ['petal-2', '#ffc9dc', '#f07fae']].forEach(([name, light, deep]) => lay(name, 48, 40, (ctx, px, py, w, h) => {
        const g = ctx.createLinearGradient(px, py, px + w, py + h); g.addColorStop(0, light); g.addColorStop(1, deep);
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(px + 2, py + h / 2); ctx.bezierCurveTo(px + 8, py - 4, px + 36, py - 2, px + w - 3, py + h * 0.36); ctx.quadraticCurveTo(px + w - 10, py + h / 2, px + w - 3, py + h * 0.64); ctx.bezierCurveTo(px + 34, py + h + 3, px + 8, py + h + 3, px + 2, py + h / 2); ctx.fill();
    }));
    [0, 1, 2].forEach((n) => lay(`seed-${n}`, 40, 56, (ctx, px, py) => {
        ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineCap = 'round'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px + 20, py + 22); ctx.lineTo(px + 20, py + 50); ctx.stroke();
        for (let i = 0; i < 9 + n; i += 1) { const a = -Math.PI * (0.08 + (0.84 * i) / (8 + n)); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(px + 20, py + 22); ctx.lineTo(px + 20 + Math.cos(a) * 17, py + 22 + Math.sin(a) * 18); ctx.stroke(); }
        ctx.fillStyle = '#a9824c'; ctx.beginPath(); ctx.ellipse(px + 20, py + 51, 1.7, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    }));
    const month = lookOf(season);
    sheet.air = month?.base === 'autumn' ? 'leaf' : month?.base === 'spring' || month?.drift === 'petals' ? 'petal' : month?.base === 'winter' ? 'none' : 'seed';
    return sheet;
}

const hue = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const FLAGS = { gold: hue('#f6c343'), crimson: hue('#d8433b'), silver: hue('#eef3ff'), azure: hue('#3f7fd8') };
const LANTERNS = lanternPositions();
const mod = (v, n) => ((v % n) + n) % n;
/** The same gust that bends the trees (travelShaders.js#WIND), for what hangs on poles and rises from chimneys. */
const gustAt = (x, t) => { const f = Math.sin(((x - 800) / 10) * 0.045 - t * 0.62) * 0.5 + 0.5; return 0.25 + 0.75 * f ** 3; };

/** Flat, open ground beside the road for a camp: [x, y] of its foot, or null. */
export function campSpot(relief, progress, taken = []) {
    const at = pointAtProgress(progress);
    const depth = relief.at(at.x, at.y);
    let best = null;
    for (let r = 62; r <= 134; r += 9) for (let a = 0; a < 20; a += 1) {
        const x = at.x + Math.cos((a / 20) * Math.PI * 2) * r; const y = at.y + Math.sin((a / 20) * Math.PI * 2) * r * 0.7;
        const foot = [[-26, 0], [-13, 4], [0, 5], [13, 4], [26, 0], [-14, -12], [0, -12], [14, -12]];
        const open = foot.filter(([dx, dy]) => relief.material(x + dx, y + dy) === 1).length;
        const level = Math.abs(relief.at(x - 24, y) - relief.at(x + 24, y)) + Math.abs(relief.at(x, y) - depth) * 0.5;
        const road = Math.min(...Array.from({ length: 41 }, (_, i) => { const p = pointAtProgress(Math.min(100, Math.max(0, progress - 12 + i * 0.6))); return Math.hypot(p.x - x, (p.y - y) * 1.3); }));
        const crowd = taken.some((other) => Math.hypot(other[0] - x, (other[1] - y) * 1.4) < 84);
        if (open < 7 || level > 9 || road < 33 || crowd) continue;
        const score = level * 3 + r * 0.6 + (y < at.y ? 0 : 14);
        if (!best || score < best.score) best = { score, spot: [x, y] };
    }
    return best?.spot || null;
}

/**
 * A class's camp: its tent, its fire with smoke and sparks, and its heroes round it (travelHeroes.js), some behind the
 * fire and some before it. In the Crystal Sky it stands on a raft of cloud. `c` = { x, y, cloth, show, joy, hail }:
 * `hail` = seconds since it sent a star up to greet the other camps (−1 = none).
 */
const HAILS = [[1, 0.8, 0.36], [1, 0.52, 0.66], [0.5, 0.82, 1], [0.62, 1, 0.6], [0.78, 0.62, 1], [1, 0.62, 0.32]];
export function campDrawer({ view, atlas, look, lite = false, gust }) {
    const { parts, shape } = atlas;
    const put = (name, x, y, depth, w, extra = {}) => parts[name] && view.add({ x, y, depth, w, h: w / shape[name], part: parts[name], ...extra });
    const glow = (x, y, depth, r, colour, a) => view.add({ x, y, depth, w: r * 2, h: r * 2, kind: 2, tint: [...colour, a] });
    return (t, c, i, depth, heroes = null, { raft = false } = {}) => {
        if (c.show <= 0) return;
        const night = look.night; const w = 78; const h = w / (shape[`camp-${c.cloth}`] || 1.2); const joy = c.joy || 0;
        if (raft) { put('cloud-1', c.x, c.y + 13, depth, 168, { tint: [1, 1, 1, c.show] }); put('cloud-0', c.x + 22, c.y + 17, depth, 128, { tint: [1, 0.97, 1, c.show] }); }
        put('puff', c.x - 2, c.y - 3, depth, 88, { plane: [1, 0, 0, 0.3], tint: raft ? [0.3, 0.24, 0.5, 0.4 * c.show] : [0.12, 0.07, 0.03, 0.62 * c.show] });
        heroes?.(t, c, depth, 'back');
        put(`camp-${c.cloth}`, c.x, c.y - h * 0.4, depth, w * (0.75 + 0.25 * c.show), { tint: [1, 1, 1, c.show] });
        const fx = c.x + 18.5; const fy = c.y - 2.5; const f = 0.8 + 0.2 * Math.sin(t * 9 + i * 3) * Math.sin(t * 6.1 + i) + joy * 0.35;
        glow(fx, fy, depth, 34 + night * 34 + joy * 14, [1, 0.5, 0.15], (0.3 + night * 0.42) * f * c.show); glow(fx, fy - 3.5, depth, 6 + f + joy * 3, [1, 0.8, 0.35], 0.9 * Math.min(1, f) * c.show);
        for (let k = 0; k < 3; k += 1) { const life = mod(t * 0.16 + k / 3 + i * 0.21, 1); put('puff', fx + gust(fx, life * 2) * 20 * life, fy - 8 - life * 38, depth, 6 + life * 17, { tint: [1, 0.97, 0.93, Math.min(1, life * 6) * (1 - life) * 0.4 * c.show] }); }
        // Sparks fly up from the embers, more of them while the class cheers.
        for (let k = 0; k < (lite ? 2 : 5 + Math.round(joy * 9)); k += 1) { const life = mod(t * (0.42 + (k % 3) * 0.09) + k * 0.377 + i * 0.3, 1); glow(fx + Math.sin(t * 2.3 + k * 2.6) * 5 * life + gust(fx, life) * 11 * life, fy - 5 - life * (24 + joy * 26), depth, 1.9, [1, 0.72, 0.28], (1 - life) * 0.95 * c.show); }
        heroes?.(t, c, depth, 'front');
        if (!(c.hail >= 0) || c.hail > 2.8) return;
        // A star climbs from the fire, opens over the tent, and its sparks sink back slowly.
        const star = (x, y, size, colour, a, turn) => view.add({ x, y, depth: depth - 1, w: size, h: size, kind: 5, turn, tint: [...colour, a] });
        const hue = HAILS[(c.cloth || 0) % HAILS.length]; const climb = Math.min(1, c.hail / 0.75); const top = fy - 66 * (1 - (1 - climb) ** 2); const sway = Math.sin(climb * 5 + i) * 4;
        if (climb < 1) { glow(fx + sway, top, depth, 15, [1, 0.93, 0.7], 1); star(fx + sway, top, 13, [1, 0.95, 0.7], 1, t * 5); for (let k = 1; k < 7; k += 1) { const back = Math.max(0, climb - k * 0.055); glow(fx + Math.sin(back * 5 + i) * 4, fy - 66 * (1 - (1 - back) ** 2), depth, 9 - k * 0.9, hue, 0.9 * (1 - k / 7)); } return; }
        const open = (c.hail - 0.75) / 2.05; const wide = 46 * (1 - (1 - open) ** 3); const fade = (1 - open) ** 1.4;
        glow(fx + sway, top, depth, 30 + wide * 0.9, hue, 0.42 * fade * fade); if (open < 0.16) glow(fx + sway, top, depth, 34, [1, 0.97, 0.86], 1 - open / 0.16);
        const many = lite ? 9 : 18; for (let k = 0; k < many; k += 1) { const a = (k / many) * Math.PI * 2 + i; const r = wide * (k % 2 ? 1 : 0.62); glow(fx + sway + Math.cos(a) * r, top + Math.sin(a) * r * 0.92 + open * open * 26, depth, k % 2 ? 9 : 7, hue, fade * 0.6); star(fx + sway + Math.cos(a) * r, top + Math.sin(a) * r * 0.92 + open * open * 26, k % 2 ? 10 : 7, k % 3 ? hue : [1, 0.95, 0.76], fade ** 0.6 * (0.8 + 0.2 * Math.sin(t * 17 + k * 2)), a + open * 3); }
    };
}

/** Puts every piece of the moment into the view. `camps` = [{ x, y, cloth, show }]. */
export function piecesFor({ view, relief, atlas, look, glass, lite = false }) {
    const { parts, shape } = atlas;
    const put = (name, x, y, depth, w, extra = {}) => parts[name] && view.add({ x, y, depth, w, h: w / shape[name], part: parts[name], ...extra });
    const flip = ([a, b, c, d]) => [c, b, a, d];
    const glow = (x, y, depth, r, colour, a) => view.add({ x, y, depth, w: r * 2, h: r * 2, kind: 2, tint: [...colour, a] });
/** The clouds round the land when all of it is in sight: x, y, width, which cloud, before (1) or behind (0) its ends. */
const SEA = [[-330, 250, 420, 1, 0], [-250, 470, 460, 3, 0], [-400, 640, 470, 0, 0], [1930, 230, 430, 2, 0], [2010, 440, 450, 0, 0], [1900, 600, 440, 3, 0], [-190, 180, 330, 2, 1], [-160, 560, 420, 1, 1], [-300, 790, 520, 2, 1], [-90, 840, 430, 0, 1], [1790, 170, 320, 1, 1], [1770, 500, 410, 2, 1], [1900, 780, 520, 1, 1], [1700, 850, 420, 3, 1]];
    const FAR_CLOUDS = [[0, 60, 330, 0, 2.3], [430, 128, 230, 2, 3.1], [820, 20, 380, 1, 1.9], [1210, 96, 250, 3, 2.7], [1560, 40, 340, 0, 2.2], [1900, 150, 260, 2, 2.9]];
    const flags = BANNERS.map(([x, y, kind], i) => ({ x, y, tint: [...FLAGS[kind], 1], depth: relief.at(x, y + 8), seed: i * 1.7 }));
    const mills = WINDMILLS.map((m) => ({ ...m, depth: relief.at(m.x, m.y) - 1 }));
    const smoke = CHIMNEYS.map(([x, y]) => ({ x, y, depth: relief.at(x, y + 4) }));
    const posts = LANTERNS.map((l) => ({ ...l, depth: relief.at(l.x, l.y) }));
    const steps = STAIR_STEPS.map(([x, y]) => ({ x, y, depth: relief.at(x, y) }));
    const portal = relief.at(PORTAL.x, PORTAL.y) - 0.5;
    // `look` is alive (travelLook.mjs#easeLook): it is read afresh in every frame.
    const blow = look.gust ||= [0, 1];
    const gust = (x, late = 0) => gustAt(x, blow[0] - late) * blow[1];
    const camp = campDrawer({ view, atlas, look, lite, gust });
    return {
        behind(t) {
            const night = look.night;
            FAR_CLOUDS.forEach(([x, y, w, k, speed]) => put(`cloud-${k}`, mod(x + t * speed + 350, 2300) - 350, y, 300, w, { tint: [...look.cloud, 0.55 + 0.42 * Math.min(1, look.cover * 1.6)] }));
            // A covered sky closes over: a second bank, lower and slower.
            if (look.cover > 0.45) FAR_CLOUDS.forEach(([x, y, w, k, speed]) => put(`cloud-${(k + 1) % 4}`, mod(x + 210 + t * speed * 0.8 + 420, 2500) - 420, y * 0.8 - 30, 298, w * 1.45, { tint: [...look.cloud, Math.min(0.95, (look.cover - 0.45) * 2)] }));
            const south = mod(t * 26, 3400) - 500;
            if (!night && look.rain < 0.3 && south < 2000) put(Math.sin(t * 7) > 0 ? 'geese-up' : 'geese-down', south, 78 + Math.sin(t * 0.5) * 9, 280, 92);
            [[1253, 178, 62, 0], [1535, 265, 58, 1]].forEach(([x, y, w, i]) => put(`islet-${i}`, x, y + Math.sin(t * 0.46 + i * 2.6) * 6, 195, w));
            if (!lite) { const x = mod(t * 34 + 1500, 5200) - 500; if (x < 2000) put(Math.sin(t * 5.4) > 0 ? 'dragon-up' : 'dragon-down', x, 60 + Math.sin(t * 0.7) * 16, 250, 74); }
        },
        before(t, { camps = [], reached = 100, zoomStep = 1, heroes = null } = {}) {
            const night = look.night;
            mills.forEach((m, i) => put('sails', m.x, m.y, m.depth, m.size, { turn: (m.rest * Math.PI) / 180 + blow[0] * (0.34 + i * 0.05), plane: m.plane }));
            flags.forEach((f) => { const g = Math.min(1.25, gust(f.x)); view.add({ x: f.x + 13, y: f.y - 19, depth: f.depth, w: 27, h: 17, kind: 1, tint: f.tint, seed: f.seed, turn: (1 - g) * 0.34 }); view.add({ x: f.x, y: f.y - 13, depth: f.depth, w: 1.7, h: 28, part: [0.0001, 0.0001, 0.0002, 0.0002], tint: [1, 1, 1, 0] }); });
            smoke.forEach((s, i) => { for (let k = 0; k < (lite ? 3 : 5); k += 1) { const life = mod(t * 0.13 + k / (lite ? 3 : 5) + i * 0.37, 1); const lean = gust(s.x, life * 2) * 30 * life ** 1.4; put('puff', s.x + lean, s.y - life * 52, s.depth, 12 + life * 30, { turn: life * 1.4 + i, tint: [1, 0.98, 0.95, Math.min(1, life * 7) * (1 - life) * 0.62] }); } });
            // The Portal turns; its light breathes.
            put('swirl', PORTAL.x, PORTAL.y, portal, PORTAL.r * 2.05, { turn: t * 0.5 });
            glow(PORTAL.x, PORTAL.y, portal, 74 + Math.sin(t * 1.1) * 7, [0.72, 0.5, 1], 0.34 + night * 0.22);
            steps.forEach((s, i) => { const beat = Math.max(0, Math.sin(t * 1.9 - i * 0.55)); glow(s.x, s.y, s.depth, 15, [0.78, 0.72, 1], 0.12 + beat ** 6 * 0.62); });
            // Lanterns stay lit wherever a class has passed.
            posts.forEach((l, i) => { if (l.progress > reached) return; const f = 0.86 + 0.14 * Math.sin(t * 8.3 + i * 2) * Math.sin(t * 5.1 + i); glow(l.x, l.y - 11, l.depth, 6.5, [1, 0.86, 0.5], 0.95 * f); glow(l.x, l.y - 9, l.depth, 26 + night * 16, [1, 0.62, 0.22], (0.26 + night * 0.4) * f); });
            // Mist stands where the great waterfall meets the river, and the light plays in it.
            for (let k = 0; k < (lite ? 3 : 7); k += 1) { const life = mod(t * 0.21 + k / (lite ? 3 : 7), 1); put('puff', 920 + Math.sin(k * 2.4) * 22 + gust(920, life) * 9 * life, 424 - life * 30, relief.at(920, 424), 20 + life * 26, { turn: k + life, tint: [0.94, 0.98, 1, Math.sin(life * Math.PI) * (0.4 - night * 0.16)] }); }
            // Small lights wander along the road that is already won, always onward, towards the class that is furthest.
            if (reached > 4) for (let k = 0; k < (lite ? 3 : 8); k += 1) { const along = mod(t * 0.026 + k / (lite ? 3 : 8), 1); const at = pointAtProgress(along * Math.min(100, reached)); const y = at.y - 9 - Math.sin(t * 1.7 + k * 2.1) * 4; const a = Math.min(1, along * 12, (1 - along) * 9); const d = relief.at(at.x, at.y); glow(at.x, y, d, 11, [1, 0.8, 0.4], 0.34 * a); glow(at.x, y, d, 3.2, [1, 0.96, 0.78], 0.95 * a); }
            const swim = 846 + Math.sin(t * 0.07) * 92; const back = Math.cos(t * 0.07) < 0;
            [[0, 'swan', 34], [34, 'swan', 31], ...(lite ? [] : [[58, 'cygnet', 19]])].forEach(([behind, name, w], i) => { const x = swim - (back ? -behind : behind); const y = 846 + i * 8 + Math.sin(t * 1.3 + i) * 0.8; put(name, x, y, relief.at(x, y + 8), w, { part: back ? flip(parts[name] || [0, 0, 0, 0]) : parts[name] }); });
            camps.forEach((c, i) => camp(t, c, i, relief.at(c.x, c.y), heroes));
            if (night > 0.4) {
                // Now and then a star falls behind the mountains.
                { const life = mod(t, 11) / 0.9; if (life < 1 && look.cover < 0.7) { const k = Math.floor(t / 11); const x = 420 + mod(k * 397, 800) - life * 230; const y = -20 + mod(k * 61, 70) + life * 96; const a = Math.sin(life * Math.PI); glow(x, y, 300, 5, [1, 1, 1], a); for (let j = 1; j < 9; j += 1) glow(x + j * 11, y - j * 4.6, 300, 4.6 - j * 0.45, [0.8, 0.88, 1], a * (1 - j / 9)); } }
                for (let i = 0; i < (lite ? 10 : 22); i += 1) { const x = 80 + mod(i * 173.7, 1400) + Math.sin(t * 0.31 + i * 2.1) * 34; const y = 560 + mod(i * 97.3, 290) + Math.sin(t * 0.43 + i) * 16; glow(x, y, relief.at(x, y) - 2, 5, [0.85, 1, 0.45], Math.max(0, Math.sin(t * 1.7 + i * 1.9)) ** 2 * 0.95); }
                for (let i = 0; i < 7; i += 1) { const life = mod(t * 0.018 + i / 7, 1); const x = 330 + i * 21 + life * 230 + Math.sin(t * 0.4 + i) * 9; const y = 610 - life * 560; put('lantern', x, y, 165, 15, { tint: [1.5, 1.4, 1.25, Math.min(1, life * 9) * Math.min(1, (1 - life) * 4)] }); glow(x, y, 165, 23, [1, 0.6, 0.22], 0.42 * Math.min(1, (1 - life) * 4)); }
            } else {
                put('balloon', 210 + Math.sin(t * 0.021) * 180, 262 + Math.sin(t * 0.37) * 9, 128, 60);
                put('eagle', 690 + Math.cos(t * 0.33) * 120, 82 + Math.sin(t * 0.33) * 30, 168, 27, { part: Math.sin(t * 0.33) > 0 ? parts.eagle : flip(parts.eagle || [0, 0, 0, 0]) });
                if (!lite) put('kite', 246 + Math.sin(t * 0.8) * 14, 392 + Math.sin(t * 1.27) * 9, 150, 34, { turn: Math.sin(t * 0.9) * 0.16 });
            }
            // Seen from very far the whole land lies among clouds, one bank behind another.
            if (zoomStep < 0.99) { const k = Math.min(1, (0.99 - zoomStep) * 7); SEA.forEach(([x, y, w, shape, near], i) => put(`cloud-${shape}`, x + Math.sin(t * 0.05 + i * 1.7) * (near ? 22 : 12), y, near ? 146 : 190, w, { tint: [...look.cloud, (near ? 0.97 : 0.8) * k] })); }
            // Banks of cloud lie where the painting ends, and a few drift between the eye and the land.
            [[-150, 360, 470, 0], [-185, 640, 420, 2], [1765, 330, 470, 1], [1800, 620, 440, 0], [-120, 880, 380, 3], [1735, 880, 380, 2]].forEach(([x, y, w, k], i) => put(`cloud-${k}`, x + Math.sin(t * 0.06 + i) * 16, y, 150, w, { tint: [...look.cloud, 0.88 * Math.max(0, Math.min(1, 2 - zoomStep * (i > 3 || i % 2 ? 0.95 : 0.55)))] }));
            const thin = Math.max(0, 1 - Math.abs(zoomStep - 2.2) * 0.75);
            if (!lite && thin > 0) [[0, 210, 300, 1, 9], [1150, 90, 260, 3, 12]].forEach(([x, y, w, k, speed]) => put(`cloud-${k}`, mod(x + t * speed, 2500) - 400, y, 96, w, { tint: [...look.cloud, 0.58 * thin] }));
        },
        /** What the month sends past the eye, straight on the glass: leaves, petals, seeds that float. In rain and snow the air is busy enough. */
        onGlass(t, { drift = [0, 0] } = {}) {
            const { width, height } = glass(); const many = Math.round((lite ? 7 : 18) * (AIR_OF[atlas.air] || 1) * (look.rain > 0.2 || look.snow > 0.1 ? 0.35 : 1));
            if (!parts[`${atlas.air}-0`]) return;
            for (let i = 0; i < many; i += 1) {
                const near = 0.5 + mod(i * 0.377, 1); const g = gust(i * 90);
                const x = mod(i * 211.3 + t * (26 + 40 * near) - drift[0] * near * 1.5 + g * 34, width + 160) - 80; const y = mod(i * 137.9 + t * (17 + 24 * near) - drift[1] * near * 1.5 + Math.sin(t * 1.1 + i) * 14, height + 120) - 60;
                const w = (9 + near * 13) * (atlas.air === 'leaf' ? 1 : 0.72); put(`${atlas.air}-${i % 3}`, x, y, 0, w, { turn: t * (0.7 + near * 0.6) + i, plane: [1, 0, 0, Math.cos(t * (1.6 + near) + i * 1.3)], tint: [1, 1, 1, atlas.air === 'seed' ? 0.7 : 0.92] });
            }
        }
    };
}
