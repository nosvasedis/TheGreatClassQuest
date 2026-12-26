/**
 * The clearing round a class's campfire, seen from beside it: the tent in the class's cloth, logs, lights and stones,
 * and behind them the land the class has come to (cottages, peaks, the citadel, the crystals, or an isle of the
 * Crystal Sky). Drawn by landRenderer.js#renderPlan through CAMP_EYE; the heroes stand in it afterwards
 * (travel/campScene.js), at the places campSpot() gives. The fire burns at 0, 0, 0. Pure.
 */
import { MAT, Mesh, rgb, seeded, shade } from './meshKit.mjs';
import { fbm, smooth } from './landform.mjs';
import * as model from './landModels.mjs';
import * as prop from './monthProps.mjs';
import { modelMesh } from './landPlan.mjs';
import { CAMP_CLOTHS } from './campModel.mjs';
import { lookOf } from '../monthLook.mjs';
import { PLACE_REALM, dressPlace } from './placePlan.mjs';

/** The picture is 1600 × 900 units, as the map is; the fire's foot lies at CAMP_FIRE on it. */
export const CAMP_SIZE = Object.freeze({ width: 1600, height: 900 });
export const CAMP_EYE = Object.freeze({ eye: Object.freeze([0, 4.7, 23]), forward: Object.freeze([0, -0.055, -1]), fov: 36 });
const F = CAMP_SIZE.height / 2 / Math.tan((CAMP_EYE.fov * Math.PI) / 360);
const DIP = Math.atan(-CAMP_EYE.forward[1]);

/** Where a spot of the clearing is on the picture: { x, y, size } (size: units of the picture for one of the land). */
export function campSpot(x, y, z) {
    const dy = y - CAMP_EYE.eye[1]; const away = CAMP_EYE.eye[2] - z;
    const depth = away * Math.cos(DIP) - dy * Math.sin(DIP); const up = dy * Math.cos(DIP) + away * Math.sin(DIP);
    return { x: CAMP_SIZE.width / 2 + (x / depth) * F, y: CAMP_SIZE.height / 2 - (up / depth) * F, size: F / depth };
}
export const CAMP_FIRE = Object.freeze(campSpot(0, 0, 0));

/** Seen from the ground everything stands against the light: softer sun, and more of the sky's light in the shade. */
export const campLight = (base) => ({ sun: base.sun.map((v) => v * 0.74), sky: base.sky.map((v) => v * 1.55), bounce: base.bounce.map((v, i) => v * [3.4, 3.1, 3][i]) });

/** The part of the land a class camps in. */
export const campRealm = (at, up = false) => (up ? 'sky' : at >= 85 ? 'crystal' : at >= 60 ? 'gold' : at >= 30 ? 'silver' : 'bronze');
export const CAMP_REALMS = Object.freeze(['bronze', 'silver', 'gold', 'crystal', 'sky']);

const GEMS = ['#a06be8', '#8a55dc', '#c08bff', '#6fc8f0', '#e29bf2', '#6f8df0'];
const LIGHTS = ['#ffd257', '#ff8f6a', '#8fe0ff', '#c6a2ff', '#a4ec9a'];
const flat = (x, z) => smooth(7.5, 15, Math.hypot(x, z * 1.15));
const RISE = { bronze: 2.2, silver: 7, gold: 3.2, crystal: 3.4, sky: 0 };
/** How the ground lies: level round the fire, soft banks behind, and the hill the far things stand on. */
export const campGround = (realm) => (x, z) => {
    if (realm === 'sky') { const r = Math.hypot(x * 0.8, z + 1); return (fbm(x * 0.18 + 3, z * 0.18, 2) - 0.1) * 0.5 * flat(x, z) - smooth(13, 19, r) * 5 * smooth(9, 2, z); }
    const back = smooth(-9, -46, z); const side = smooth(11, 24, Math.abs(x)) * smooth(14, -6, z);
    return ((fbm(x * 0.09 + 5, z * 0.09, 3) + 0.25) * 2.4 + side * 1.5) * flat(x, z) * smooth(11, 3, z) + back * RISE[realm];
};

