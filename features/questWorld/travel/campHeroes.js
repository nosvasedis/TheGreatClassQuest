/**
 * The Living Heroes for the campfire close up: each cut into its moving parts, large, with every face it can make and
 * eyes that look left and right, all on one sheet. How they move: campPose.mjs; what they do together: campPlay.mjs.
 */
import { heroParts } from '../../heroArt/element.js';
import { GAZE, PAPER, normalizeHero } from '../../heroArt/recipe.mjs';
import { eyesOf } from '../../../functions/livingHero/compose.mjs';

const BODY = ['wings', 'back', 'tail', 'hairBack', 'body', 'armL', 'armR', 'sleeve', 'top', 'front', 'hold', 'upL', 'upR', 'foreL', 'foreR', 'relic'];
/** Each face from the pictures it is made of; `eyes:` turns them; `low:` takes only what lies below the nose. */
const FACES = { rest: ['eyes', 'lids', 'brows', 'mouth'], left: ['eyes:-1', 'lids', 'brows', 'mouth'], right: ['eyes:1', 'lids', 'brows', 'mouth'], talk: ['eyes', 'lids', 'brows', 'low:joy'], blink: ['blink', 'brows', 'mouth'], joy: ['joy'], wow: ['eyes', 'wow'], fierce: ['eyes', 'fierce'], tender: ['eyes', 'tender'] };
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) });
const kept = new Map();

/** { canvas, spots: { name: [u, v, w, h, x, y, w, h] } }: on the sheet in pixels, on the hero's paper as shares of it. */
export async function cutCampHero(raw, cell) {
    const key = `${cell}|${JSON.stringify(raw)}`; if (kept.has(key)) return kept.get(key);
    const hero = normalizeHero(raw); const all = Object.fromEntries([...(await heroParts(raw)), ...(await heroParts(raw, { later: true }))].map((p) => [p.name, p]));
    const robot = hero.kind === 'robot';
    if (all.eyes) [0, -1, 1].forEach((way) => {
        const c = sheet(all.eyes.bitmap.width, all.eyes.bitmap.height); if (all.iris) eyesOf(null, all.eyes, all.iris, 1, way * GAZE[0] * 0.95, way ? GAZE[1] * 0.1 : 0, c); else c.getContext('2d').drawImage(all.eyes.bitmap, 0, 0); all[way ? `eyes:${way}` : 'eyes:0'] = { ...all.eyes, bitmap: c };
    });
    // The mouth begins halfway between the eyes and the chin.
    const low = all.eyes && all.mouth ? (all.eyes.y + all.eyes.h + all.mouth.y) / 2 : 0;
    if (all.joy && low) { const cut = Math.max(0, low - all.joy.y); const k = all.joy.bitmap.height / all.joy.h; const c = sheet(all.joy.bitmap.width, Math.max(1, all.joy.bitmap.height - cut * k)); c.getContext('2d').drawImage(all.joy.bitmap, 0, -cut * k); all['low:joy'] = { ...all.joy, y: all.joy.y + cut, h: Math.max(1, all.joy.h - cut), bitmap: c }; }
    const eyes = (name) => (name === 'eyes' ? 'eyes:0' : name); const box = (names) => { const got = names.map((n) => all[eyes(n)]).filter(Boolean); if (!got.length) return null; const x = Math.min(...got.map((p) => p.x)); const y = Math.min(...got.map((p) => p.y)); return { x, y, w: Math.max(...got.map((p) => p.x + p.w)) - x, h: Math.max(...got.map((p) => p.y + p.h)) - y, got }; };
    const jobs = [...BODY.map((n) => [n, box([n])]), ['head', box(['ears', 'head'])], ...Object.entries(FACES).map(([n, face]) => [`f-${n}`, box(robot ? face.filter((f) => !(f === 'eyes' && ['wow', 'fierce', 'tender'].includes(n))) : face)])].filter(([, b]) => b);
    const canvas = sheet(cell[0], cell[1]); const ctx = canvas.getContext('2d'); ctx.imageSmoothingQuality = 'high'; const spots = {};
    for (let k = (cell[0] * 0.46) / PAPER; k > 0.03; k *= 0.94) {
        const laid = []; let x = 2; let y = 2; let row = 0; let fits = true;
        for (const [n, b] of [...jobs].sort((p, q) => q[1].h - p[1].h)) {
            const w = b.w * k; const h = b.h * k; if (x + w + 3 > cell[0]) { x = 2; y += row + 3; row = 0; }
            if (y + h + 2 > cell[1] || w + 5 > cell[0]) { fits = false; break; }
            laid.push([n, b, x, y]); x += Math.ceil(w) + 3; row = Math.max(row, Math.ceil(h));
        }
        if (!fits) continue;
        laid.forEach(([n, b, px, py]) => { b.got.forEach((p) => ctx.drawImage(p.bitmap, px + (p.x - b.x) * k, py + (p.y - b.y) * k, p.w * k, p.h * k)); spots[n] = [px, py, b.w * k, b.h * k, b.x / PAPER, b.y / PAPER, b.w / PAPER, b.h / PAPER]; });
        break;
    }
    Object.values(all).forEach((p) => p.bitmap?.close?.());
    const crown = box(['ears', 'head', 'front']); const made = { canvas, spots, top: crown ? crown.y / PAPER : 0.1, hero };
    kept.set(key, made); if (kept.size > 48) kept.delete(kept.keys().next().value);
    return made;
}
