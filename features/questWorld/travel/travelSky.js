/**
 * The Crystal Sky in the travelling view: every isle, whale and bank of cloud hangs at its own distance, so the sky
 * opens as the camera moves. The pictures are the ones the Team Quest tab already paints (land/skySprites.mjs).
 */
import { PORTAL_SWIRL } from '../../questArt/questCrests.mjs';
import { propImg } from '../worldArt.mjs';
import { BEYOND_MAX, CROWN_AT, beyondFoot, beyondPoint, beyondStones } from '../starwardWay.mjs';
import { dressHeavens, dressProps } from '../worldPainter.js';
import { CAMP_CLOTHS } from '../land/campModel.mjs';
import { campDrawer, packSheet } from './travelPieces.js';
import { WAY_DEPTH } from './travelCamera.mjs';

const NAMES = ['aurora', 'whale', 'far', 'west', 'north', 'low', 'east', 'garden', 'shrine', 'comet', 'moon', 'crown', 'bridge', 'palace', 'stone', 'stone-lit', 'shard-violet', 'shard-cyan', 'shard-rose', 'sea-0', 'sea-1', 'sea-2'];

/** What the classes' camps up here are made of. */
const GROUND = [...CAMP_CLOTHS.map((_, i) => `camp-${i}`), 'cloud-0', 'cloud-1'];

/** Unpacked away from the page (an <img> would be unpacked on the spot, a quarter of a second for the heavens). Drawings that are SVG stay as they are. */
const unpacked = (img) => fetch(img.currentSrc || img.src).then((answer) => answer.blob()).then((blob) => createImageBitmap(blob)).catch(() => img);

export async function paintSkyAtlas(season, light, { lite = false } = {}) {
    const holder = document.createElement('div');
    holder.innerHTML = `<img data-sky-heavens alt="">${NAMES.map((name) => propImg(`sky-${name}`)).join('')}${GROUND.map((name) => propImg(name)).join('')}`;
    const heavens = holder.firstChild; heavens.remove();
    const frame = document.createElement('div'); frame.append(heavens);
    await Promise.all([dressProps(holder, season), dressHeavens(frame, light)]);
    const swirl = new Image(); swirl.src = PORTAL_SWIRL.open; await swirl.decode().catch(() => {});
    const k = lite ? 0.5 : 1;
    const sheet = packSheet(4096 * k, 3072 * k);
    const pictures = [['heavens', heavens], ...[...holder.children].map((img) => [img.dataset.qwProp.replace('sky-', ''), img]), ['swirl', swirl]].filter(([, img]) => img.naturalWidth);
    pictures.sort((a, b) => b[1].naturalHeight - a[1].naturalHeight);
    // A few at a time: the open map must not stop while its sky is being packed.
    let since = performance.now();
    for (const [name, img] of pictures) {
        if (performance.now() - since > 6) { await new Promise((done) => { setTimeout(done, 16); }); since = performance.now(); }
        const picture = await unpacked(img);
        sheet.lay(name, Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k), (ctx, ...at) => ctx.drawImage(picture, ...at)); picture.close?.();
    }
    sheet.lay('puff', Math.round(96 * k), Math.round(96 * k), (ctx, x, y, w) => {
        for (let i = 0; i < 9; i += 1) { const a = i * 2.4; const r = i ? w * 0.21 : 0; const cx = x + w / 2 + Math.cos(a) * r; const cy = y + w / 2 + Math.sin(a) * r; const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.27); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, w); }
    });
    // A thin fall of water, soft at its foot.
    sheet.lay('fall', Math.round(48 * k), Math.round(256 * k), (ctx, x, y, w, h) => {
        const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, 'rgba(214,240,255,.7)'); g.addColorStop(1, 'rgba(214,240,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x + w * 0.2, y); ctx.lineTo(x + w * 0.8, y); ctx.lineTo(x + w * 0.98, y + h); ctx.lineTo(x + w * 0.02, y + h); ctx.fill();
    });
    return sheet;
}

