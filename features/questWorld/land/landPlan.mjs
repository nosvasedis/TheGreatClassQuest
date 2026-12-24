/**
 * Where everything stands: the whole Quest World for a season, as meshes and
 * planting lists the renderer can draw (landRenderer.js). Places are given on
 * the map (1600 × 900) and dropped onto the ground of landform.mjs. Pure.
 */

import { PORTAL, ROUTE_POINTS, lanternPositions } from '../worldGeometry.mjs';
import { MAT, Mesh, seeded, shade } from './meshKit.mjs';
import {
    FALLS, ISLE_Z, SUMMIT, UPPER_RIVER_Y, buildHeightfield, fallsHeight, fbm, groundAt, project, roadLine, smooth, stairLine,
    unproject, unprojectAtZ, upperRiverLine
} from './landform.mjs';
import * as model from './landModels.mjs';
import { lookOf } from '../monthLook.mjs';
import { buildMonthProps } from './monthProps.mjs';

const hexRgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const pick = (list, rand) => list[Math.floor(rand() * list.length) % list.length];

/** The wheat fields, corner by corner on the map. */
const FIELDS = [
    [[652, 604], [742, 584], [764, 622], [662, 648]], [[760, 580], [842, 562], [884, 598], [784, 618]],
    [[676, 668], [776, 640], [812, 680], [716, 716]], [[796, 634], [886, 613], [912, 650], [832, 675]]
];
/** Trodden ground: the village green and the citadel's court, as [map x, map y, radius x, radius z]. */
const SQUARES = [
    { y: 1.8, blobs: [[318, 662, 10, 6.4], [404, 672, 8, 5], [232, 668, 6.5, 4.5], [250, 800, 5, 4], [330, 812, 5.5, 3.4]] },
    { y: 7, blobs: [[1198, 556, 10.5, 6.6], [1120, 574, 8, 4.4]] }
];

const insideQuad = (quad, x, z) => {
    let inside = true;
    for (let i = 0; i < 4; i += 1) {
        const a = quad[i]; const b = quad[(i + 1) % 4];
        if ((b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x) < 0) inside = false;
    }
    return inside;
};

/** Distance fields the ground shader reads: road, shore, squares, fields (one byte each). */
export const FIELD_SCALE = Object.freeze({ road: 8, water: 16, square: 8, upper: 16 });
export function groundMaps(field, squares, fields) {
    const { nx, nz, x0, z0, step } = field;
    const data = new Uint8Array(nx * nz * 4);
    const wheat = new Uint8Array(nx * nz);
    const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    for (let iz = 0; iz < nz; iz += 1) {
        for (let ix = 0; ix < nx; ix += 1) {
            const i = iz * nx + ix;
            const x = x0 + ix * step; const z = z0 + iz * step;
            let square = 9;
            squares.forEach((s) => {
                if (Math.abs(x - s.x) > s.rx + 8 || Math.abs(z - s.z) > s.rz + 8) return;
                const d = (Math.hypot((x - s.x) / s.rx, (z - s.z) / s.rz) - 1) * Math.min(s.rx, s.rz);
                square = Math.min(square, d + fbm(x * 0.3, z * 0.3, 2) * 1.6);
            });
            data[i * 4] = byte(field.roadDist[i] / FIELD_SCALE.road);
            data[i * 4 + 1] = byte((field.water[i] + 6) / FIELD_SCALE.water);
            data[i * 4 + 2] = byte((square + 2) / FIELD_SCALE.square);
            data[i * 4 + 3] = byte((field.upper[i] + 6) / FIELD_SCALE.upper);
            if (fields.some((q) => insideQuad(q, x, z))) wheat[i] = 1;
        }
    }
    return { data, wheat };
}

