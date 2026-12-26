// functions/livingHero/compose.mjs: builds a hero from its recipe. Fetches the pictures it needs, paints them in the
// hero's colours (the familiars' own formula), lays the soft shadows and hands back moving parts or one portrait.
// Runs in a worker of the browser, or on the server (portrait.js passes its own canvas and files); keeps the painted parts of the last heroes, so one new colour repaints one part.
import { linear, paintLayer } from './paint.mjs';
import { bends, GAZE, JOINTS, PAPER, partsOf, RESTING } from './recipe.mjs';
import { paintAura, paintMagic } from './magic.mjs';
import { dressed } from './classClothes.mjs';
import { HEAD_PARTS, raised } from './teacher.mjs';
import { sceneOf } from './catalogue.mjs';
import { drawPattern } from './patterns.mjs';
import { behindGlass, HOLDERS, layInGlass, pictureUrl } from './treasures.mjs';

/** What the browser paints with. */
const BROWSER = {
    canvas: (w, h) => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h })),
    book: async (url) => { const r = await fetch(url); if (!r.ok) throw new Error('hero art book'); return r.json(); },
    picture: async (url, raw) => { const r = await fetch(url); if (!r.ok) throw new Error('hero art ' + url); return createImageBitmap(await r.blob(), raw ? { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } : undefined); },
    Shape: globalThis.Path2D,
    pixels: (data, w, h) => new ImageData(data, w, h),
    webp: (cv) => (cv.convertToBlob ? cv.convertToBlob({ type: 'image/webp', quality: 0.9 }) : new Promise((ok) => { cv.toBlob(ok, 'image/webp', 0.9); }))
};
/** The eyes are two: the picture of the irises is cut at the nose, and each iris is set a little towards it, as eyes that look at you are. */
const NOSE = 586; const TOGETHER = [5, -3.5];
/** Close looks: the middle and the size on paper. 'stand' is the whole paper, exactly where the living hero stands on it. */
const CLOSE = { face: [545, 562, 372], eyes: [556, 524, 352], iris: [508, 532, 176], stand: [540, 540, 1080] };
/** A still pose. up: 'L', 'R' or 'LR' raises the arms; face: 'joy', 'wow', 'fierce' or 'tender'; gaze: where the eyes look, -1 to 1; head and arms: degrees. */
const FACELESS = { joy: ['eyes', 'iris', 'lids', 'brows', 'mouth'], wow: ['lids', 'brows', 'mouth'], fierce: ['lids', 'brows', 'mouth'], tender: ['lids', 'brows', 'mouth'] };
function posed(all, { up = '', face = '' }) { const add = new Set([...up].map((s) => `up${s}`).concat(face)); const gone = new Set([...[...up].map((s) => `arm${s}`), ...(FACELESS[face] || [])]); return all.filter(([n]) => (RESTING.has(n) ? add.has(n) : !gone.has(n))); }
/** The joint a part turns on, and how far. */
function turnOf(name, pose, joints) { if (HEAD_PARTS.has(name)) return pose.head ? [540, 648, pose.head] : null; const right = ['armR', 'upR', 'foreR', 'sleeve', 'hold'].includes(name); const by = right ? pose.right : ['armL', 'upL', 'foreL'].includes(name) ? pose.left : 0; return by ? [...joints[right ? 'R' : 'L'].shoulder, by] : null; }
/** What the head's shadow falls on, and how strongly. */
const UNDER_HEAD = { body: 0.34, top: 0.4, armL: 0.2, armR: 0.2, sleeve: 0.2, upL: 0.2, upR: 0.2, hairBack: 0.25 };

/** The eyes: the irises on the whites, turned by dx, dy on paper. The page uses it for every glance. */
export function eyesOf(canvas, white, iris, k, dx, dy, into = null) {
    const from = (p) => p.cv || p.bitmap; const W = from(white); const I = from(iris); white = white.u || white; iris = iris.u || iris; const cv = into || canvas(W.width, W.height); const g = cv.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(W, 0, 0); g.globalCompositeOperation = 'source-atop'; const kx = W.width / white.w; const half = Math.round(I.width * (NOSE - iris.x) / iris.w);
    for (const [sx, sw, own, far] of [[0, half, TOGETHER[0], 1], [half, I.width - half, TOGETHER[1], 0.84]]) { const u = iris.w / I.width; g.drawImage(I, sx, 0, sw, I.height, (iris.x + sx * u + own + dx * far - white.x) * kx, (iris.y + dy - white.y) * kx, sw * u * kx, iris.h * kx); } g.globalCompositeOperation = 'source-over'; return cv;
}

