/**
 * The travelling view of the Quest World: the sums of its camera. Pure.
 *
 * The land is one painting laid over a coarse relief of itself, so each spot has a place on the map
 * (sx, sy: map units, 1600 × 900 as everywhere) and a distance from the eye it was painted from. The camera looks at
 * a spot (`x`, `y`) at `zoom` screen pixels to a map unit. As it travels, the eye really moves a little
 * (LAND_PLACE, SKY_PLACE), so near things pass faster than far ones and towers rise as you come close.
 * With a `flat` lens it is a flat picture that only slides and grows.
 */
import { FOCAL } from '../land/landform.mjs';

/** What is painted: x, y, width, height. Wider than the map: the land runs on past its old frame. */
export const PAINTED = Object.freeze([-210, -110, 2020, 1050]);
/** Where the camera may look: x0, y0, x1, y1. */
export const BOUNDS = Object.freeze([-140, -100, 1735, 915]);
export const FAR = 320;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** How far away the land is, roughly, where the camera looks: a smooth slope, so that the view never jumps. */
export function groundDepth(y) {
    const from = clamp(y, 60, 900);
    // The depth of a level plane a little above the lake, by its height on the map.
    const level = (sy) => {
        const pitch = Math.atan2(sy - 450, FOCAL) + (27 * Math.PI) / 180;
        const eye = 170 * Math.sin((27 * Math.PI) / 180) - 8;
        return (eye / Math.sin(Math.max(0.2, pitch))) * Math.cos(Math.atan2(sy - 450, FOCAL));
    };
    return clamp(level(from), 100, 235);
}

/** How far away the Starward Way hangs in the Crystal Sky. */
export const WAY_DEPTH = 190;
/**
 * The two places of the journey: where the camera may look, how far its subject is, and how much the eye moves with
 * it. `story`: from top to bottom, what must be in
 * sight for the race to be seen whole; `head`: pixels kept free under the header in the view of the whole, on the land for the Portal's sign above its ring.
 * In the sky every isle hangs free with nothing behind it to tear, so the eye may travel much further.
 */
export const LAND_PLACE = Object.freeze({ id: 'land', bounds: BOUNDS, depth: groundDepth, lean: 0.17, rise: 0.10, stepIn: 0.24, story: Object.freeze([70, 752]), head: 42 });
export const SKY_PLACE = Object.freeze({ id: 'sky', bounds: Object.freeze([-20, -20, 1620, 905]), depth: () => WAY_DEPTH, lean: 0.42, rise: 0.34, stepIn: 0.34, story: Object.freeze([130, 750]), head: 0 });

/** The zoom at which a place just covers the window: "the whole land". */
export const wholeZoom = ({ width, height }, { bounds } = LAND_PLACE) => Math.max(width / (bounds[2] - bounds[0]), height / (bounds[3] - bounds[1]));
/** The buttons at the window's foot: the start of the road must not lie behind them, for there every class begins its month. */
const BAR = 56;
/**
 * The furthest the camera draws back: until the whole race stands between what hangs over the window's top (`top`
 * pixels) and what covers its foot (`foot`). In a low, wide window the land then floats between banks of cloud.
 */
export function farZoom(view, place = LAND_PLACE) {
    const covers = wholeZoom(view, place); const { width, height, top = 0, foot = 0 } = view;
    return Math.min(covers, Math.max((height - top - foot - BAR - place.head) / (place.story[1] - place.story[0]), width / (PAINTED[2] * 1.55), covers * 0.6));
}
/** Where the camera looks to see the whole of it: the road from its first step to its goal, between the board and the buttons. */
export function wholeView(view, place = LAND_PLACE) {
    const zoom = farZoom(view, place); const { top = 0, foot = 0 } = view;
    return keepInside({ x: 800, y: (place.story[0] + place.story[1]) / 2 + (foot + BAR - top - place.head) / 2 / zoom, zoom }, view, place);
}
/** The three distances, as steps from the whole land. */
export const DISTANCES = Object.freeze({ whole: 1, travel: 2.35, near: 4.1 });
export const MAX_STEP = 5;

/** A camera that never shows past the painting. */
export function keepInside(camera, view, place = LAND_PLACE) {
    const whole = wholeZoom(view, place); const edge = place.bounds;
    const zoom = clamp(camera.zoom, farZoom(view, place), whole * MAX_STEP); const { top = 0, foot = 0 } = view;
    const hx = view.width / 2 / zoom; const hy = view.height / 2 / zoom;
    const fit = (v, a, b) => (a > b ? (a + b) / 2 : clamp(v, a, b));
    return { x: fit(camera.x, edge[0] + hx, edge[2] - hx), y: fit(camera.y, edge[1] + hy - top / zoom, edge[3] - hy + (foot * 0.6) / zoom), zoom };
}

/** Everything the drawing needs from a camera: where the eye went, what is in the middle, how big. */
export function lens(camera, view, { flat = false, place = LAND_PLACE } = {}) {
    const depth = place.depth(camera.y);
    const tx = ((camera.x - 800) / FOCAL) * depth; const ty = ((450 - camera.y) / FOCAL) * depth;
    const near = 1 - 1 / Math.max(1, camera.zoom / wholeZoom(view, place));
    const eye = flat ? [0, 0, 0] : [tx * place.lean, ty * place.rise, depth * place.stepIn * near];
    const left = depth - eye[2];
    return {
        eye, middle: [(FOCAL * (tx - eye[0])) / left, (FOCAL * (ty - eye[1])) / left],
        scale: (camera.zoom * left) / depth, width: view.width, height: view.height
    };
}