/** The ground itself, as a grid mesh with normals (shared vertices, indexed). */
export function groundMesh(field) {
    const { nx, nz, x0, z0, step, h } = field;
    const buffer = new ArrayBuffer(nx * nz * 28);
    const f = new Float32Array(buffer);
    const i8 = new Int8Array(buffer);
    const u8 = new Uint8Array(buffer);
    for (let iz = 0; iz < nz; iz += 1) {
        for (let ix = 0; ix < nx; ix += 1) {
            const i = iz * nx + ix;
            const j = i * 7;
            f[j] = x0 + ix * step; f[j + 1] = h[i]; f[j + 2] = z0 + iz * step;
            const dx = (h[i + (ix < nx - 1 ? 1 : 0)] - h[i - (ix > 0 ? 1 : 0)]) / (2 * step);
            const dz = (h[i + (iz < nz - 1 ? nx : 0)] - h[i - (iz > 0 ? nx : 0)]) / (2 * step);
            const l = Math.hypot(dx, 1, dz);
            i8[i * 28 + 12] = (-dx / l) * 127; i8[i * 28 + 13] = 127 / l; i8[i * 28 + 14] = (-dz / l) * 127;
            u8[i * 28 + 16] = 255; u8[i * 28 + 17] = 255; u8[i * 28 + 18] = 255; u8[i * 28 + 19] = MAT.GROUND;
        }
    }
    const index = new Uint32Array((nx - 1) * (nz - 1) * 6);
    let k = 0;
    for (let iz = 0; iz < nz - 1; iz += 1) {
        for (let ix = 0; ix < nx - 1; ix += 1) {
            const a = iz * nx + ix;
            index[k] = a; index[k + 1] = a + nx; index[k + 2] = a + 1;
            index[k + 3] = a + 1; index[k + 4] = a + nx; index[k + 5] = a + nx + 1;
            k += 6;
        }
    }
    return { vertices: new Uint8Array(buffer), index };
}

export const ribbon = (m, line, mat, hex, lift = 0, widen = 1) => {
    let run = 0;
    for (let i = 1; i < line.length; i += 1) {
        const a = line[i - 1]; const b = line[i];
        const dx = b.x - a.x; const dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1;
        const nx = -dz / l; const nz = dx / l;
        const p = (q, s) => [q.x + nx * q.w * widen * s, q.y + lift, q.z + nz * q.w * widen * s];
        m.face([p(a, 1), p(b, 1), p(b, -1), p(a, -1)], hex, mat, [[0, run], [0, run + l], [1, run + l], [1, run]]);
        run += l;
    }
};

const TOWN = [
    // map x, map y, turn, options
    [150, 668, 0.42, { name: 'a', roof: '#8a5a44', shutters: '#4f7c6a', chimney: 1 }],
    [232, 606, 0.16, { name: 'b', roof: '#a4502f', shutters: '#3f6d8f', chimney: -1, w: 5.6 }],
    [408, 606, -0.34, { name: 'c', roof: '#b05a35', shutters: '#7a4b7f', chimney: 1, w: 7, wing: true }],
    [492, 650, -0.42, { name: 'd', roof: '#94503a', shutters: '#4f7c6a', chimney: 1 }],
    [566, 684, -0.3, { name: 'e', roof: '#a4603a', shutters: '#b0563f', chimney: 0, w: 5.6, tall: 1.6 }],
    [262, 858, 0.3, { name: 'f', roof: '#a4502f', shutters: '#3f6d8f', chimney: -1 }],
    [398, 852, -0.24, { name: 'g', roof: '#8a5a44', shutters: '#7a4b7f', chimney: 1 }],
    [54, 648, 0.5, { name: 'h', roof: '#a4603a', shutters: '#b0563f', chimney: -1, w: 5.4 }]
];
const CITADEL_TOWN = [
    [1366, 663, -0.12, { name: 'i', roof: '#b0503a', chimney: 1, w: 5.2, d: 4.4, tall: 2.2 }],
    [1552, 618, -0.5, { name: 'j', roof: '#94503a', chimney: 0, w: 5, d: 4.2, tall: 2.2 }]
];

/** Points of the road between two shares of its samples, thinned to a steady stride. */
const roadRun = (x0, x1, y0, y1) => roadLine().filter((p) => p.sx >= x0 && p.sx <= x1 && p.sy >= y0 && p.sy <= y1);