function ground(m, realm, look) {
    const height = campGround(realm); const grass = look.grass.map(rgb); const earth = rgb(look.snow > 0.5 ? '#b9a892' : '#b08a5c');
    const xs = Array.from({ length: 73 }, (_, i) => { const k = (i / 72) * 2 - 1; return Math.sign(k) * (Math.abs(k) * 16 + Math.abs(k) ** 3 * 44); });
    const zs = Array.from({ length: 61 }, (_, i) => { const k = i / 60; return 12.4 - k * 24 - k ** 3 * 50; });
    const normal = (x, z) => { const e = 0.3; return [height(x - e, z) - height(x + e, z), e * 2, height(x, z - e) - height(x, z + e)]; };
    const colour = (x, z) => {
        const n = fbm(x * 0.22 + 9, z * 0.22, 3); const a = grass[n > 0.12 ? 2 : n < -0.12 ? 1 : 0]; const b = grass[0]; const k = Math.min(1, Math.abs(n) * 3.2);
        // Feet have worn the ground bare round the fire, and a path runs off to where the class came from.
        const worn = Math.max(smooth(4.6, 2.2, Math.hypot(x, z * 1.2) + fbm(x * 0.9, z * 0.9, 2) * 1.4), smooth(1.5, 0.6, Math.abs(x - 3.5 - Math.sin(z * 0.13) * 3.4 + fbm(z * 0.4, 2, 2)) / (1 + Math.max(0, -z) * 0.012)) * smooth(-3, -8, z) * 0.85) * (realm === 'sky' ? 0.6 : 1);
        return a.map((v, i) => { const g = b[i] + (v - b[i]) * k; return Math.round(g + (earth[i] * (0.92 + n * 0.25) - g) * worn); });
    };
    for (let j = 0; j < zs.length - 1; j += 1) for (let i = 0; i < xs.length - 1; i += 1) {
        const at = [[xs[i], zs[j]], [xs[i + 1], zs[j]], [xs[i + 1], zs[j + 1]], [xs[i], zs[j + 1]]];
        const p = at.map(([x, z]) => [x, height(x, z), z]); const n = at.map(([x, z]) => { const v = normal(x, z); const l = Math.hypot(...v); return v.map((c) => c / l); }); const c = at.map(([x, z]) => colour(x, z));
        [0, 1, 2, 0, 2, 3].forEach((k) => m.vertex(p[k], n[k], c[k], MAT.PLAIN));
    }
    return height;
}

const POLES = [[-11.5, -4.4], [-3.4, -8.6], [4.6, -8.8], [12.2, -4.8]]; const LAMP_POSTS = [[-10.8, 2.4, 0.4], [10.9, 2, 2.9]]; const HIGH = 5.1;
/** Everything that shines by itself, on the picture: the bulbs on their string (monthProps.mjs#bunting hangs them), the two lamps, the tent's lantern. */
export function campLamps(realm) {
    const height = campGround(realm); const bulbs = []; const hue = (hex) => rgb(hex).map((v) => v / 255);
    for (let i = 0; i < POLES.length - 1; i += 1) {
        const [p, q] = [POLES[i], POLES[i + 1]].map(([x, z]) => [x, height(x, z), z]); const len = Math.hypot(q[0] - p[0], q[2] - p[2]); const n = Math.max(4, Math.round(len / 0.9));
        for (let k = 0; k < n; k += 1) { const t = (k + 0.5) / n; bulbs.push({ ...campSpot(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + HIGH - 0.16 - Math.sin(t * Math.PI) * Math.min(1.3, len * 0.11), p[2] + (q[2] - p[2]) * t), tint: hue(LIGHTS[k % LIGHTS.length]) }); }
    }
    return { bulbs, lamps: LAMP_POSTS.map(([x, z, ry]) => campSpot(x + Math.cos(ry) * 0.56, height(x, z) + 2.2, z - Math.sin(ry) * 0.56)), tent: campSpot(-6.0, 2.5, -4.2), banner: campSpot(6.9, height(6.9, -5.6) + 4.35, -5.45) };
}