/** Where a spot of the map stands on the screen, and how many pixels a map unit is there. */
export function onScreen(l, sx, sy, depth) {
    const left = Math.max(12, depth - l.eye[2]);
    const qx = (((sx - 800) * depth) / FOCAL - l.eye[0]) * (FOCAL / left);
    const qy = (((450 - sy) * depth) / FOCAL - l.eye[1]) * (FOCAL / left);
    return { x: l.width / 2 + l.scale * (qx - l.middle[0]), y: l.height / 2 - l.scale * (qy - l.middle[1]), size: (l.scale * depth) / left };
}

/** A flight between two cameras: it rises on the way when the road is long. `at(0..1)`. */
export function flight(from, to, view) {
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    const spread = far / (view.width / Math.min(from.zoom, to.zoom));
    const rise = clamp((spread - 0.5) * 0.4, 0, 0.75);
    const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
    return {
        ms: clamp(700 + spread * 700 + Math.abs(Math.log(to.zoom / from.zoom)) * 450, 700, 2600),
        at(t) {
            const k = ease(clamp(t, 0, 1));
            const zoom = Math.exp(Math.log(from.zoom) * (1 - k) + Math.log(to.zoom) * k - rise * Math.sin(Math.PI * k) ** 2);
            return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, zoom };
        }
    };
}

/** How quickly nearness may change across the map, per map unit: about three times the slope of level ground. */
const GIVE = 1.5e-5;
const LEAVES = new Set([5, 12]);
/**
 * The relief the painting is laid on, from what the painter saw (landRenderer.js#renderTravel): the distance at each
 * crossing of a grid, and a picture of what moves (red: leaves, green: water, blue: the waterfall).
 */
export function reliefFrom({ data, width, height }, columns = 256) {
    const rows = Math.round((columns * height) / width);
    const depthAt = (x, y) => { const i = ((height - 1 - clamp(y, 0, height - 1)) * width + clamp(x, 0, width - 1)) * 4; const v = data[i] * 256 + data[i + 1]; return v ? (v / 65535) * FAR : FAR; };
    const W = columns + 1; const H = rows + 1;
    const near = new Float32Array(W * H); // one over the distance
    const reach = Math.ceil(width / columns);
    for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
        // The nearest thing round each crossing: what stands in front keeps its shape, what is behind gives way.
        const cx = Math.round((i * width) / columns); const cy = Math.round((j * height) / rows);
        let d = FAR;
        for (let y = -reach; y <= reach; y += 2) for (let x = -reach; x <= reach; x += 2) d = Math.min(d, depthAt(cx + x, cy + y));
        near[j * W + i] = 1 / d;
    }
    // Behind a tower or the floating isle the land would be torn as the eye moves. So nearness may only fall away
    // gently from whatever stands in front: the ground behind it gives a little over a wide stretch instead.
    const fall = (GIVE * PAINTED[2]) / columns;
    const spread = (o, from, k) => { if (near[from] - fall * k > near[o]) near[o] = near[from] - fall * k; };
    for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const o = j * W + i; if (i) spread(o, o - 1, 1); if (j) { spread(o, o - W, 1); if (i) spread(o, o - W - 1, Math.SQRT2); if (i < W - 1) spread(o, o - W + 1, Math.SQRT2); } }
    for (let j = H - 1; j >= 0; j -= 1) for (let i = W - 1; i >= 0; i -= 1) { const o = j * W + i; if (i < W - 1) spread(o, o + 1, 1); if (j < H - 1) { spread(o, o + W, 1); if (i < W - 1) spread(o, o + W + 1, Math.SQRT2); if (i) spread(o, o + W - 1, Math.SQRT2); } }
    const depth = new Float32Array(W * H);
    for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
        let sum = 0; let n = 0;
        for (let y = -3; y <= 3; y += 1) for (let x = -3; x <= 3; x += 1) if (i + x >= 0 && i + x < W && j + y >= 0 && j + y < H) { const k = 1 / (1 + (x * x + y * y) * 0.3); sum += k * near[(j + y) * W + i + x]; n += k; }
        depth[j * W + i] = n / sum;
    }
    const moves = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
        const mat = data[((height - 1 - y) * width + x) * 4 + 2]; const o = (y * width + x) * 4;
        moves[o] = LEAVES.has(mat) ? 255 : 0; moves[o + 1] = mat === 6 ? 255 : 0; moves[o + 2] = mat === 13 ? 255 : 0; moves[o + 3] = mat;
    }
    const at = (sx, sy) => {
        const u = clamp(((sx - PAINTED[0]) / PAINTED[2]) * columns, 0, columns - 0.001); const v = clamp(((sy - PAINTED[1]) / PAINTED[3]) * rows, 0, rows - 0.001);
        const i = Math.floor(u); const j = Math.floor(v); const a = u - i; const b = v - j; const o = j * W + i;
        return (depth[o] * (1 - a) + depth[o + 1] * a) * (1 - b) + (depth[o + W] * (1 - a) + depth[o + W + 1] * a) * b;
    };
    /** What a spot is made of (meshKit.mjs#MAT); 255 is open sky. */
    const material = (sx, sy) => {
        const x = clamp(Math.round(((sx - PAINTED[0]) / PAINTED[2]) * width), 0, width - 1); const y = clamp(Math.round(((sy - PAINTED[1]) / PAINTED[3]) * height), 0, height - 1);
        return depthAt(x, y) >= FAR ? 255 : moves[(y * width + x) * 4 + 3];
    };
    return { depth, columns, rows, moves, width, height, at, material };
}

