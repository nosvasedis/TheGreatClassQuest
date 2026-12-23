// features/portalStage/portalStageCore.mjs
// The stage every Portal scene plays on (the Portal story, the Guardian, the Portal banner):
// which light the hour gives, where the gate stands in its picture, where the runes sit on the
// arch and where every hero of the class stands before it. Pure: no DOM.
// Tests: tests/portal-stage.test.mjs.

/** The Portal's isle as it is modelled for the stage (features/questWorld/land/landModels.mjs#floatingRock). */
export const GATE = Object.freeze({ x: 0, y: 5.02, z: -0.6, r: 3 });

/** The stage camera: a child's view of the gate, a little below its heart. */
export const STAGE_CAMERA = Object.freeze({ eye: Object.freeze([0, 4.4, 25]), look: Object.freeze([0, 3.5, 0]), fov: 0.54, aspect: 4 / 3 });

const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

/** A point of the model as a share (0–1) across and down the gate's picture. */
export function onPicture(point, camera = STAGE_CAMERA) {
    const forward = unit(sub(camera.look, camera.eye));
    const right = unit(cross(forward, [0, 1, 0]));
    const up = cross(right, forward);
    const d = sub(point, camera.eye);
    const f = 1 / Math.tan(camera.fov / 2);
    const depth = dot(d, forward);
    return { x: 0.5 + (dot(d, right) * f) / (depth * camera.aspect * 2), y: 0.5 - (dot(d, up) * f) / (depth * 2) };
}

/** The ring in the picture: its heart (shares of width and height) and its inner radius (share of width). */
export const RING = Object.freeze((() => {
    const heart = onPicture([GATE.x, GATE.y, GATE.z + 0.5]);
    const side = onPicture([GATE.x + GATE.r, GATE.y, GATE.z + 0.5]);
    return { x: heart.x, y: heart.y, r: side.x - heart.x };
})());

/** The part of the day the stage is lit for: the real sky's own part when it is known, else the clock's. */
export const STAGE_LIGHTS = Object.freeze(['dawn', 'day', 'golden', 'twilight', 'night']);
export function stageLight(hour, sky = '') {
    if (STAGE_LIGHTS.includes(sky)) return sky;
    const h = ((Number(hour) || 0) % 24 + 24) % 24;
    if (h >= 6 && h < 8) return 'dawn';
    if (h >= 8 && h < 16) return 'day';
    if (h >= 16 && h < 18) return 'golden';
    if (h >= 18 && h < 20) return 'twilight';
    return 'night';
}

/** The rune stones over the arch, in ring radii from its heart, left to right: each on a stone of its own (24° apart). */
export function runeSpots(count) {
    const n = Math.max(0, Math.floor(Number(count) || 0));
    return Array.from({ length: n }, (_, i) => {
        const a = ((-90 + (i - (n - 1) / 2) * 48) * Math.PI) / 180;
        return { x: +(Math.cos(a) * 1.17).toFixed(3), y: +(Math.sin(a) * 1.17).toFixed(3) };
    });
}

/**
 * The class before the gate: rows of heroes across `width` × `height` px, every one of them
 * seen. As few rows as leave the faces big; a row that is not full stands in the middle, and
 * rows sit half a step aside so nobody hides behind anybody. Heroes keep their order, front
 * row last. Returns { size, rows, spots: [{x, y}] } with x, y from the middle of the box.
 */
export function crowdLayout(count, width, height, { names = true, largest = 84 } = {}) {
    const n = Math.max(0, Math.floor(Number(count) || 0));
    if (!n) return { size: 0, rows: 0, spots: [] };
    const tall = names ? 1.42 : 1.14; // a face and its name tag, in faces
    const wide = names ? 1.5 : 1.2;
    let best = null;
    for (let rows = 1; rows <= Math.min(6, n); rows += 1) {
        const across = Math.ceil(n / rows);
        const size = Math.min(largest, width / ((across + (rows > 1 ? 0.5 : 0)) * wide), height / (rows * tall));
        if (!best || size > best.size + 0.5) best = { size, rows, across };
    }
    const { size, rows } = best;
    const counts = Array.from({ length: rows }, (_, r) => Math.floor(n / rows) + (r >= rows - (n % rows) ? 1 : 0));
    const stepX = Math.min(size * wide * 1.12, width / (Math.max(...counts) + (rows > 1 ? 0.5 : 0)));
    const stepY = Math.min(size * tall * 1.06, height / rows);
    const spots = [];
    counts.forEach((k, r) => {
        const same = rows > 1 && counts[0] === counts[rows - 1];
        const aside = same ? (r % 2 ? 0.25 : -0.25) * stepX : 0;
        for (let i = 0; i < k; i += 1) spots.push({ x: +((i - (k - 1) / 2) * stepX + aside).toFixed(1), y: +((r - (rows - 1) / 2) * stepY - (names ? size * 0.14 : 0)).toFixed(1) });
    });
    return { size: +size.toFixed(1), rows, spots };
}