let shared = null;
/** Ground, water and buildings: the same in every season (snow is laid on by the shader). */
function buildShared() {
    if (shared) return shared;
    const field = buildHeightfield(0.5);
    const drop = (sx, sy) => groundAt(field, sx, sy) || unproject(sx, sy, 2);
    const squares = SQUARES.flatMap(({ y, blobs }) => blobs.map(([sx, sy, rx, rz]) => ({ ...unproject(sx, sy, y), rx, rz })));
    const fields = FIELDS.map((quad) => quad.map(([sx, sy]) => drop(sx, sy)));
    const maps = groundMaps(field, squares, fields);

    const m = new Mesh(220000);
    const solid = []; // footprints nothing may grow in: { x, z, r }
    const stand = (sx, sy, r, draw, extra = {}) => {
        const at = drop(sx, sy);
        solid.push({ x: at.x, z: at.z, r });
        m.at({ x: at.x, y: at.y - 0.12, z: at.z, ...extra }, draw);
        return at;
    };
    [...TOWN, ...CITADEL_TOWN].forEach(([sx, sy, ry, options]) => stand(sx, sy, 4.9, () => model.cottage(m, options), { ry, s: 0.92 }));
    stand(306, 598, 4.4, () => model.windmill(m, { name: '0' }), { ry: 0.1 });
    stand(118, 836, 4.4, () => model.windmill(m, { name: '1' }), { ry: 0.62 });

    const gate = unproject(655, 188, 28.6);
    m.at({ x: gate.x - 2.15, y: SUMMIT.y - 0.3, z: gate.z - 3.5, s: 0.74, ry: 0.02 }, () => model.fortress(m));
    solid.push({ x: SUMMIT.x, z: SUMMIT.z, r: 10 });
    const court = unproject(1150, 503, 7);
    m.at({ x: court.x, y: 6.9, z: court.z, s: 0.86, ry: 0.2 }, () => model.citadel(m));
    solid.push({ x: court.x, z: court.z, r: 11.5 });

    const bridge = roadRun(868, 990, 480, 540);
    model.stoneBridge(m, bridge);
    const planks = roadRun(212, 312, 690, 760).filter((p, i) => i % 2 === 0);
    model.plankBridge(m, planks);
    bridge.concat(planks).forEach((p) => solid.push({ x: p.x, z: p.z, r: 2.6 }));

    stand(1104, 556, 2.4, () => model.stall(m, { cloth: '#e0a52e', goods: ['#d8433b', '#e88a2e', '#7db24a'], seed: 5 }), { ry: 0.35 });
    stand(1186, 566, 2.4, () => model.stall(m, { cloth: '#d8433b', goods: ['#7db24a', '#f2d36b', '#b56fd0'], seed: 9 }), { ry: 0.1 });
    stand(1336, 508, 2.4, () => model.stall(m, { cloth: '#3f7fc8', goods: ['#f6c0d0', '#ffffff', '#f2b134'], seed: 12 }), { ry: -0.4 });
    const well = stand(1268, 545, 3.4, () => model.fountain(m), { s: 0.86 });
    stand(356, 640, 1.8, () => model.stall(m, { cloth: '#5a9a5f', goods: ['#e88a2e', '#d8433b', '#f2d36b'], seed: 21 }), { ry: 0.2, s: 0.8 });
    [[196, 662], [205, 668], [452, 664], [520, 706], [1148, 566], [1232, 540]].forEach(([sx, sy], i) => stand(sx, sy, 0.8, () => model.barrel(m), { ry: i }));
    [[640, 678], [636, 690], [905, 668]].forEach(([sx, sy], i) => stand(sx, sy, 1, () => model.hayBale(m), { ry: 0.5 + i }));
    stand(286, 640, 1.8, () => model.cart(m), { ry: 0.5 });
    stand(1300, 580, 1.8, () => model.cart(m), { ry: -0.4 });
    m.at({ ...unproject(700, 822, 0), ry: -0.55 }, () => model.jetty(m));
    m.at({ ...unproject(792, 846, 0.02), ry: 0.5 }, () => model.rowboat(m));
    m.at({ ...unproject(1106, 852, 0.02), ry: -0.7 }, () => model.rowboat(m, '#3f7a8c'));

    const fenceAt = (points) => model.fence(m, points.map(([sx, sy]) => { const p = drop(sx, sy); return [p.x, p.y, p.z]; }));
    fenceAt([[52, 690], [84, 694], [116, 698], [148, 702], [180, 703]]);
    // The market ends here: the road goes round through the wood, never straight across.
    fenceAt([[1322, 540], [1330, 556], [1336, 574], [1338, 592]]);
    // Crystals from the isle above have taken root beside the last bends.
    [[1514, 692, 1.1], [1516, 652, 0.8], [1436, 634, 0.85], [1404, 616, 0.7], [1296, 700, 0.7], [1356, 556, 0.9], [1420, 548, 1]].forEach(([sx, sy, s], i) => stand(sx, sy, 1.6, () => {
        model.crystal(m, 0.5, 3.2, '#b48cf0', { rz: 0.12 });
        m.at({ x: 0.8, z: 0.3 }, () => model.crystal(m, 0.36, 2.1, '#d7b8ff', { rz: -0.35 }));
        m.at({ x: -0.7, z: 0.4 }, () => model.crystal(m, 0.3, 1.6, '#8fd3ff', { rz: 0.45 }));
    }, { ry: i * 1.3, s }));
    fenceAt([[596, 652], [600, 672], [604, 690]]);
    fenceAt([[444, 742], [470, 750], [500, 756], [532, 756], [562, 750]]);

    // Lanterns beside the road, where the map kindles their flames.
    lanternPositions().slice(0, 10).forEach((lantern, i) => {
        const at = drop(lantern.x, lantern.y);
        m.at({ x: at.x, y: at.y, z: at.z, s: 0.82, ry: i % 2 ? Math.PI : 0 }, () => model.lampPost(m));
    });

    // Rocks round the falls and along the shores.
    const rocks = [[884, 500, 1.5], [1000, 486, 1.9], [893, 420, 2.4], [884, 382, 2.2], [1000, 372, 2.4], [1006, 420, 2.6], [902, 466, 1.8], [990, 462, 2],
        [612, 852, 1], [628, 846, 0.7], [945, 742, 1.1], [960, 736, 0.8], [1048, 742, 1.2], [1180, 822, 1.2], [1186, 846, 0.8], [880, 566, 0.9], [902, 606, 0.8], [1004, 640, 1.1], [540, 846, 0.8]];

    // Water: one level sheet for the lake and streams, ribbons for the high river and the falls.
    const water = new Mesh(4096);
    water.face([[-118, 0, 74], [118, 0, 74], [118, 0, 4], [-118, 0, 4]], '#3aa6d8', MAT.WATER, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    const river = upperRiverLine();
    ribbon(water, [...river].reverse().map((p) => ({ ...p, y: UPPER_RIVER_Y })), MAT.WATER, '#6fc3e6', 0, 1.12);
    const fall = [];
    for (let i = 0; i <= 18; i += 1) {
        const z = FALLS.z0 - 0.7 + ((FALLS.z1 - FALLS.z0 + 0.9) * i) / 18;
        fall.push({ x: FALLS.x + Math.sin(i * 0.5) * 0.06, y: fallsHeight(z) + (i ? 0.06 : -0.02), z, w: 2.35 + i * 0.035 });
    }
    ribbon(water, fall, MAT.FALLS, '#e9f8ff', 0, 1);

    // The sky: the stair of light, the Portal's isle.
    const sky = new Mesh(40000);
    const steps = stairLine(27);
    steps.forEach((p, i) => {
        const q = steps[Math.min(steps.length - 1, i + 1)]; const o = steps[Math.max(0, i - 1)];
        const turn = Math.atan2(q.sx - o.sx, Math.abs(q.sy - o.sy) + 14);
        if (i > 0) sky.at({ x: p.x, y: p.y, z: p.z, ry: turn * 0.55 }, () => model.stairStep(sky, { i }));
    });
    const foot = unprojectAtZ(PORTAL.x + 4, 168, ISLE_Z);
    const heart = unprojectAtZ(PORTAL.x, PORTAL.y, ISLE_Z - 0.4);
    const ringR = (PORTAL.r * 1.16 * project(heart.x, heart.y, heart.z).depth) / 1679.4;
    sky.at({ x: foot.x, y: foot.y, z: foot.z }, () => {
        model.portalIsle(sky, { grass: '#79b552', ring: { x: heart.x - foot.x, y: heart.y - foot.y, z: heart.z - foot.z, r: ringR } });
    });

    const lamps = [...m.anchors].filter((a) => a.name === 'lamp').map((a) => a.at);
    lamps.push([well.x, well.y + 2, well.z + 2]);
    shared = { field, maps, fields, squares, solid, rocks, static: m, water, sky, ground: groundMesh(field), lamps, anchors: m.anchors, drop };
    return shared;
}

/** Named spots on the map (chimneys, hubs, flag poles) for the pieces that move. */
export function landAnchors() {
    return buildShared().anchors.filter((a) => a.name !== 'lamp').map((a) => {
        const p = project(a.at[0], a.at[1], a.at[2]);
        return { name: a.name, x: Math.round(p.sx * 10) / 10, y: Math.round(p.sy * 10) / 10, scale: 1679.4 / p.depth };
    });
}

/**
 * Plants the season: every tree, bush, flower, ear of wheat and rock as
 * { model, x, y, z, scale, turn, tint }. Nothing may stand on the road or in
 * front of it, so the parties are never hidden.
 */
function plant(look, base, taken) {
    const { field, squares, fields, rocks, drop } = base;
    const solid = [...base.solid, ...taken];
    const rand = seeded(9001);
    const beds = new Map();
    const put = (name, x, y, z, scale, tint, turn = rand() * 6.283) => {
        if (!beds.has(name)) beds.set(name, []);
        beds.get(name).push(x, y, z, scale, turn, tint[0] / 255, tint[1] / 255, tint[2] / 255);
    };
    const road = roadLine().map((p) => ({ sx: p.sx, sy: p.sy, depth: project(p.x, p.y, p.z).depth }));
    /** Would something `tall` standing here cover the road (or the parties' pins on it)? */
    const coversRoad = (x, y, z, tall, wide) => {
        const foot = project(x, y, z);
        const head = project(x, y + tall, z);
        const half = (wide * 1679.4) / foot.depth;
        return road.some((r) => r.depth > foot.depth && Math.abs(r.sx - foot.sx) < half + 13 && r.sy < foot.sy + 6 && r.sy > head.sy - 10);
    };
    // What the class must always see: doors, the fountain, the falls, the bridge.
    const keepClear = [[300, 640, 190, 34], [1230, 548, 170, 30], [948, 420, 52, 74], [925, 520, 60, 34], [262, 730, 66, 34], [1160, 420, 160, 110], [620, 150, 110, 70]];
    const blocksView = (x, y, z, tall) => {
        const foot = project(x, y, z); const head = project(x, y + tall, z);
        return keepClear.some(([cx, cy, rx, ry]) => Math.abs(foot.sx - cx) < rx && foot.sy > cy - ry && head.sy < cy + ry);
    };
    const free = (x, z, gap) => {
        if (field.waterAt(x, z) < gap * 0.7 + 0.5 || field.roadAt(x, z) < gap + 1.5) return false;
        if (solid.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + gap * 0.6)) return false;
        if (squares.some((s) => Math.hypot((x - s.x) / (s.rx + gap * 0.5), (z - s.z) / (s.rz + gap * 0.5)) < 1)) return false;
        return !fields.some((q) => insideQuad(q, x, z));
    };
    const slopeAt = (x, z) => Math.hypot(field.heightAt(x + 0.6, z) - field.heightAt(x - 0.6, z), field.heightAt(x, z + 0.6) - field.heightAt(x, z - 0.6)) / 1.2;

    // Trees, on a jittered grid, thick where the woods are.
    const cell = 1.75;
    for (let gz = -52; gz < 72; gz += cell) {
        const reach = 62 + (72 - gz) * 0.42;
        for (let gx = -reach; gx < reach; gx += cell) {
            const x = gx + (rand() - 0.5) * cell * 1.1; const z = gz + (rand() - 0.5) * cell * 1.1;
            const roll = rand(); const sizeRoll = rand(); const kindRoll = rand();
            const y = field.heightAt(x, z);
            if (y < 0.5) continue;
            const clump = fbm(x * 0.055 + 40, z * 0.055, 3);
            const left = smooth(-18, -40, x); const front = smooth(46, 62, z);
            const onMountain = smooth(38, 22, Math.hypot(x + 15.5, z + 2.5));
            const right = smooth(22, 40, x) * (y < 5 ? 1 : 0);
            const plateau = x > 14 && y > 5.5 && z > 6 && z < 45;
            let density = 0.05 + clump * 0.5;
            density += left * smooth(40, 18, z) * 0.85 + onMountain * 0.5 + right * 0.8 + front * 0.75;
            density += smooth(4, -8, z) * 0.55;
            if (plateau) density = x > 52 ? 0.24 : 0.1 + smooth(14, 8, z) * 0.6;
            if (z > 24 && z < 48 && Math.abs(x) < 20) density *= 0.22;
            if (roll > density) continue;
            const slope = slopeAt(x, z);
            if (slope > 1.5 || y > 24.5 - (sizeRoll * 5)) continue;
            const highland = smooth(3.5, 8, y) * (plateau ? 0.25 : 1);
            const isFir = kindRoll < 0.08 + highland * 0.86 + left * smooth(44, 26, z) * 0.55;
            const scale = (isFir ? 0.72 : 0.78) + sizeRoll * 0.46;
            const tall = (isFir ? 6.5 : 5.3) * scale;
            if (!free(x, z, 1.5) || coversRoad(x, y, z, tall, 1.5 * scale) || blocksView(x, y, z, tall)) continue;
            if (isFir) put(kindRoll * 100 % 1 < 0.5 ? 'fir0' : 'fir1', x, y - 0.1, z, scale, hexRgb(shade(pick(look.fir, rand), 0.85 + rand() * 0.3)));
            else if (kindRoll * 1000 % 1 < (look.bare || 0)) put('bare', x, y - 0.1, z, scale, hexRgb(look.snow > 0.5 ? '#d0c8cf' : '#e0b896'));
            else put(['leafy0', 'leafy1', 'leafy2'][Math.floor(rand() * 3)], x, y - 0.1, z, scale, hexRgb(shade(pick(look.leafy, rand), 0.9 + rand() * 0.2)));
        }
    }
    // Bushes at the edges of things.
    for (let i = 0; i < 900; i += 1) {
        const x = (rand() - 0.5) * 170; const z = -20 + rand() * 90; const y = field.heightAt(x, z);
        if (y < 0.45 || y > 16 || slopeAt(x, z) > 0.9 || !free(x, z, 0.5) || fbm(x * 0.13, z * 0.13 + 7, 2) < -0.05) continue;
        const scale = 0.7 + rand() * 0.7;
        if (coversRoad(x, y, z, scale, scale)) continue;
        put('bush', x, y - 0.05, z, scale, hexRgb(pick(look.bush, rand)));
    }
    // Grass and flowers near the viewer.
    for (let i = 0; i < 9000; i += 1) {
        const x = (rand() - 0.5) * 150; const z = 2 + rand() * 70; const y = field.heightAt(x, z);
        if (y < 0.4 || slopeAt(x, z) > 0.8 || !free(x, z, 0.1)) continue;
        put('tuft', x, y - 0.03, z, 0.7 + rand() * 0.7, hexRgb(shade(pick(look.grass, rand), 0.92 + rand() * 0.24)));
    }
    for (let i = 0; i < look.flowerCount * 3; i += 1) {
        const x = (rand() - 0.5) * 130; const z = 8 + rand() * 60; const y = field.heightAt(x, z);
        if (y < 0.5 || slopeAt(x, z) > 0.7 || !free(x, z, 0.2) || fbm(x * 0.16 + 3, z * 0.16, 2) < 0.08) continue;
        put('flower', x, y, z, 0.7 + rand() * 0.5, hexRgb(pick(look.flowers, rand)));
    }
    // The crop: young green, tall gold, stubble, or in April ribbons of tulips.
    const { kind, size, tints } = look.crop;
    fields.forEach((quad) => {
        const [a, b, c, d] = quad;
        const rows = 24; const cols = 34;
        for (let r = 0; r < rows; r += 1) {
            for (let k = 0; k < cols; k += 1) {
                const u = (k + 0.5 + (rand() - 0.5) * 0.8) / cols; const v = (r + 0.5 + (rand() - 0.5) * 0.35) / rows;
                const x = (a.x * (1 - u) + b.x * u) * (1 - v) + (d.x * (1 - u) + c.x * u) * v;
                const z = (a.z * (1 - u) + b.z * u) * (1 - v) + (d.z * (1 - u) + c.z * u) * v;
                if (field.roadAt(x, z) < 1.9) continue;
                const y = field.heightAt(x, z) - 0.05;
                const tint = hexRgb(shade(tints[Math.floor(r / 4) % tints.length], 0.86 + rand() * 0.26));
                if (kind === 'tulip') {
                    put('tuft', x, y, z, 0.7, hexRgb('#6fae4c'));
                    put('tulip', x, y + 0.35, z, size + rand() * 0.2, tint);
                } else {
                    put('wheat', x, y, z, size + rand() * 0.2, tint);
                    if (kind === 'poppy' && rand() < 0.34) put('flower', x, y + 0.35, z, 0.8 + rand() * 0.4, hexRgb(pick(['#ee3b33', '#f5523f', '#d92b2f'], rand)));
                }
            }
        }
    });
    rocks.forEach(([sx, sy, scale]) => { const p = drop(sx, sy); put('boulder', p.x, p.y + scale * 0.1, p.z, scale, hexRgb(pick(['#a39a92', '#8f8781', '#b3a99d'], rand))); });
    for (let i = 0; i < 260; i += 1) {
        const x = (rand() - 0.5) * 150; const z = -18 + rand() * 84; const y = field.heightAt(x, z);
        const wet = field.waterAt(x, z);
        if ((slopeAt(x, z) < 0.8 && wet > 1.4) || field.roadAt(x, z) < 2.4 || y < -0.4 || y > 26) continue;
        if (coversRoad(x, y, z, 1, 1)) continue;
        put('boulder', x, y, z, 0.3 + rand() * 0.7, hexRgb(pick(['#a39a92', '#8f8781', '#b3a99d'], rand)));
    }
    return beds;
}