/** The square of paper a portrait shows: head and shoulders, centred on the face. `parts` need name, x, y and w. */
export function bustOf(parts) {
    const grown = parts.some((p) => p.u); const foot = grown ? 668 : 850; const tops = parts.filter((p) => ['head', 'front', 'ears'].includes(p.name)); const reach = 2 * Math.max(540 - Math.min(...tops.map((p) => p.x)), Math.max(...tops.map((p) => p.x + p.w)) - 540);
    const size = Math.max(grown ? 460 : 660, reach * 0.94, (foot - Math.min(...tops.map((p) => p.y))) * (grown ? 1.13 : 1.07)); return { left: 540 - size / 2, top: foot - size, size };
}

export function createComposer({ canvas, book: readBook, picture: readPicture, pixels, webp, Shape } = BROWSER) {
    const known = {}; let book = null; const sheets = new Map(); let held = 0; const painted = new Map();
    // Include derived parts (elbow cuts, blended shoulders and grips) in the
    // same budget as source layers when the wardrobe cycles through outfits.
    function remember(key, value) {
        painted.set(key, value);
        if (painted.size > 110) painted.delete(painted.keys().next().value);
    }
    const openBook = () => (book ||= readBook(known.book).catch((e) => { book = null; throw e; }));
    function sheet(name) {
        const kept = sheets.get(name); if (kept) { sheets.delete(name); sheets.set(name, kept); return kept.ready; }
        const entry = { size: 0 }; sheets.set(name, entry);
        entry.ready = readPicture(known[name], true).then((bmp) => {
            const cv = canvas(bmp.width, bmp.height); const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0); const { data } = g.getImageData(0, 0, bmp.width, bmp.height); const out = { data, w: bmp.width, h: bmp.height / 3 }; bmp.close?.();
            entry.size = data.length; held += data.length; for (const [k, s] of sheets) { if (held < 90e6 || k === name) break; if (!s.size) continue; held -= s.size; sheets.delete(k); } return out;
        }).catch((e) => { sheets.delete(name); throw e; });
        return entry.ready;
    }
    const raws = new Map(); const glasses = new Map();
    /** A treasure's own picture, read once: its background in the light of the glass, and where the thing lies in it. */
    function treasure(name, light) {
        const key = `${light}|${name}`; let kept = glasses.get(key); if (kept) return kept;
        kept = readPicture(known[name] || pictureUrl(name), false).then((bmp) => { const n = 320; const cv = canvas(n, n); const g = cv.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; const s = Math.min(bmp.width, bmp.height); g.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, n, n); bmp.close?.(); const got = g.getImageData(0, 0, n, n); const lies = behindGlass(got.data, n, light); g.putImageData(got, 0, 0); return { cv, lies }; }).catch(() => { glasses.delete(key); return null; });
        glasses.set(key, kept); if (glasses.size > 24) glasses.delete(glasses.keys().next().value); return kept;
    }
    /** The round window of a holder: light, the treasure, and the shine of the glass. A picture that cannot be reached leaves a clear glass. */
    async function window_(name, at, k) {
        const { seat: [cx, cy, rx, ry], light, ball } = HOLDERS[at]; const pic = await treasure(name, light); const w = Math.ceil(rx * 2 * k); const h = Math.ceil(ry * 2 * k); const cv = canvas(w, h); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
        g.setTransform(w / 2, 0, 0, h / 2, w / 2, h / 2); const round = () => { g.beginPath(); g.arc(0, 0, 0.995, 0, Math.PI * 2); }; const fill = (paint, how = 'source-over') => { g.globalCompositeOperation = how; g.fillStyle = paint; round(); g.fill(); g.globalCompositeOperation = 'source-over'; };
        const sky = g.createLinearGradient(0, -1, 0, 1); sky.addColorStop(0, light[0]); sky.addColorStop(1, light[1]); fill(sky);
        if (pic) {
            const { size, x, y } = layInGlass(pic.lies); g.save(); round(); g.clip();
            // The edge of a picture that is smaller than the glass melts into the light.
            const n = pic.cv.width; const soft = canvas(n, n); const q = soft.getContext('2d'); q.drawImage(pic.cv, 0, 0);
            if (pic.lies.plain) for (const [a, b, c, d] of [[0, 0, n, 0], [n, 0, 0, 0], [0, 0, 0, n], [0, n, 0, 0]]) { const f = q.createLinearGradient(a, b, c, d); f.addColorStop(0, 'rgb(0 0 0 / 0)'); f.addColorStop(0.07, 'rgb(0 0 0 / 1)'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = f; q.fillRect(0, 0, n, n); }
            // Large pictures are halved first, so a small locket stays clean.
            let from = soft; while (from.width > size * (w / 2) * 2) { const half = canvas(Math.round(from.width / 2), Math.round(from.height / 2)); const r = half.getContext('2d'); r.imageSmoothingQuality = 'high'; r.drawImage(from, 0, 0, half.width, half.height); from = half; }
            g.drawImage(from, x, y, size, size); g.restore();
        }
        const deep = g.createRadialGradient(-0.12, -0.16, ball ? 0.5 : 0.7, 0, 0, 1); deep.addColorStop(0, 'rgb(38 24 84 / 0)'); deep.addColorStop(0.75, `rgb(38 24 84 / ${ball ? 0.16 : 0.1})`); deep.addColorStop(1, `rgb(38 24 84 / ${ball ? 0.46 : 0.4})`); fill(deep);
        if (ball) { const low = g.createRadialGradient(0.2, 0.86, 0, 0.2, 0.86, 0.75); low.addColorStop(0, 'rgb(255 255 255 / .42)'); low.addColorStop(1, 'rgb(255 255 255 / 0)'); fill(low); }
        g.save(); round(); g.clip(); g.rotate(-0.72); const shine = g.createLinearGradient(0, -0.96, 0, -0.52); shine.addColorStop(0, `rgb(255 255 255 / ${ball ? 0.9 : 0.62})`); shine.addColorStop(1, 'rgb(255 255 255 / .04)'); g.fillStyle = shine; g.beginPath(); g.ellipse(0, -0.74, ball ? 0.46 : 0.5, 0.17, 0, 0, Math.PI * 2); g.fill(); g.restore();
        return { cv, x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2, shade: at === 'locket' ? 0.4 : 0, alpha: 1, fit: true, missing: !pic };
    }
    /** One picture in its colours, with its place on the paper. */
    async function layer([name, tints, how = {}], k) {
        if (how.glass) return window_(name, how.glass, k);
        if (how.raw) { const [x, y, size] = how.raw; let pic = raws.get(name); if (!pic) { pic = readPicture(known[name], false).catch((e) => { raws.delete(name); throw e; }); raws.set(name, pic); } const cv = canvas(Math.round(size * k), Math.round(size * k)); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(await pic, 0, 0, cv.width, cv.height); return { cv, x, y, w: size, h: size, shade: 0, alpha: 1 }; }
        const at = (await openBook()).at[name]; if (!at) return null;
        const src = await sheet(name); const [x, y, w, h, pw, ph] = at; const cv = canvas(pw, ph); const g = cv.getContext('2d', how.dye ? { willReadFrequently: true } : undefined); let dye = null;
        if (how.dye) { g.setTransform(k, 0, 0, k, -x * k, -y * k); drawPattern(g, how.dye, Shape); g.setTransform(1, 0, 0, 1, 0, 0); dye = { data: g.getImageData(0, 0, pw, ph).data, colour: linear(how.dye.colour), on: how.dye.on }; }
        const four = [0, 1, 2, 3].map((i) => linear(tints[i] || '#ffffff')); g.putImageData(pixels(paintLayer(src, ph, [0, 0, pw, ph], four, [], false, null, dye), pw, ph), 0, 0);
        if (how.cut) { const c = how.cut; g.globalCompositeOperation = 'destination-out'; g.setTransform(k, 0, 0, k, -x * k, -y * k); g.beginPath(); g.rect(0, 0, PAPER, c.cy); g.fill(); g.beginPath(); g.ellipse(c.cx, c.cy, c.rx, c.ry, 0, 0, Math.PI); g.fill(); g.setTransform(1, 0, 0, 1, 0, 0); }
        const f = how.fit; const seat = f ? { x: f[0] + (x - f[0]) * f[2], y: f[1] + (y - f[1]) * f[2], w: w * f[2], h: h * f[2], fit: true } : { x, y, w, h };
        return { cv, ...seat, shade: how.shade || 0, alpha: how.alpha || 1 };
    }
    /** A soft shadow of `from` on what is already painted in `g`. Blurred by shrinking, which every browser can do. */
    function shadow(g, from, k, x, y, strength) {
        const s = 1 / 9; const pad = 5; const W = Math.ceil(from.w * k * s) + pad * 2; const H = Math.ceil(from.h * k * s) + pad * 2; const small = canvas(W, H); const q = small.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(from.cv, pad, pad, W - pad * 2, H - pad * 2);
        q.globalCompositeOperation = 'source-in'; q.fillStyle = '#3a1838'; q.fillRect(0, 0, W, H);
        g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = strength; g.imageSmoothingQuality = 'high'; g.drawImage(small, (from.x - x + 2) * k - pad / s, (from.y - y + 13) * k - pad / s, W / s, H / s); g.restore();
    }
    async function part(name, list, k, under) {
        const key = JSON.stringify([name, list, under?.key]); const kept = painted.get(key); if (kept) { painted.delete(key); remember(key, kept); return kept; }
        const got = (await Promise.all(list.map((l) => layer(l, k)))).filter(Boolean); if (!got.length) return null;
        const x = Math.min(...got.map((l) => l.x)); const y = Math.min(...got.map((l) => l.y)); const w = Math.max(...got.map((l) => l.x + l.w)) - x; const h = Math.max(...got.map((l) => l.y + l.h)) - y;
        const cv = canvas(Math.ceil(w * k), Math.ceil(h * k)); const g = cv.getContext('2d');
        for (const l of got) { if (l.shade) shadow(g, l, k, x, y, l.shade); g.globalAlpha = l.alpha; if (l.fit) g.drawImage(l.cv, (l.x - x) * k, (l.y - y) * k, l.w * k, l.h * k); else g.drawImage(l.cv, (l.x - x) * k, (l.y - y) * k); g.globalAlpha = 1; }
        if (under && UNDER_HEAD[name]) shadow(g, under.part, k, x, y, UNDER_HEAD[name]);
        const made = { name, cv, x, y, w, h, key }; if (!got.some((l) => l.missing)) remember(key, made); return made;
    }
    // Soften the round end of the sleeve where it meets the chest. Only blend
    // over opaque clothing, leaving the outer silhouette and bare edges intact.
    function joinShoulder(arm, body, joint, side, k) {
        const key = `join|${arm.key}|${body.key}`;
        const kept = painted.get(key);
        if (kept) return kept;
        const cv = canvas(arm.cv.width, arm.cv.height);
        const g = cv.getContext('2d');
        g.drawImage(body.cv, (body.x - arm.x) * k, (body.y - arm.y) * k);
        const x = (joint[0] - arm.x) * k;
        const dir = side === 'L' ? 1 : -1;
        const blend = g.createLinearGradient(x - dir * 36 * k, 0, x + dir * 30 * k, 0);
        blend.addColorStop(0, 'rgba(0,0,0,0)');
        blend.addColorStop(1, 'rgba(0,0,0,.92)');
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = blend;
        g.fillRect(0, 0, cv.width, cv.height);
        g.globalCompositeOperation = 'source-out';
        g.drawImage(arm.cv, 0, 0);
        const joined = { ...arm, cv, key };
        remember(key, joined);
        return joined;
    }

    // The carrying sleeve belongs under the collar and chin. The object stays
    // in front. For a closed fist cut the handle out behind the fingers, using
    // the actual painted hand as the mask. Never cut a shield or a cupped item.
    async function carry(layers, k, under) {
        const arm = layers.find(([file]) => /^(gm_)?arm_/.test(file));
        if (!arm) return part('hold', layers, k);
        const sleeve = await part('sleeve', [arm], k, under);
        const object = await part('hold', layers.filter((layer) => layer !== arm), k);
        if (!sleeve || !object || layers[0] === arm) return [sleeve, object];
        const key = `grasp|${sleeve.key}|${object.key}`;
        let grasp = painted.get(key);
        if (!grasp) {
            const cv = canvas(object.cv.width, object.cv.height);
            const g = cv.getContext('2d');
            g.drawImage(object.cv, 0, 0);
            g.globalCompositeOperation = 'destination-out';
            // Keep the head end of wide props intact, even across a shoulder.
            const wrist = Math.round(sleeve.cv.width * 0.6);
            const width = sleeve.cv.width - wrist;
            g.drawImage(sleeve.cv, wrist, 0, width, sleeve.cv.height,
                (sleeve.x - object.x) * k + wrist, (sleeve.y - object.y) * k, width, sleeve.cv.height);
            grasp = { ...object, cv, key };
            remember(key, grasp);
        }
        return [sleeve, grasp];
    }

    /** A raised arm as its upper arm and its forearm. Each ends in a half round as wide as the sleeve there, so they stay one arm however it bends. */
    function bent(arm, k, { elbow: [ex, ey], along: [ax, ay] }) {
        const fore = arm.name.replace('up', 'fore'); const keys = [arm.name, fore].map((n) => `${n}|${arm.key}`); const kept = keys.map((key) => painted.get(key)); if (kept[0] && kept[1]) return kept;
        const { width, height } = arm.cv; const seen = arm.cv.getContext('2d').getImageData(0, 0, width, height).data; const X = (ex - arm.x) * k; const Y = (ey - arm.y) * k;
        const wide = (way) => { let d = 0; while (d < 90 * k) { const x = Math.round(X - ay * way * d); const y = Math.round(Y + ax * way * d); if (x < 0 || y < 0 || x >= width || y >= height || seen[(y * width + x) * 4 + 3] < 128) break; d += 0.5; } return d; };
        const [one, two] = [wide(1), wide(-1)]; const cx = X - (ay * (one - two)) / 2; const cy = Y + (ax * (one - two)) / 2; const turn = Math.atan2(ay, ax); const far = width + height;
        return [Math.PI, 0].map((way, i) => {
            const cv = canvas(width, height); const g = cv.getContext('2d'); g.translate(cx, cy); g.rotate(turn + way); g.fillRect(0, -far, far, far * 2); g.beginPath(); g.arc(0, 0, (one + two) / 2, 0, Math.PI * 2); g.fill();
            g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.drawImage(arm.cv, 0, 0); const made = { ...arm, name: i ? fore : arm.name, cv, key: keys[i] }; remember(keys[i], made); return made;
        });
    }
    /**
     * All parts of a hero, back to front. The hair and hat throw their shade on the bare head too.
     * which: 'still' (one picture), 'rest' (what moves at rest) or 'later' (the other faces and the raised arms).
     */
    async function build(hero, which, pose = null) {
        const { scale: k } = await openBook(); const still = which === 'still'; const all = partsOf(hero, { giving: !still || Boolean(pose) }); const list = pose ? posed(all, pose) : all.filter(([n]) => RESTING.has(n) === (which === 'later')); const head = await part('head', all.find(([n]) => n === 'head')[1], k);
        const under = hero.gm ? { part: raised(head), key: `gm|${head.key}` } : { part: head, key: head.key };
        const parts = (await Promise.all(list.map(([name, layers]) => {
            if (name === 'head') return head;
            if (name === 'hold') return carry(layers, k, under);
            return part(name, layers, k, HEAD_PARTS.has(name) ? { part: head, key: head.key } : under);
        }))).flat().filter(Boolean);
        const sleeve = parts.findIndex((p) => p.name === 'sleeve');
        if (sleeve >= 0) {
            const [arm] = parts.splice(sleeve, 1);
            parts.splice(parts.findIndex((p) => p.name === 'body') + 1, 0, arm);
        }
        if (still) { const e = parts.findIndex((p) => p.name === 'eyes'); const i = parts.findIndex((p) => p.name === 'iris'); if (i >= 0) { const [dx, dy] = pose?.gaze ? [pose.gaze[0] * GAZE[0], pose.gaze[1] * GAZE[1]] : list.find(([n]) => n === 'iris')[1][0][2].at; parts[e] = { ...parts[e], cv: eyesOf(canvas, parts[e], parts[i], k, dx, dy) }; parts.splice(i, 1); } }
        // The forearm of a raised arm is in front of everything, its shoulder under the clothes.
        if (bends(hero)) for (const side of ['L', 'R']) { const i = parts.findIndex((p) => p.name === `up${side}`); if (i < 0) continue; const [upper, fore] = bent(parts[i], k, JOINTS[hero.gm ? 'grown' : 'child'][side]); parts[i] = upper; parts.push(fore); }
        const body = parts.find((p) => p.name === 'body') || (which === 'later' && await part('body', all.find(([n]) => n === 'body')[1], k, under));
        if (body && bends(hero)) {
            const joints = JOINTS[hero.gm ? 'grown' : 'child'];
            parts.forEach((p, i) => {
                if (!['armL', 'armR', 'upL', 'upR', 'sleeve'].includes(p.name)) return;
                const side = p.name.endsWith('L') ? 'L' : 'R';
                parts[i] = joinShoulder(p, body, joints[side].shoulder, side, k);
            });
        }
        const front = parts.find((p) => p.name === 'front');
        if (front && head) { const i = parts.indexOf(head); const key = `shaded|${head.key}|${front.key}`; let made = painted.get(key); if (!made) { const cv = canvas(head.cv.width, head.cv.height); const g = cv.getContext('2d'); g.drawImage(head.cv, 0, 0); shadow(g, front, k, head.x, head.y, 0.34); made = { ...head, cv, key }; remember(key, made); } parts[i] = made; }
        return hero.gm ? parts.map((p) => (HEAD_PARTS.has(p.name) ? raised(p) : p)) : parts;
    }

    /** @returns the moving parts as bitmaps, `have` lists the keys the page already shows */
    async function full(hero, where, have = [], later = false) {
        Object.assign(known, where); const parts = await build(hero, later ? 'later' : 'rest');
        return { parts: await Promise.all(parts.map(async ({ name, x, y, w, h, u, key, cv }) => ({ name, x, y, w, h, u, key, bitmap: have.includes(key) ? null : await createImageBitmap(cv) }))) };
    }
    /**
     * One finished picture. frame: 'bust' (the portrait: head and shoulders, centred on the face), 'whole', or for the
     * Forge's small choices 'face', 'eyes' and 'iris' (close), 'head' and 'body' (all of it).
     * `bare` leaves the background out.
     */
    async function flat(hero, px, where, { frame = 'bust', bare = false, pose = null } = {}) {
        Object.assign(known, where); const parts = (await build(hero, 'still', pose)).filter((p) => p.name !== 'globe' || ['whole', 'stand'].includes(frame)); const cv = canvas(px, px); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
        const near = CLOSE[frame]; const all = frame === 'head' ? parts.filter((p) => ['head', 'front', 'ears'].includes(p.name)) : parts; const x0 = Math.min(...all.map((p) => p.x)); const x1 = Math.max(...all.map((p) => p.x + p.w)); const y0 = Math.min(...all.map((p) => p.y)); const y1 = Math.max(...all.map((p) => p.y + p.h)); const reach = 2 * Math.max(540 - x0, x1 - 540); const chin = hero.gm ? 560 : 730;
        const wide = frame === 'head' ? Math.max(hero.gm ? 330 : 480, reach * 0.98, (chin - y0) * 1.04) : Math.max(reach * 1.06, (y1 - y0) * 1.1); const { left, top, size } = near ? { left: near[0] - near[2] / 2, top: near[1] - near[2] / 2, size: near[2] } : frame === 'bust' ? bustOf(parts) : { left: 540 - wide / 2, top: frame === 'head' ? chin - wide : y1 - wide * 0.955, size: wide }; const z = px / size;
        if (!bare) { const scene = await readPicture(known[sceneOf(hero)], false); const s = frame === 'bust' ? 1.35 : 1.25; const foot = frame === 'bust' ? 1.0 : 0.93; g.drawImage(scene, (px - px * s) / 2, px * foot - px * s * 0.765, px * s, px * s); const glow = g.createRadialGradient(px / 2, px * 0.45, px * 0.1, px / 2, px * 0.45, px * 0.62); glow.addColorStop(0, 'rgb(255 250 235 / .42)'); glow.addColorStop(1, 'rgb(255 250 235 / 0)'); g.fillStyle = glow; g.fillRect(0, 0, px, px); paintAura(g, dressed(hero).aura, px, Shape, frame === 'bust' ? [0.5, 0.52, 0.62] : [0.5, 0.52, 0.5]); paintMagic(g, hero.magic, px, Shape); }
        if (frame === 'whole' || frame === 'body') { g.save(); g.translate(px / 2, (1012 - top) * z); g.scale(1, 0.2); const r = g.createRadialGradient(0, 0, 0, 0, 0, 190 * z); r.addColorStop(0, 'rgb(35 25 60 / .45)'); r.addColorStop(1, 'rgb(35 25 60 / 0)'); g.fillStyle = r; g.fillRect(-200 * z, -200 * z, 400 * z, 400 * z); g.restore(); }
        for (const p of parts) {
            const turn = pose && turnOf(p.name, pose, JOINTS[hero.gm ? 'grown' : 'child']); if (turn) { g.save(); g.translate((turn[0] - left) * z, (turn[1] - top) * z); g.rotate((turn[2] * Math.PI) / 180); g.translate((left - turn[0]) * z, (top - turn[1]) * z); }
            g.drawImage(p.cv, (p.x - left) * z, (p.y - top) * z, p.w * z, p.h * z); if (turn) g.restore();
        }
        return { blob: await webp(cv) };
    }
    return { full, flat };
}