/** A far mountain, already pale with distance: soft ridges, snow that lies deeper the higher it goes. */
const peak = (m, x, z, r, h, seed, hex) => {
    const sides = 84; const rings = 34; const rock = rgb(hex); const snowy = [232, 239, 252];
    const P = (k, a) => { const ridge = 1 - Math.abs(fbm(Math.sin(a) * 1.9 + seed, Math.cos(a) * 1.9 + k * 0.9, 3)) * 1.35; const q = r * (1 - k) ** 1.12 * (0.6 + 0.5 * ridge); return [Math.sin(a) * q, h * (k + 0.045 * fbm(Math.sin(a) * 3 + seed, Math.cos(a) * 3 + k * 5, 2) * (1 - k)), Math.cos(a) * q]; };
    const point = (i, s) => {
        const k = Math.min(0.999, i / rings); const a = (s / sides) * Math.PI * 2; const p = P(k, a); const u = P(k, a + 0.05).map((v, n) => v - p[n]); const w = P(Math.min(0.9995, k + 0.02), a).map((v, n) => v - p[n]);
        const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; const up = n.map((v) => v / l);
        const snow = smooth(0.2, 0.44, k + 0.3 * fbm(Math.sin(a) * 4 + seed, Math.cos(a) * 4 + k * 3, 3) + (up[1] - 0.45) * 0.3); const c = rock.map((v, n_) => Math.round(v * (0.95 + 0.14 * fbm(a * 3, k * 7, 2)) * (1 - snow) + snowy[n_] * snow));
        return [p, up, c];
    };
    const grid = Array.from({ length: rings + 1 }, (_, i) => Array.from({ length: sides + 1 }, (__, s) => point(i, s % sides)));
    for (let i = 0; i < rings; i += 1) for (let s = 0; s < sides; s += 1) [[i, s], [i, s + 1], [i + 1, s + 1], [i, s], [i + 1, s + 1], [i + 1, s]].forEach(([a, b]) => { const [p, n, c] = grid[a][b]; m.vertex([p[0] + x, p[1] - 1, p[2] + z], n, c, MAT.PLAIN); });
};

