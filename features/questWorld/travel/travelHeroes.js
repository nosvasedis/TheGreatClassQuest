/**
 * The Living Heroes round the class campfires, and behind their class's badge in a race: small puppets of the same
 * parts as everywhere (heroArt/element.js), laid on one sheet of the graphics card and moved at their joints.
 * Only children who have made a hero are here; a camp without any is simply a tent and a fire.
 */
import { heroParts, heroPicture } from '../../heroArt/element.js';
import { PAPER } from '../../heroArt/recipe.mjs';
import { eyesOf } from '../../../functions/livingHero/compose.mjs';
import { quietly } from '../../../utils/runtimeMetrics.js';
import { onScreen } from './travelCamera.mjs';
import { actOf, poseHero, seatsRound } from './heroPose.mjs';

/** How wide a hero's paper is on the map, in map units. */
const TALL = 33;
const FACES = { rest: ['eyes', 'lids', 'brows', 'mouth'], blink: ['blink', 'brows', 'mouth'], joy: ['joy'] };
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
/** Heroes already cut out, by recipe: they are ready at once when the map is opened again. */
const cut = new Map();

/** One hero's pictures on a small sheet of its own: { canvas, spots: { name: [u, v, w, h, x, y] } } (x, y, w, h on the paper, 0–1). */
async function cutOut(hero, { cell, lite }) {
    const key = `${cell}|${lite}|${JSON.stringify(hero)}`;
    if (cut.has(key)) return cut.get(key);
    const canvas = sheet(cell[0], cell[1]); const ctx = canvas.getContext('2d'); ctx.imageSmoothingQuality = 'high'; const spots = {};
    if (lite) {
        const picture = await createImageBitmap(await heroPicture({ ...hero, globe: undefined }, cell[0], { frame: 'whole', bare: true, keep: true }));
        ctx.drawImage(picture, 0, 0, cell[0], cell[1]); picture.close?.();
        spots.flat = [0, 0, cell[0], cell[1], 0, 0, 1, 1];
    } else {
        const all = Object.fromEntries((await heroParts(hero)).map((p) => [p.name, p]));
        Object.assign(all, Object.fromEntries((await heroParts(hero, { later: true })).map((p) => [p.name, p])));
        if (all.iris && all.eyes) { const eyes = sheet(all.eyes.bitmap.width, all.eyes.bitmap.height); eyesOf(null, all.eyes, all.iris, 1, 0, 0, eyes); all.eyes = { ...all.eyes, bitmap: eyes }; }
        const box = (names) => { const got = names.map((n) => all[n]).filter(Boolean); if (!got.length) return null; const x = Math.min(...got.map((p) => p.x)); const y = Math.min(...got.map((p) => p.y)); return { x, y, w: Math.max(...got.map((p) => p.x + p.w)) - x, h: Math.max(...got.map((p) => p.y + p.h)) - y, got }; };
        // The face is part of the head's picture, three times over: at rest, with its eyes shut, and laughing.
        const jobs = [...['wings', 'back', 'tail', 'hairBack', 'body', 'sleeve', 'armL', 'armR', 'upL', 'upR', 'top', 'hold', 'foreL', 'foreR', 'relic'].map((n) => [n, box([n])]), ...Object.entries(FACES).map(([n, face]) => [`head-${n}`, box(['ears', 'head', ...face, 'front'])]), ['flat', box(['wings', 'back', 'tail', 'hairBack', 'body', 'sleeve', 'armL', 'armR', 'top', 'ears', 'head', ...FACES.rest, 'front', 'hold', 'relic'])]].filter(([, b]) => b);
        for (let k = (cell[0] * 0.38) / PAPER; k > 0.03; k *= 0.9) {
            const scaleOf = (n) => (n === 'flat' ? k * 0.55 : k);
            const laid = []; let x = 2; let y = 2; let row = 0; let fits = true;
            for (const [n, b] of [...jobs].sort((p, q) => q[1].h * scaleOf(q[0]) - p[1].h * scaleOf(p[0]))) {
                const w = b.w * scaleOf(n); const h = b.h * scaleOf(n);
                if (x + w + 3 > cell[0]) { x = 2; y += row + 3; row = 0; }
                if (y + h + 2 > cell[1]) { fits = false; break; }
                laid.push([n, b, x, y, scaleOf(n)]); x += Math.ceil(w) + 3; row = Math.max(row, Math.ceil(h));
            }
            if (!fits) continue;
            laid.forEach(([n, b, px, py, s]) => { b.got.forEach((p) => ctx.drawImage(p.bitmap, px + (p.x - b.x) * s, py + (p.y - b.y) * s, p.w * s, p.h * s)); spots[n] = [px, py, b.w * s, b.h * s, b.x / PAPER, b.y / PAPER, b.w / PAPER, b.h / PAPER]; });
            break;
        }
        Object.values(all).forEach((p) => p.bitmap?.close?.());
    }
    const made = { canvas, spots };
    cut.set(key, made); if (cut.size > 90) cut.delete(cut.keys().next().value);
    return made;
}