const makers = {
    fir0: () => model.firTree(3), fir1: () => model.firTree(8),
    leafy0: () => model.leafyTree(2), leafy1: () => model.leafyTree(5), leafy2: () => model.leafyTree(11),
    bush: () => model.bush(4), tuft: () => model.tuft(6), wheat: () => model.tuft(7, { wheat: true }),
    flower: () => model.flower(3), boulder: () => model.boulder(2), bare: () => model.bareTree(4), tulip: () => model.tulip()
};
const modelCache = new Map();
export const modelMesh = (name) => {
    if (!modelCache.has(name)) modelCache.set(name, makers[name]());
    return modelCache.get(name);
};

/** Everything the renderer draws for a month's look (../monthLook.mjs). */
export function buildLandPlan(month = 'october') {
    const base = buildShared();
    const look = lookOf(month);
    const props = buildMonthProps(look.key, { drop: base.drop, level: (sx, sy) => unproject(sx, sy, 0.02) });
    const beds = plant(look, base, props.solid);
    return {
        look,
        field: base.field,
        maps: base.maps,
        ground: base.ground,
        meshes: [base.static, base.water, base.sky, ...(props.mesh.count ? [props.mesh] : [])],
        plants: [...beds].map(([name, list]) => ({ name, mesh: modelMesh(name), instances: new Float32Array(list) })),
        lamps: [...props.lamps, ...base.lamps]
    };
}
export const ROAD_END = ROUTE_POINTS.length - 1;