/** The class's own corner: tent, banner, logs, a string of lights, and what a camp needs. */
function camp(m, cloth, height, look, realm) {
    const on = (x, z, draw, more = {}) => m.at({ x, z, y: height(x, z) - 0.04, ...more }, draw); const pale = '#fff0cf'; const wood = '#a8713f';
    on(-6.6, -5.2, () => {
        const top = 3; const half = 1.95; const deep = 2.2; const stripes = 8;
        [-1, 1].forEach((side) => { for (let i = 0; i < stripes; i += 1) { const z0 = deep - (i * deep * 2) / stripes; const z1 = deep - ((i + 1) * deep * 2) / stripes; const sag = (z) => top - 0.16 * Math.cos((z / deep) * Math.PI * 0.5); const rows = 5; const at = (z, k) => { const w = half * 1.1 * (1 - k); return [side * (w - Math.sin(k * Math.PI) * 0.16), sag(z) * k, z]; };
            for (let r = 0; r < rows; r += 1) { const q = [at(z0, r / rows), at(z1, r / rows), at(z1, (r + 1) / rows), at(z0, (r + 1) / rows)]; const n = [side * 0.84, 0.54 - (r / rows - 0.5) * 0.3, 0]; m.smoothFace(q, q.map(() => n), i % 2 ? pale : cloth, MAT.CLOTH); m.smoothFace([...q].reverse(), q.map(() => [-side * 0.6, -0.4, 0.4]), shade(i % 2 ? pale : cloth, 0.6), MAT.CLOTH); } } });
        m.face([[half, 0, -deep], [-half, 0, -deep], [0, top, -deep]], shade(cloth, 0.55), MAT.CLOTH); m.face([[-half, 0, -deep + 0.02], [half, 0, -deep + 0.02], [0, top, -deep + 0.02]], shade(cloth, 0.62), MAT.CLOTH);
        // The flaps are tied back; inside a lantern hangs over a quilt.
        [[-1, cloth], [1, shade(cloth, 0.92)]].forEach(([s, hex]) => { const q = [[s * half * 1.1, 0, deep], [s * half * 0.62, 0.02, deep + 0.5], [s * half * 0.5, 1.15, deep + 0.22], [0, top - 0.02, deep]]; m.face(s > 0 ? [q[0], q[3], q[2], q[1]] : q, hex, MAT.CLOTH); m.face(s > 0 ? q : [q[0], q[3], q[2], q[1]], shade(hex, 0.7), MAT.CLOTH); m.at({ x: s * half * 0.55, y: 1.12, z: deep + 0.27 }, () => m.ball(4, 7, () => 0.1, '#f0c04a', MAT.METAL)); });
        m.at({ y: 1.75, z: 0.8 }, () => { m.box(0.3, 0.42, 0.3, '#ffce73', MAT.LAMP, { bottom: true }); m.anchor('lamp', 0, 0, 0.3); });
        m.at({ z: 0.3, x: 0.4 }, () => { m.box(1.7, 0.34, 3, shade(cloth, 1.15), MAT.CLOTH); m.at({ y: 0.34, z: 1.1 }, () => m.box(1.1, 0.24, 0.6, '#fff7e6', MAT.CLOTH)); });
        m.beam([0, 0, deep + 0.06], [0, top + 0.5, deep + 0.06], 0.13, wood); m.at({ y: top + 0.56, z: deep + 0.06 }, () => m.ball(8, 12, () => 0.18, '#f0c04a', MAT.METAL));
        [[-3, 3], [3, 3], [-3, -2.6], [3, -2.6]].forEach(([x, z]) => { m.beam([Math.sign(x) * half * 0.6, 1.4, z * 0.72], [x, 0, z], 0.045, '#d8c69a'); m.beam([x, -0.1, z], [x * 1.03, 0.3, z * 1.02], 0.1, wood); });
    }, { ry: 0.62, s: 1.42 });
    // The banner of the class; its sign is hung on it by the page.
    on(6.9, -5.6, () => { m.beam([0, 0, 0], [0, 6.2, 0], 0.17, wood); m.beam([-1.15, 5.85, 0.06], [1.15, 5.85, 0.06], 0.13, wood); [-1.15, 1.15].forEach((x) => m.at({ x, y: 5.85, z: 0.06 }, () => m.ball(6, 9, () => 0.15, '#f0c04a', MAT.METAL)));
        const rows = 9; const at = (x, k) => [x, 5.78 - k * 3.1, 0.12 + Math.sin(k * 4 + x) * 0.07]; for (let r = 0; r < rows; r += 1) [[-0.98, -0.8, pale], [-0.8, 0, cloth], [0, 0.8, cloth], [0.8, 0.98, pale]].forEach(([a, b, hex]) => { const tail = (x) => 1 - 0.22 * (1 - Math.abs(x) / 0.98); const y0 = r / rows; const y1 = (r + 1) / rows; m.face([at(a, y1 * tail(a)), at(b, y1 * tail(b)), at(b, y0 * tail(b)), at(a, y0 * tail(a))], hex, MAT.CLOTH); });
        m.at({ y: 6.35 }, () => m.ball(8, 12, () => 0.24, '#f0c04a', MAT.METAL)); });
    // The fire's ring of stones and its wood. The flames are drawn live.
    for (let i = 0; i < 11; i += 1) { const a = (i / 11) * Math.PI * 2; m.at({ x: Math.sin(a) * 1.18, y: 0.08, z: Math.cos(a) * 1.08, ry: i * 1.7, s: 0.3 + (i % 3) * 0.035 }, () => m.ball(6, 9, (d) => 0.9 + 0.2 * fbm(d[0] * 2 + i, d[2] * 2, 2), ['#a59b8f', '#b9ae9f', '#8f867c'][i % 3], MAT.STONE)); }
    m.at({ y: 0.03 }, () => m.lathe([[1.05, 0], [0, 0.05]], 20, '#3b2c26', MAT.PLAIN));
    for (let i = 0; i < 6; i += 1) { const a = i * 1.047 + 0.3; m.beam([Math.sin(a) * 0.9, 0.08, Math.cos(a) * 0.85], [Math.sin(a) * -0.08, 0.86, Math.cos(a) * -0.08], 0.2, i % 2 ? '#5d3a20' : '#74492a'); }
    // Logs to sit on, in a wide half circle.
    [[-4.9, -1.2, 1.22], [-3, -3.3, 0.62], [0.2, -4.2, 0], [3.4, -3.2, -0.66], [5.1, -1, -1.24]].forEach(([x, z, ry], i) => on(x, z, () => { m.at({ y: 0.32, rz: Math.PI / 2 }, () => m.lathe([[0, -1.25], [0.34, -1.25], [0.37, -0.4], [0.34, 1.25], [0, 1.25]], 14, i % 2 ? '#8a5a32' : '#7d512d', MAT.WOOD)); [-1.27, 1.27].forEach((e) => m.at({ x: e, y: 0.32, ry: Math.sign(e) * Math.PI / 2 }, () => m.at({ rx: Math.PI / 2 }, () => m.lathe([[0.31, 0], [0, 0.02]], 12, '#e0b87e', MAT.WOOD)))); }, { ry }));
    // Lights on a string over it all.
    const poles = POLES.map(([x, z]) => [x, height(x, z), z]); prop.bunting(m, poles, LIGHTS, { h: 5.1, lights: true });
    on(8.4, -1.6, () => { model.barrel(m); m.at({ x: 1.1, z: 0.3 }, () => m.box(1, 0.8, 0.9, '#a9743f', MAT.WOOD)); m.at({ x: 1.1, y: 0.8, z: 0.3 }, () => { m.box(0.6, 0.28, 0.5, shade(cloth, 1.1), MAT.CLOTH); }); m.at({ x: 0.1, y: 1.06 }, () => m.lathe([[0.16, 0], [0.19, 0.3], [0.14, 0.3]], 12, '#f7ecd4', MAT.PLAIN)); }, { s: 1.25, ry: -0.4 });
    on(-9.3, -0.4, () => { m.at({ y: 0.1, rx: 0.3 }, () => m.lathe([[0, 0], [0.52, 0.05], [0.6, 0.45], [0.44, 0.92], [0, 1.02]], 14, shade(cloth, 0.95), MAT.CLOTH)); m.at({ x: 1, z: 0.4, y: 0.05 }, () => m.at({ rz: Math.PI / 2 }, () => m.lathe([[0, -0.6], [0.3, -0.6], [0.3, 0.6], [0, 0.6]], 12, '#6b8fc9', MAT.CLOTH))); }, { s: 1.1, ry: 0.5 });
    LAMP_POSTS.forEach(([x, z, ry]) => on(x, z, () => model.lampPost(m), { s: 1.25, ry }));
    const month = { december: () => { on(10.6, -8.6, () => prop.festiveFir(m, 6.6)); on(9, -6.9, () => prop.presents(m), { s: 0.9 }); }, january: () => on(-11.4, -7.4, () => prop.snowman(m, '#3f7fc8'), { s: 1.1, ry: 0.4 }), february: () => on(-11.4, -7.4, () => prop.snowman(m), { s: 1, ry: 0.4 }), october: () => { [[-8.4, 2.6, 0.8], [-9.6, 1.7, 0.5], [9.2, 2.8, 0.7]].forEach(([x, z, r]) => on(x, z, () => prop.pumpkin(m, r, { lit: true }))); }, november: () => { on(9.8, 2.6, () => prop.leafPile(m, 6)); on(-9.6, 2.6, () => prop.mushrooms(m), { s: 0.9 }); }, april: () => { [[-9, 2.6, '#ff8fb4', '#ffe27a'], [-8, 3.1, '#8fd0ff', '#ffffff'], [9.2, 2.7, '#b9a0ff', '#ffd2e4']].forEach(([x, z, a, b]) => on(x, z, () => prop.egg(m, a, b, 0.5))); }, summer: () => on(9.6, 2.4, () => prop.sunflower(m, 2.6)) }[look.key];
    if (month && realm !== 'sky') month(); else if (realm !== 'sky') on(-9.4, 2.5, () => prop.mushrooms(m), { s: 0.8 });
}