// [picture, x, y of the grassy top, width, how far down the picture that is, distance, seconds of its bob, waterfall at]
const ISLES = [
    ['far', 590, 118, 112, 0.48, 330, 10], ['north', 470, 352, 168, 0.52, 246, 9], ['east', 1512, 448, 196, 0.49, 232, 8.2, [0.2, 0.05, 0.38]],
    ['low', 494, 652, 150, 0.48, 214, 6.5], ['garden', 1420, 640, 268, 0.46, 172, 7.8, [0.56, 0.055, 0.42]], ['west', 150, 668, 300, 0.53, 158, 7.5, [0.8, 0.05, 0.36]]
];
const TWINKLES = [[160, 300], [420, 90], [560, 470], [820, 60], [930, 400], [1160, 110], [1330, 200], [1530, 120], [250, 640], [1420, 560], [760, 560], [1080, 330]];
const SHARDS = [[290, 250, 20, 'violet'], [404, 556, 16, 'cyan'], [770, 676, 18, 'rose'], [1250, 330, 15, 'cyan'], [1330, 500, 20, 'violet'], [1160, 420, 13, 'rose'], [640, 470, 13, 'cyan'], [770, 96, 14, 'violet'], [1130, 214, 13, 'rose'], [70, 480, 17, 'cyan']];
const WARM = [1, 0.86, 0.55]; const STARLIGHT = [0.86, 0.9, 1];