export function createCampHeroes({ view, look, lite = false, calm = false, changed = () => {} }) {
    const cell = lite ? [128, 128] : [512, 256]; const grid = lite ? [8, 4] : [4, 10];
    const size = [cell[0] * grid[0], cell[1] * grid[1]]; const room = grid[0] * grid[1];
    view.openHeroes(...size);
    const kids = new Map(); // child → { spots, slot, since, act, actAt }
    let queue = []; let runners = 0; let told = null; let busy = false; let resting = false; let over = false; let slots = 0; let camps = [];
    const load = async () => {
        if (busy || resting || over) return;
        busy = true;
        while (queue.length && !resting && !over) {
            const kid = queue.shift(); if (kid.spots || slots >= room) continue;
            try {
                const { canvas, spots } = await cutOut(kid.hero, { cell, lite });
                if (over) return;
                const slot = slots; slots += 1; const x = (slot % grid[0]) * cell[0]; const y = Math.floor(slot / grid[0]) * cell[1];
                view.layHero(canvas, x, y);
                kid.spots = Object.fromEntries(Object.entries(spots).map(([n, [u, v, w, h, ...at]]) => [n, { part: [(x + u) / size[0], (y + v) / size[1], (x + u + w) / size[0], (y + v + h) / size[1]], at }]));
                kid.since = performance.now() / 1000; runners -= 1; if (runners <= 0) told?.(); changed();
            } catch (error) { quietly('campfire heroes')(error); }
            // One at a time, with a breath between them, so the camera never waits for a hero.
            await new Promise((r) => { setTimeout(r, 30); });
        }
        busy = false;
    };
    const show = (kid, x, y, depth, tall, t, { alpha = 1, act = '', actT = 0, run = 0, warm = 0, facing = 0 } = {}) => {
        if (!kid.spots || alpha <= 0.01) return;
        const born = Math.min(1, (performance.now() / 1000 - kid.since) * 2.2); const s = tall * (calm ? 1 : 1 - (1 - born) ** 3 * (1 - born * 0.6));
        const night = look.night; const tint = [1 + warm * (0.12 + night * 1.05), 1 + warm * (0.03 + night * 0.5), 1 + warm * (night * 0.05 - 0.04), alpha];
        view.add({ x, y: y + s * 0.01, depth, w: s * 0.52, h: s * 0.13, kind: 2, tint: [0.02, 0.01, 0.05, 0.42 * alpha], seed: 1 });
        const small = lite || !kid.spots['head-rest'];
        poseHero({ t: calm ? 0 : t, seed: kid.seed, act, actT, run, facing, flat: small || kid.far, wings: !kid.spots.foreL }).forEach(([name, m]) => {
            const spot = kid.spots[name]; if (!spot) return;
            const [px, py, pw, ph] = spot.at; const cx = px + pw / 2; const cy = py + ph / 2;
            view.add({ x: x + (m[0] * cx + m[2] * cy + m[4] - 0.5) * s, y: y + (m[1] * cx + m[3] * cy + m[5] - 0.94) * s, depth, w: pw * s, h: ph * s, kind: 3, part: spot.part, plane: [m[0], m[1], m[2], m[3]], tint });
        });
    };
    return {
        /** `all` = [{ key, x, y, place, kids: [{ id, name, hero }], mine }]: your own class is cut out first. */
        gather(all) {
            camps = all.map((c) => {
                const some = c.kids.slice(0, c.mine ? (lite ? 8 : 12) : lite ? 3 : 5); const seats = seatsRound(some.length);
                return { ...c, sitting: some.map((kid, i) => {
                    const stamp = JSON.stringify(kid.hero); let known = kids.get(kid.id);
                    if (!known || known.stamp !== stamp) { known = { ...kid, stamp, seed: (kids.size * 0.6180339) % 1 }; kids.set(kid.id, known); }
                    return { kid: known, dx: seats[i][0], dy: seats[i][1] };
                }).sort((a, b) => a.dy - b.dy) };
            });
            // Those who run behind their badge in a race first (your own class's before the others'), then the rest.
            const order = [...camps].sort((a, b) => Number(b.mine) - Number(a.mine)); const runs = (c) => (c.mine ? 5 : 3);
            queue = [...order.flatMap((c) => c.sitting.slice(0, runs(c)).map((s) => s.kid)), ...order.flatMap((c) => c.sitting.slice(runs(c)).map((s) => s.kid))].filter((k) => !k.spots);
            runners = order.reduce((n, c) => n + c.sitting.slice(0, runs(c)).filter((s) => !s.kid.spots).length, 0);
            void load();
        },
        /** While something moves the painter rests. */
        rest(on) { resting = on; if (!on) void load(); },
        /** Resolves when those who will run in a race are cut out. */
        runnersReady() { return runners > 0 && queue.length ? new Promise((resolve) => { told = resolve; }) : Promise.resolve(); },
        /** The heroes of a camp behind or before its fire. */
        draw(t, c, depth, side) {
            const camp = camps.find((one) => one.key === c.key); if (!camp) return;
            const joy = c.joy || 0;
            camp.sitting.forEach(({ kid, dx, dy }) => {
                if ((dy < 0) !== (side === 'back')) return;
                const now = performance.now() / 1000; const own = kid.act && now - kid.actAt < 2.3;
                const idle = own ? { act: kid.act, actT: (now - kid.actAt) / 2.3 } : joy > 0.05 ? { act: ['cheer', 'dance', 'hop'][Math.floor(kid.seed * 3)], actT: (t * 0.45 + kid.seed) % 1 } : actOf(t, kid.seed);
                const x = c.x + 18.5 + dx; const y = c.y + dy; kid.at = [x, y, depth, c.place]; kid.seen = c.show;
                show(kid, x, y, depth, TALL, t, { alpha: c.show, warm: Math.max(0.35, 1 - Math.hypot(dx, dy * 1.8) / 62), facing: -Math.sign(dx) * Math.min(1, Math.abs(dx) / 18), ...idle });
            });
        },
        /** The first few of a class running along behind its badge. `at(k)` gives the k-th one's spot. */
        run(key, t, many, at, { alpha = 1, speed = 1, act = '' } = {}) {
            const camp = camps.find((one) => one.key === key); if (!camp) return;
            const some = camp.sitting.slice(0, many).map(({ kid }, k) => ({ kid, spot: at(k) })).filter((one) => one.spot).sort((a, b) => a.spot.y - b.spot.y);
            some.forEach(({ kid, spot }) => show(kid, spot.x, spot.y, spot.depth, TALL * 1.12, t, { alpha, run: act ? 0 : speed, act, actT: (t * 0.45 + kid.seed) % 1, facing: spot.way || 0 }));
        },
        /** Far heroes are one picture each. */
        near(size) { kids.forEach((k) => { k.far = size * TALL < 46; }); },
        /** The hero under a spot of the screen, or null. */
        under(l, place, x, y) {
            let best = null;
            kids.forEach((kid) => {
                if (!kid.at || kid.at[3] !== place || !kid.spots || !(kid.seen > 0.6)) return;
                const p = onScreen(l, kid.at[0], kid.at[1], kid.at[2]); const h = TALL * p.size * 0.82; if (h < 34) return;
                const d = Math.hypot((x - p.x) / (h * 0.36), (y - (p.y - h * 0.5)) / (h * 0.56));
                if (d < 1 && (!best || d < best.d)) best = { d, kid, x: p.x, y: p.y - h };
            });
            return best;
        },
        play(kid, act) { kid.act = act; kid.actAt = performance.now() / 1000; },
        get count() { return slots; },
        destroy() { over = true; queue = []; }
    };
}