const SCENES = {
    bronze(m, { on, look, plant }) {
        on(-17.5, -19, () => model.cottage(m), { ry: 0.5, s: 1.15 }); on(15.5, -24, () => model.cottage(m, { roof: '#7a5a96', shutters: '#3f7fb0' }), { ry: -0.5, s: 1.2 }); on(1.5, -34, () => model.cottage(m, { roof: '#c8693a' }), { ry: 0.15, s: 1.1 });
        on(-29, -34, () => model.windmill(m, { name: 'mill' }), { ry: 0.3, s: 1.25 }); on(12.5, -10.5, () => model.hayBale(m), { ry: 0.4, s: 1.1 }); on(14, -9.6, () => model.hayBale(m), { ry: 1, s: 0.9 });
        model.fence(m, [[-26, -13], [-22, -12.4], [-18, -12.3], [-14.6, -13]].map(([x, z]) => [x, on.y(x, z), z]));
        plant({ leafy: 0.8, far: 26 });
        void look;
    },
    silver(m, { on, plant }) {
        [[-30, -62, 26, 40, 3], [4, -74, 30, 50, 8], [38, -64, 27, 42, 5], [-58, -56, 24, 32, 9], [64, -54, 22, 30, 2]].forEach(([x, z, r, h, s]) => peak(m, x, z, r, h, s, '#8a93a8'));
        on(13, -40, () => model.fortress(m), { s: 1.18, ry: -0.35, y: 6.6 }); plant({ leafy: 0.06, far: 34 });
    },
    gold(m, { on, plant }) {
        on(9, -58, () => model.citadel(m), { s: 1.2, ry: -0.22, y: 3 }); on(-14.5, -15, () => model.stall(m, { cloth: '#d8433b' }), { ry: 0.6, s: 1.2 }); on(15.5, -14, () => model.stall(m, { cloth: '#2f74bd', seed: 5 }), { ry: -0.6, s: 1.2 }); on(-24, -30, () => model.cottage(m, { roof: '#e2682a' }), { ry: 0.6, s: 1.2 });
        on(-4, -24, () => model.fountain(m), { s: 0.95 }); plant({ leafy: 0.86, far: 18 });
    },
    crystal(m, { on, look, plant, rand }) {
        [[-34, -58, 22, 26, 4], [30, -66, 26, 30, 6]].forEach(([x, z, r, h, s]) => peak(m, x, z, r, h, s, '#8b84ae'));
        m.at({ x: 11, y: 15.5, z: -44, ry: -0.15, s: 0.92 }, () => model.portalIsle(m, { grass: look.isle, ring: { x: 0, y: 5.6, z: 0.6, r: 3.1 } }));
        for (let i = 0; i < 11; i += 1) { const k = i / 10; m.at({ x: 2 + 9 * k + Math.sin(k * 3.4) * -4, y: 2.6 + 11.6 * k ** 1.15, z: -22 - 20 * k, ry: 0.3 }, () => model.stairStep(m, { w: 2.6, i })); }
        [[-13, -9], [13.6, -8.6], [-17, -20], [19, -21], [-6, -22], [-24, -14]].forEach(([x, z]) => { for (let i = 0; i < 7; i += 1) { const a = rand() * 6.28; const q = rand() * 2.2; on(x + Math.sin(a) * q, z + Math.cos(a) * q, () => model.crystal(m, 0.3 + rand() * 0.5, 1.6 + rand() * 4.4, GEMS[Math.floor(rand() * 6)], { rz: (rand() - 0.5) * 0.7, rx: (rand() - 0.5) * 0.5 })); } });
        plant({ leafy: 0.2, far: 14 });
    },
    sky(m, { on, rand }) {
        [[-11.4, -7], [11.6, -7.6], [-13.4, 1], [13.6, 0.4], [1, -12.4]].forEach(([x, z]) => { for (let i = 0; i < 8; i += 1) { const a = rand() * 6.28; const q = rand() * 1.7; on(x + Math.sin(a) * q, z + Math.cos(a) * q, () => model.crystal(m, 0.24 + rand() * 0.42, 1.3 + rand() * 3.6, GEMS[Math.floor(rand() * 6)], { rz: (rand() - 0.5) * 0.7, rx: (rand() - 0.5) * 0.5 })); } });
    }
};