const between = (low, value, high) => Math.max(low, Math.min(high, value));

/**
 * Where everything stands on a screen of `W` × `H` px. A wide screen parts the class into two
 * wings with its emblem on the path between them and keeps the sides of the gate free for the
 * closing cards; an upright phone puts the class in one block under the gate, and the cards
 * come up from below (`sheet`).
 */
export function stageLayout(W, H, count) {
    const wings = W / H > 1.15;
    const sheet = W < 960 || !wings;
    const top = wings ? between(58, H * 0.15, 170) : between(84, H * 0.12, 130);
    const gate = wings ? Math.min(H * 1.02, W * 0.86) : Math.min(W * 1.5, H * 0.8);
    const ring = gate * RING.r;
    const heartY = top + ring * 1.44 + H * 0.008;
    const emblem = wings ? H * 0.155 : Math.min(W * 0.24, H * 0.13);
    if (wings) {
        const emblemY = Math.max(H * 0.69, heartY + ring * 1.5 + emblem * 0.5);
        const boxTop = H * 0.6; const boxH = H * 0.3;
        const gap = Math.max(emblem * 0.95, Math.min(170, W * 0.12));
        const wing = Math.min(W / 2 - gap - 18, H * 0.86);
        const left = Math.ceil(count / 2);
        const names = H >= 560;
        const one = crowdLayout(left, wing, boxH, { names, largest: H * 0.11 });
        const two = crowdLayout(count - left, wing, boxH, { names, largest: one.size || H * 0.11 });
        const size = two.size ? Math.min(one.size, two.size) : one.size;
        const y = boxTop + boxH / 2;
        const spots = [...one.spots.map((s) => ({ x: s.x - gap - wing / 2, y: s.y + y })), ...two.spots.map((s) => ({ x: s.x + gap + wing / 2, y: s.y + y }))];
        return { wings, sheet, top, gate, ring, heartY, emblem, emblemY, names, size, spots };
    }
    const emblemY = heartY + ring * 1.62 + emblem * 0.5;
    const boxTop = emblemY + emblem * 0.86;
    const boxH = Math.max(60, H - boxTop - Math.max(138, H * 0.165));
    const block = crowdLayout(count, W - 24, boxH, { names: true, largest: 76 });
    const names = block.size >= 40;
    const crowd = names ? block : crowdLayout(count, W - 24, boxH, { names: false, largest: 64 });
    return { wings, sheet, top, gate, ring, heartY, emblem, emblemY, names, size: crowd.size, spots: crowd.spots.map((s) => ({ x: s.x, y: s.y + boxTop + boxH / 2 })) };
}

/** The gate's ring drawn plainly, for a laptop that cannot paint the picture. Box: 200 × 200, the opening's radius 70. */
export function plainRingSvg() {
    const at = (a, r) => `${(100 + Math.sin(a) * r).toFixed(1)} ${(100 - Math.cos(a) * r).toFixed(1)}`;
    const turn = (Math.PI * 2) / 15;
    const stones = Array.from({ length: 15 }, (_, i) => {
        const key = i % 3 === 0; const [a, b] = [(i - 0.47) * turn, (i + 0.47) * turn]; const r = key ? 98 : 92;
        return `<path d="M${at(a, 70)}L${at(a, r)}A${r} ${r} 0 0 1 ${at(b, r)}L${at(b, 70)}A70 70 0 0 0 ${at(a, 70)}Z" fill="${key ? '#ece2f5' : ['#cbbfdf', '#b9add0', '#d6cbe6'][i % 3]}" stroke="#4a3a78" stroke-width="1.6" stroke-linejoin="round"/>`;
    }).join('');
    return `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false"><circle cx="100" cy="100" r="71" fill="#433da8"/>${stones}</svg>`;
}