export function skyPiecesFor({ view, atlas, look, glass, lite = false }) {
    const { parts, shape } = atlas;
    const put = (name, x, y, depth, w, extra = {}) => parts[name] && view.add({ x, y, depth, w, h: w / shape[name], part: parts[name], ...extra });
    const glow = (x, y, depth, w, colour, a, h = w, turn = 0) => view.add({ x, y, depth, w: w * 2, h: h * 2, turn, kind: 2, tint: [...colour, a], seed: 0.55 });
    const mod = (v, n) => ((v % n) + n) % n;
    const bob = (t, seconds, i) => Math.sin((t * Math.PI) / seconds + i * 1.9);
    const isle = ([name, x, y, w, top, depth, seconds, fall], t, i) => {
        const h = w / (shape[name] || 1); const cy = y + h * (0.5 - top) + bob(t, seconds, i) * 6;
        if (fall) {
            const fx = x + (fall[0] - 0.5 + fall[1] / 2) * w; const fh = h * fall[2]; const fy = cy + (top - 0.47) * h;
            view.add({ x: fx, y: fy + fh / 2, depth, w: w * fall[1], h: fh, part: parts.fall, tint: [1, 1, 1, 0.9] });
            for (let k = 0; k < (lite ? 2 : 4); k += 1) { const life = mod(t * 0.45 + k / 4, 1); glow(fx, fy + fh * life, depth, w * fall[1] * 0.7, STARLIGHT, 0.5 * (1 - life), fh * 0.09); }
        }
        put(name, x, cy, depth, w);
    };
    const moon = beyondPoint(110); const comet = beyondPoint(125); const crown = beyondPoint(CROWN_AT); const bridge = beyondPoint(175); const palace = beyondPoint(BEYOND_MAX); const foot = beyondFoot();
    const D = WAY_DEPTH;
    const camp = campDrawer({ view, atlas, look, lite, gust: () => 0.35 });
    return {
        behind(t, zoomStep = 1) {
            const night = look.night;
            // The heavens already wear the hour's light.
            const own = look.skyAir.map((v) => 1 / v);
            // Seen from far off in a wide window, the heavens still reach from side to side.
            const wide = 1800 * Math.max(1, 1.06 / zoomStep);
            put('heavens', 800, 450, 520, wide, { tint: [...own, 1] });
            put('aurora', 800 + Math.sin(t * 0.11) * 26, 450, 440, wide, { tint: [1, 1, 1, (0.3 + night * 0.5) * (0.85 + 0.15 * Math.sin(t * 0.3))] });
            TWINKLES.forEach(([x, y], i) => glow(x, y, 430, 9, STARLIGHT, (0.3 + night * 0.5) * (0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.3)) ** 2));
            if (!lite && night > 0.4) { const life = mod(t / 9, 1) * 9; if (life < 0.8) glow(930 + life * -260, 110 + life * 118, 430, 74, STARLIGHT, Math.sin((life / 0.8) * Math.PI) * 0.9, 1.8, -0.43); }
            [[1052, 446, 196, 26, 262], [1196, 498, 84, 21, 300]].forEach(([x, y, w, s, depth], i) => put('whale', x + Math.sin(t * 0.045 + i) * 88, y + bob(t, s / 3, i) * 9, depth, w, { turn: Math.cos(t * 0.21 + i) * 0.05 }));
            // The great whale has a calf beside it, and now and then it blows a fountain of stars.
            { const x = 1052 + Math.sin(t * 0.045) * 88; const y = 446 + bob(t, 26 / 3, 0) * 9; put('whale', x - 96 + Math.sin(t * 0.31) * 14, y + 46 + Math.sin(t * 0.62 + 1) * 9, 258, 62, { turn: Math.cos(t * 0.62 + 1) * 0.13 });
                const blow = mod(t, 13); if (blow < 2.6) for (let k = 0; k < (lite ? 7 : 16); k += 1) { const life = (blow - k * 0.055) / 1.7; if (life <= 0 || life >= 1) continue; const side = ((k * 0.618) % 1) - 0.5; glow(x + 58 + side * 74 * life, y - 26 - Math.sin(life * Math.PI * 0.72) * 64, 256, 4.4 * (1 - life * 0.4), k % 3 ? STARLIGHT : WARM, (1 - life) * 0.95); } }
            // A shoal of small lights swims between the isles, turning together.
            for (let k = 0; k < (lite ? 8 : 20); k += 1) { const late = t * 0.12 - (k % 7) * 0.05; const x = 800 + Math.cos(late) * 560 + Math.sin(k * 2.4 + t * 0.9) * 17; const y = 330 + Math.sin(late * 2) * 170 + Math.cos(k * 1.7 + t * 1.1) * 15; const flick = 0.55 + 0.45 * Math.sin(t * 5 + k * 1.9); glow(x, y, 224, 5, k % 2 ? [0.62, 0.95, 1] : [1, 0.76, 0.95], flick * 0.9); glow(x + Math.sin(late) * 7, y - Math.cos(late * 2) * 5, 224, 3, STARLIGHT, flick * 0.5); }
            ISLES.forEach((one, i) => isle(one, t, i));
            glow(crown.x - 92, crown.y - 10, D + 3, 150, WARM, 0.4); glow(palace.x, palace.y - 60, D + 3, 240, WARM, 0.4 + 0.05 * Math.sin(t * 0.8));
            isle(['shrine', crown.x - 104, crown.y + 58, 262, 0.42, D + 2, 6.5], t, 7);
            put('moon', moon.x, moon.y - 60 + bob(t, 7, 2) * 5, D + 2, 232);
            isle(['comet', comet.x, comet.y + 36, 250, 0.49, D + 2, 7], t, 9);
            { const beat = 0.8 + 0.2 * Math.sin(t * 1.7); glow(comet.x + 78, comet.y - 68, D + 2, 58, [0.7, 0.93, 1], 0.8 * beat, 4, -0.66); glow(comet.x + 34, comet.y - 34, D + 2, 26, [0.9, 1, 1], beat); }
            put('bridge', bridge.x, bridge.y - 38, D + 2, 500);
        },
        before(t, { reached = 100, zoomStep = 1, camps = [], heroes = null } = {}) {
            const own = look.skyAir.map((v) => 1 / v);
            const stones = beyondStones(reached); let lead = null;
            stones.forEach((s, i) => { const w = (s.kind === 'stone' ? 10 : s.kind === 'knot' ? 15 : 18) * 3.2; if (s.lit) { lead = s; glow(s.x, s.y, D, w * 0.85, WARM, 0.3 + 0.16 * Math.sin(t * 1.6 - i * 0.7)); } put(s.lit ? 'stone-lit' : 'stone', s.x, s.y, D, w); });
            if (lead) glow(lead.x, lead.y, D, 44 + Math.sin(t * 2.6) * 7, WARM, 0.62);
            const won = reached >= CROWN_AT; const cy = crown.y - 30 + bob(t, 6.5, 1) * 6;
            glow(crown.x - 104, cy, D, 74, WARM, won ? 0.6 : 0.2); put('crown', crown.x - 104, cy, D, 112, { tint: [1, 1, 1, won ? 1 : 0.78] });
            const py = palace.y - 36 + bob(t, 9, 3) * 4;
            if (reached >= BEYOND_MAX) glow(palace.x, py - 40, D, 230, WARM, 0.5);
            put('palace', palace.x, py, D, 400);
            for (let i = 0; i < 6; i += 1) { const a = t * 0.24 + (i / 6) * Math.PI * 2; glow(palace.x + Math.cos(a) * 214, py + 12 + Math.sin(a) * 40, D, 8, WARM, 0.75); }
            camps.forEach((c, i) => camp(t, { ...c, y: c.y + bob(t, 6, i) * 3 }, i, D, heroes, { raft: true }));
            SHARDS.forEach(([x, y, size, hue], i) => put(`shard-${hue}`, x, y + Math.sin(t * 0.7 + i * 1.3) * 7, 150 + (i % 4) * 30, size * 1.2, { turn: Math.sin(t * 0.35 + i) * 0.3 }));
            // The Portal's light comes up through the sea of clouds.
            glow(foot.x, 650, D, 130, [0.78, 0.66, 1], 0.34 + 0.06 * Math.sin(t * 1.3), 330);
            const veil = (y) => Math.max(0, Math.min(1, 1.5 - (zoomStep - 1) * y));
            const sea = (k, y, depth, speed, a) => { const w = 1728; const from = mod(t * speed + 420 * k, w * 2) - w * 2; for (let i = 0; i < 4; i += 1) { const [u, v, p, q] = parts[`sea-${k}`] || [0, 0, 0, 0]; put(`sea-${k}`, from + i * w + w / 2, y, depth, w + 1, { part: i % 2 ? [p, v, u, q] : [u, v, p, q], tint: [...look.cloud.map((c, j) => c * own[j]), a] }); } };
            sea(0, 752, 214, 2.4, 1); sea(1, 812, 176, -3.2, 1);
            glow(foot.x, 836, 160, 150, [0.85, 0.72, 1], 0.8, 60);
            put('swirl', foot.x, 838, 160, 216, { turn: t * 0.4, plane: [1, 0, 0, 0.42] });
            sea(2, 892, 140, 4.6, veil(0.35));
            for (let i = 0; i < (lite ? 7 : 16); i += 1) { const life = mod(t / (11 + (i % 5) * 1.7) + i * 0.377, 1); glow(60 + mod(i * 367.1, 1500) + Math.sin(t * 0.4 + i) * 22, 830 - life * 460, 128 + (i % 5) * 18, 7, WARM, Math.sin(life * Math.PI) * 0.85); }
        },
        /** Star dust between the eye and the isles, straight on the glass. */
        onGlass(t, { drift = [0, 0] } = {}) {
            const { width, height } = glass();
            for (let i = 0; i < (lite ? 6 : 16); i += 1) { const near = 0.5 + mod(i * 0.377, 1); glow(mod(i * 211.3 + t * 9 * near - drift[0] * near * 1.5, width + 80) - 40, mod(i * 137.9 - t * 14 * near - drift[1] * near * 1.5, height + 80) - 40, 0, 4 + near * 5, STARLIGHT, 0.3 + 0.3 * Math.sin(t * 1.9 + i * 1.7)); }
        }
    };
}