/** Everything of the clearing, in the shape of buildLandPlan(). `front`: only the leaves nearest to the eye. `place`: a milestone (placePlan.mjs) instead of a camp. */
export function buildCampPlan({ season = 'october', place = '', realm = PLACE_REALM[place] || 'bronze', cloth = 0, front = false } = {}) {
    const look = { ...lookOf(season) }; if (look.snow > 0.8) look.snow = 1; if (realm === 'silver' && look.snow < 0.5) look.snow = 0.42;
    if (realm === 'sky') Object.assign(look, { snow: 0, grass: ['#9bd8b4', '#7fc7a4', '#c3ecc8'], leafy: ['#f0a9d0', '#d9a4f2', '#f7c4dc'], bush: ['#e6a2d8', '#b8a0ee'], flowers: ['#fff3b8', '#ffd0ea', '#ffffff'] });
    const m = new Mesh(front ? 256 : 90000); const rand = seeded(31 + CAMP_REALMS.indexOf(realm) * 7); const beds = new Map(); const height = campGround(realm);
    const pick = (list) => list[Math.floor(rand() * list.length) % list.length];
    const put = (name, x, y, z, s, hex) => { if (!beds.has(name)) beds.set(name, []); beds.get(name).push(x, y, z, s, rand() * 6.283, ...rgb(hex).map((v) => v / 255)); };
    const done = () => ({ look, meshes: m.count ? [m] : [], plants: [...beds].map(([name, list]) => ({ name, mesh: modelMesh(name), instances: new Float32Array(list) })), lamps: [...(front || place ? [] : [[0, 1.5, 0.6]]), ...m.anchors.filter((a) => a.name === 'lamp').map((a) => a.at)] });
    if (front) {
        // Grass and leaves right before the eye, tall at both sides and low in the middle.
        for (let i = 0; i < 620; i += 1) { const x = (rand() - 0.5) * 21; const k = smooth(3.4, 8.2, Math.abs(x)); const z = 9.4 + rand() * 2.4; if (rand() > 0.2 + k) continue; const y = height(x, z) - 0.5 + k * 0.55; put('tuft', x, y, z, 0.7 + k * 0.7 + rand() * 0.4, shade(pick(look.grass), 0.72 + rand() * 0.24)); }
        for (let i = 0; i < 16; i += 1) { const side = i % 2 ? 1 : -1; const x = side * (6.6 + rand() * 2.6); put('bush', x, height(x, 10) - 0.62 + rand() * 0.3, 9.6 + rand() * 1.4, 0.9 + rand() * 0.5, shade(pick(look.bush), 0.8)); }
        if (look.snow < 0.5) for (let i = 0; i < 26; i += 1) { const side = i % 2 ? 1 : -1; const x = side * (4.2 + rand() * 4.6); put('flower', x, height(x, 10) + 0.1, 9.8 + rand(), 0.55 + rand() * 0.3, pick(look.flowers)); }
        return done();
    }
    ground(m, realm, look); if (!place) camp(m, CAMP_CLOTHS[cloth % CAMP_CLOTHS.length], height, look, realm);
    const on = (x, z, draw, more = {}) => m.at({ x, z, y: height(x, z) - 0.1, ...more }, draw); on.y = height;
    const plant = ({ leafy, far }) => {
        const tree = (x, z, s) => { const y = height(x, z) - 0.15; if (rand() > leafy) put(rand() < 0.5 ? 'fir0' : 'fir1', x, y, z, s, shade(pick(look.fir), 0.86 + rand() * 0.28)); else if (rand() < (look.bare || 0)) put('bare', x, y, z, s, look.snow > 0.5 ? '#d0c8cf' : '#e0b896'); else put(`leafy${Math.floor(rand() * 3)}`, x, y, z, s, shade(pick(look.leafy), 0.9 + rand() * 0.2)); };
        // Tall ones frame the clearing; the woods close in behind and leave the view open in the middle.
        [[-16.5, -3, 1.5], [-15, -8.6, 1.3], [-19.6, -8, 1.7], [16.6, -3.6, 1.45], [18.2, -9.4, 1.7], [-22, -1, 1.6], [22, -2, 1.7], [14.6, -12.6, 1.1], [-13.4, -13.4, 1.05]].forEach(([x, z, s]) => tree(x, z, s));
        for (let i = 0; i < 150; i += 1) { const z = -13 - rand() * 40; const x = (rand() - 0.5) * (56 - z * 1.1); const open = 7 + -z * 0.34; if (Math.abs(x - 4) < open && rand() < 0.93) continue; if (Math.abs(x + 17.5) < 6 && z > -26) continue; if (Math.abs(x - 15.5) < 6 && z > -31 && z < -18) continue; tree(x, z, 0.8 + rand() * 0.6); }
        for (let i = 0; i < far; i += 1) { const x = -34 + (i / far) * 70; tree(x, -48 - rand() * 10, 0.9 + rand() * 0.4); }
    };
    if (place) dressPlace(place, m, { on, look, plant, rand, peak, season }); else SCENES[realm](m, { on, look, plant, rand });
    const clear = (x, z) => Math.hypot(x, z * 1.15) > 5.6 && Math.hypot(x + 6.6, z + 5.2) > 3.6;
    for (let i = 0; i < 2600; i += 1) { const x = (rand() - 0.5) * 50; const z = 10 - rand() * 30; if (!clear(x, z) && rand() < 0.93) continue; if (Math.hypot(x, z) < 3 || (z > 1.5 && z < 7 && Math.abs(x) < 8 && rand() < 0.7)) continue; const y = height(x, z); if (y < -1.4) continue; put('tuft', x, y - 0.03, z, 0.42 + rand() * 0.5, shade(pick(look.grass), 0.86 + rand() * 0.26)); }
    for (let i = 0; i < 60; i += 1) { const a = rand() * 6.28; const q = 8.4 + rand() * 9; const x = Math.sin(a) * q; const z = Math.cos(a) * q * 0.7 - 2; if (!clear(x, z) || (z > -3 && Math.abs(x) < 9.6) || z > 6 || height(x, z) < -1) continue; put('bush', x, height(x, z) - 0.05, z, 0.7 + rand() * 0.7, pick(look.bush)); }
    for (let i = 0; i < Math.min(190, look.flowerCount || 120); i += 1) { const x = (rand() - 0.5) * 34; const z = 8 - rand() * 22; if (!clear(x, z) || height(x, z) < -1) continue; put('flower', x, height(x, z), z, 0.42 + rand() * 0.3, pick(look.flowers)); }
    [[-7.6, 3.6, 0.5], [8.2, 3.9, 0.42], [-12.6, -2, 0.8], [12.7, -1.4, 0.7]].forEach(([x, z, s]) => put('boulder', x, height(x, z) + s * 0.1, z, s, pick(['#a39a92', '#8f8781', '#b3a99d'])));
    if (realm === 'sky') for (let i = 0; i < 12; i += 1) { const a = rand() * 6.28; const x = Math.sin(a) * 12.4; const z = Math.cos(a) * 9 - 4; if (z < 3 && !(place && Math.abs(x) < 9.5)) put(`leafy${i % 3}`, x, height(x, z) - 0.2, z, 0.75 + rand() * 0.35, pick(look.leafy)); }
    return done();
}
