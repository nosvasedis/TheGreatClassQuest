/**
 * The Home valley: the land behind the Home tab, for every month. Built with the same modelling kit
 * and planting as the Team Quest map (features/questWorld/land), on a land of its own: a village
 * green with a lane, a stream, and the school's castle on its hill. Painted offline by render.mjs. Pure.
 */
import { MAT, Mesh, seeded, shade } from '../../features/questWorld/land/meshKit.mjs';
import { LAND, fbm, ridged, smooth } from '../../features/questWorld/land/landform.mjs';
import { groundMaps, groundMesh, modelMesh } from '../../features/questWorld/land/landPlan.mjs';
import * as model from '../../features/questWorld/land/landModels.mjs';
import * as prop from '../../features/questWorld/land/monthProps.mjs';
import { lookOf } from '../../features/questWorld/monthLook.mjs';

const mix = (a, b, t) => a + (b - a) * t;
const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const pick = (list, rand) => list[Math.floor(rand() * list.length) % list.length];

/** A smooth line through points [x, z, …extra]. */
export function curve(points, steps = 12) {
    const out = [];
    for (let i = 0; i < points.length - 1; i += 1) {
        const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
        for (let k = 0; k < steps; k += 1) {
            const t = k / steps;
            out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
        }
    }
    out.push(points.at(-1));
    return out;
}

/** The lane: up from the meadow, through the village, over the bridge and round the hill to the castle. */
export const LANE = [[-30, 74], [-24, 56], [-30, 40], [-22, 27], [-4, 23], [12, 27], [27, 24], [41, 14], [50, 2], [42, -9], [31, -8], [25, -15], [31, -21]];
const STREAM = [[70, -30, 1.6], [58, -12, 1.8], [62, 6, 2], [46, 22, 2.2], [30, 31, 2.4], [22, 42, 2.9], [30, 56, 3.6], [44, 74, 4.4]];
export const HILL = { x: 32, z: -27, y: 17 };
export const lane = curve(LANE);
const stream = curve(STREAM);

/** Where the village houses stand: [x, z, turn, options]. Front row last. */
export const HOUSES = [
    [-41, 45, 0.34, { roof: '#4f6fa8', shutters: '#b0563f', chimney: -1, w: 5.8 }],
    [-13, 37, 0.1, { roof: '#a4603a', shutters: '#4f7c6a', chimney: 1 }],
    [11, 41, -0.14, { roof: '#7a5a8c', shutters: '#d89a35', chimney: -1, w: 5.6 }],
    [46, 36, -0.4, { roof: '#b05a35', shutters: '#3f6d8f', chimney: 1 }],
    [-50, 20, 0.42, { roof: '#b0503a', shutters: '#3f7f86', chimney: 1 }],
    [-29, 12, 0.2, { roof: '#3f7f86', shutters: '#b0563f', chimney: 1, w: 6.8, wing: true }],
    [2, 11, -0.06, { roof: '#a4502f', shutters: '#4f7c6a', chimney: 1, w: 5.6 }],
    [59, 17, -0.5, { roof: '#7a5a8c', shutters: '#4f7c6a', chimney: 1, w: 5.6 }],
    [-60, 0, 0.5, { roof: '#a4502f', shutters: '#3f6d8f', chimney: -1 }],
    [-14, 1, 0.08, { roof: '#8a5a44', shutters: '#3f6d8f', chimney: -1 }],
    [-42, -3, 0.3, { roof: '#7a5a8c', shutters: '#4f7c6a', chimney: 1, w: 5.6 }]
];

function near(line, x, z) {
    let best = 1e9; let at = 0; let part = 0;
    for (let i = 0; i < line.length - 1; i += 1) {
        const a = line[i]; const b = line[i + 1];
        const dx = b[0] - a[0]; const dz = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
        const d = (x - a[0] - dx * t) ** 2 + (z - a[1] - dz * t) ** 2;
        if (d < best) { best = d; at = i; part = t; }
    }
    return { d: Math.sqrt(best), i: at, t: part };
}

export function rawHeight(x, z) {
    let y = 1.9 + fbm(x * 0.03 + 5, z * 0.03, 3) * 2.2;
    y += smooth(24, -6, z) * 1.6; // the village stands a little higher than the meadow
    y += smooth(66, 78, z) * -1.2;
    const r = Math.hypot((x - HILL.x) / 1.25, z - HILL.z);
    const crag = ridged(x * 0.07, z * 0.07, 3) * 2.6;
    const hill = HILL.y * smooth(23, 9.5, r + (fbm(x * 0.12, z * 0.12, 2) - 0.5) * 3) + crag * smooth(24, 17, r) * smooth(9, 14, r);
    y = Math.max(y, y * 0.4 + hill);
    // Wooded hills behind, then the mountains.
    const back = smooth(-14, -52, z);
    y += back * (5 + fbm(x * 0.035 + 11, z * 0.05, 3) * 11);
    const far = smooth(-44, -72, z);
    y += far * (4 + Math.max(0, ridged(x * 0.028 + 2.3, z * 0.03, 4)) * 30) * (0.45 + 0.55 * smooth(-4, -46, x) + 0.35 * smooth(50, 90, x));
    y += smooth(58, 100, Math.abs(x)) * smooth(60, 10, z) * 7 * (0.4 + fbm(x * 0.05, z * 0.05, 2));
    return y;
}

/** What stands about in the village this month. Two spots are always free for it: the green and the front meadow. */
const LINE = [[-40, 40], [-26, 38], [-14, 32]];
const DRESSING = {
    september: ({ m, stand }) => { stand(-17, 50, 1.6, () => model.hayBale(m), { ry: 0.5, s: 1.4 }); stand(-14.5, 52, 1.6, () => model.hayBale(m), { ry: 1.1, s: 1.4 }); [42, 44, 46].forEach((x, i) => stand(x, 47 + (i % 2) * 1.5, 0.8, () => prop.sunflower(m, 3.4 + i * 0.3))); stand(-1, 50, 1.8, () => model.cart(m), { ry: 0.6, s: 1.3 }); },
    october: ({ m, stand }) => { [[-17, 51, 1.5], [-14.5, 52.5, 1.05], [-18.5, 53.5, 0.8], [0, 50, 1.3], [2.2, 51.5, 0.9], [43, 48, 1.2]].forEach(([x, z, r], i) => stand(x, z, 1.2, () => prop.pumpkin(m, r, { lit: i % 2 === 0 }))); stand(45, 50, 1.6, () => prop.leafPile(m, 4), { s: 1.4 }); },
    november: ({ m, stand }) => { stand(-26, 51, 2, () => prop.campfire(m), { s: 1.5 }); stand(43, 48, 1.4, () => prop.leafPile(m, 6), { s: 1.6 }); stand(0, 50, 1, () => prop.mushrooms(m), { s: 1.6 }); },
    december: ({ m, stand, up }) => { stand(-1, 27, 2, () => prop.festiveFir(m, 9.5)); stand(2.5, 29, 1.2, () => prop.presents(m), { s: 1.2 }); stand(-17, 51, 1.6, () => prop.snowman(m), { ry: 0.3, s: 1.35 }); stand(43, 48, 1.4, () => prop.sled(m), { ry: 0.5, s: 1.4 }); prop.bunting(m, LINE.map(([x, z]) => up(x, z)), ['#ffd35c', '#ff6b6b', '#7ed0ff', '#8fe08a'], { lights: true }); },
    january: ({ m, stand }) => { stand(-17, 51, 1.6, () => prop.snowman(m, '#3f7fc8'), { ry: 0.3, s: 1.4 }); stand(43, 48, 1.6, () => prop.snowman(m, '#d8343f'), { ry: -0.4, s: 1.1 }); stand(1, 50, 1.4, () => prop.sled(m), { ry: 0.5, s: 1.4 }); },
    february: ({ m, up }) => prop.bunting(m, LINE.map(([x, z]) => up(x, z)), ['#ff8fb4', '#ffd84a', '#b28be8', '#7ed0ff']),
    march: ({ m, stand, up }) => { stand(-17, 51, 0.6, () => {}); prop.kiteOnString(m, up(-16, 50, 1.5), up(-9, 46, 15)); prop.bunting(m, LINE.map(([x, z]) => up(x, z)), ['#3f8fd6', '#ffffff']); },
    april: ({ m, stand }) => { [['#ff8fb4', '#ffe27a'], ['#8fd0ff', '#ffffff'], ['#b9a0ff', '#ffd2e4'], ['#a8e08a', '#fff2a8']].forEach(([a, b], i) => stand([-17, -14.5, 43, 0][i], [51, 52.5, 48, 50][i], 0.9, () => prop.egg(m, a, b, 1))); },
    may: ({ m, stand }) => { stand(-1, 27, 2.4, () => prop.maypole(m), { s: 1.2 }); },
    june: ({ m, stand, up }) => { stand(-17, 50, 2, () => prop.parasol(m, '#ff7a6b', '#fff4dc'), { s: 1.3 }); prop.bunting(m, LINE.map(([x, z]) => up(x, z)), ['#ff5f5f', '#ffd84a', '#3fa7e0', '#ffffff']); },
    summer: ({ m, stand }) => { stand(-17, 50, 2.6, () => prop.tent(m), { ry: 0.3, s: 1.2 }); stand(43, 48, 2, () => prop.parasol(m, '#22a3b8', '#fff4dc'), { s: 1.3 }); }
};

/** The ground under a land: its height, its lane (climbing evenly), its water and a level spot for every house. */
export function groundOf({ height, lane, wetAt, houses, squares }) {
    const step = 0.5;
    const nx = Math.round((LAND.x1 - LAND.x0) / step) + 1; const nz = Math.round((LAND.z1 - LAND.z0) / step) + 1;
    const size = nx * nz;
    const h = new Float32Array(size); const roadDist = new Float32Array(size).fill(99); const water = new Float32Array(size).fill(99); const upper = new Float32Array(size).fill(99);
    const laneY = lane.map(([x, z]) => height(x, z));
    // The lane climbs evenly.
    for (let k = 0; k < 60; k += 1) for (let i = 1; i < laneY.length - 1; i += 1) laneY[i] = (laneY[i - 1] + laneY[i] * 2 + laneY[i + 1]) / 4;
    for (let iz = 0; iz < nz; iz += 1) {
        for (let ix = 0; ix < nx; ix += 1) {
            const x = LAND.x0 + ix * step; const z = LAND.z0 + iz * step; const i = iz * nx + ix;
            let y = height(x, z);
            const wet = wetAt(x, z);
            if (wet < 9) {
                water[i] = wet;
                y = wet > 0 ? Math.min(y, mix(0.3 + wet * 0.4, y, smooth(1.6, 8, wet))) : Math.max(-2.6, wet * 0.8 + 0.2);
            }
            const r = near(lane, x, z);
            if (r.d < 9) {
                roadDist[i] = r.d;
                const level = mix(laneY[r.i], laneY[Math.min(laneY.length - 1, r.i + 1)], r.t);
                y = mix(y, level, (1 - smooth(1.5, 6, r.d)) * smooth(0.6, 3, wet));
            }
            houses.forEach(([hx, hz]) => { const d = Math.hypot(x - hx, z - hz); if (d < 8) y = mix(y, height(hx, hz) + 0.15, 1 - smooth(3.6, 8, d)); });
            h[i] = y;
        }
    }
    const field = { nx, nz, x0: LAND.x0, z0: LAND.z0, step, h, roadDist, water, upper };
    const sample = (data) => (x, z) => {
        const u = Math.max(0, Math.min(nx - 1.001, (x - LAND.x0) / step)); const v = Math.max(0, Math.min(nz - 1.001, (z - LAND.z0) / step));
        const i = Math.floor(u); const j = Math.floor(v); const a = u - i; const b = v - j; const k = j * nx + i;
        return mix(mix(data[k], data[k + 1], a), mix(data[k + nx], data[k + nx + 1], a), b);
    };
    field.heightAt = sample(h); field.roadAt = sample(roadDist); field.waterAt = sample(water);
    return { field, maps: groundMaps(field, squares, []), squares, ground: groundMesh(field) };
}

/** How far a point is from the water of a stream [x, z, half its width]; below zero it is wet. */
export const streamAt = (stream) => (x, z) => { const s = near(stream, x, z); return s.d - mix(stream[s.i][2], stream[Math.min(stream.length - 1, s.i + 1)][2], s.t); };

let shared = null;
const buildGround = () => (shared ??= groundOf({
    height: rawHeight, lane, wetAt: streamAt(stream), houses: HOUSES,
    // A castle's court is paved only above six units: fine, it stands at seventeen.
    squares: [{ x: -8, z: 25, rx: 11, rz: 5.4 }, { x: HILL.x - 1, z: HILL.z + 6, rx: 8, rz: 4 }]
}));
/** Tiles under snow keep a breath of their own colour. */
export const frosted = (hex) => `#${hexRgb(hex).map((v, i) => Math.round(v * 0.42 + [226, 236, 248][i] * 0.58).toString(16).padStart(2, '0')).join('')}`;

export function valleyPlan(month) {
    const { field, maps, squares, ground } = buildGround();
    const look = { ...lookOf(month) };
    if (look.snow > 0.8) look.snow = 1;
    const m = new Mesh(260000);
    const solid = [];
    const stand = (x, z, r, draw, extra = {}) => { solid.push({ x, z, r }); m.at({ x, y: field.heightAt(x, z) - 0.12, z, ...extra }, draw); };
    HOUSES.forEach(([x, z, ry, options], i) => stand(x, z, 6.2, () => { m.anchor(`house-${i}`, 0, 0, 3.2); m.anchor(`roof-${i}`, 0, 9, 0); model.cottage(m, { ...options, roof: look.snow > 0.8 ? frosted(options.roof) : options.roof, name: String(i) }); }, { ry, s: z > 25 ? 1.12 : 1.18 }));
    m.at({ x: HILL.x, y: field.heightAt(HILL.x, HILL.z) - 0.4, z: HILL.z, s: 0.98, ry: -0.12 }, () => model.citadel(m));
    solid.push({ x: HILL.x, z: HILL.z, r: 13 });
    stand(-72, 22, 5, () => model.windmill(m, { name: 'mill' }), { ry: 0.5, s: 1.15 });
    const bridgeLine = lane.filter(([x, z]) => field.waterAt(x, z) < 2.6).map(([x, z]) => ({ x, z, y: Math.max(field.heightAt(x, z), 2.4) }));
    if (bridgeLine.length > 2) { model.stoneBridge(m, bridgeLine); bridgeLine.forEach((p) => solid.push({ x: p.x, z: p.z, r: 3 })); }
    stand(-7, 24, 3.4, () => model.fountain(m), { s: 0.9 });
    stand(-20, 20, 2.6, () => model.stall(m, { cloth: '#d8433b', goods: ['#7db24a', '#f2d36b', '#b56fd0'], seed: 9 }), { ry: 0.3, s: 1.1 });
    stand(6, 20, 2.6, () => model.stall(m, { cloth: '#3f7fc8', goods: ['#f6c0d0', '#ffffff', '#f2b134'], seed: 12 }), { ry: -0.25, s: 1.1 });
    stand(13, 22, 1.8, () => model.cart(m), { ry: 0.6 });
    stand(-24, 22, 0.8, () => model.barrel(m)); stand(-25.4, 21.4, 0.8, () => model.barrel(m));
    lampsAlong(m, field, lane, solid, lane.length - 22);
    (DRESSING[look.key] || (() => {}))({ m, stand, up: (x, z, dy = 0) => [x, field.heightAt(x, z) + dy, z] });

    // Trees must not hide a house front, the lane by the green or the castle.
    const hides = (x, z) => HOUSES.some(([hx, hz]) => z > hz && z - hz < 15 && Math.abs(x - hx) < 6.5) || (Math.abs(x - HILL.x) < 15 && z > HILL.z && z < 2) || (z > 24 && z < 74 && x > -34 && x < 24);
    const beds = plantLand({ look, field, solid, squares, hides, sides: (x) => smooth(50, 74, Math.abs(x)) });
    return planOf({ look, field, maps, ground, m, beds });
}

/** Lamp posts by the lane, now on one side, now on the other. */
export function lampsAlong(m, field, line, solid, end = line.length - 1) {
    for (let i = 8; i < end; i += 9) {
        const [x, z] = line[i]; const [u, v] = line[i + 1]; const l = Math.hypot(u - x, v - z); const side = (i / 9) % 2 ? 1 : -1;
        const px = x - ((v - z) / l) * 2.5 * side; const pz = z + ((u - x) / l) * 2.5 * side;
        if (field.waterAt(px, pz) > 2 && !solid.some((s) => Math.hypot(s.x - px, s.z - pz) < s.r - 1)) m.at({ x: px, y: field.heightAt(px, pz), z: pz, s: 0.95, ry: side > 0 ? Math.PI : 0 }, () => model.lampPost(m));
    }
}

/** Everything the painter needs, with the water laid through the land. */
export function planOf({ look, field, maps, ground, m, beds }) {
    const water = new Mesh(64);
    water.face([[LAND.x0, 0, 74], [LAND.x1, 0, 74], [LAND.x1, 0, -40], [LAND.x0, 0, -40]], '#3aa6d8', MAT.WATER, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    warmTimber(m);
    return { look, field, maps, ground, meshes: [m, water], plants: [...beds].map(([name, list]) => ({ name, mesh: modelMesh(name), instances: new Float32Array(list) })), lamps: m.anchors.filter((a) => a.name === 'lamp').map((a) => a.at), anchors: m.anchors };
}

/** The same trees, bushes and grass as the Quest World, thick on the hills and wherever `sides` says, open on the green. */
export function plantLand({ look, field, solid, squares, hides, sides: sidesAt }) {

    const rand = seeded(4242); const beds = new Map();
    const put = (name, x, y, z, s, tint) => { if (!beds.has(name)) beds.set(name, []); beds.get(name).push(x, y, z, s, rand() * 6.283, tint[0] / 255, tint[1] / 255, tint[2] / 255); };
    const free = (x, z, gap) => field.waterAt(x, z) > gap * 0.7 + 0.5 && field.roadAt(x, z) > gap + 1.4 && !solid.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + gap * 0.5) && !squares.some((s) => Math.hypot((x - s.x) / (s.rx + gap), (z - s.z) / (s.rz + gap)) < 1);
    const slope = (x, z) => Math.hypot(field.heightAt(x + 0.6, z) - field.heightAt(x - 0.6, z), field.heightAt(x, z + 0.6) - field.heightAt(x, z - 0.6)) / 1.2;
    const cell = 1.9;
    for (let gz = -74; gz < 72; gz += cell) for (let gx = -112; gx < 112; gx += cell) {
        const x = gx + (rand() - 0.5) * 2; const z = gz + (rand() - 0.5) * 2; const roll = rand(); const size = rand(); const kind = rand();
        const y = field.heightAt(x, z); const woods = smooth(-8, -22, z); const sides = sidesAt(x, z);
        const density = 0.05 + (fbm(x * 0.055 + 40, z * 0.055, 3)) * 0.34 + woods * 0.66 + sides * 0.6 - smooth(10, 40, z) * smooth(50, 30, Math.abs(x)) * 0.2;
        if (roll > density || y > 27 - size * 6 || slope(x, z) > 1.5 || hides(x, z) || !free(x, z, 1.5)) continue;
        const fir = kind < 0.1 + smooth(-14, -34, z) * 0.72;
        const s = (fir ? 0.8 : 0.85) + size * 0.5;
        if (fir) put(kind * 100 % 1 < 0.5 ? 'fir0' : 'fir1', x, y - 0.1, z, s, hexRgb(shade(pick(look.fir, rand), 0.85 + rand() * 0.3)));
        else if (kind * 1000 % 1 < (look.bare || 0)) put('bare', x, y - 0.1, z, s, hexRgb(look.snow > 0.5 ? '#d0c8cf' : '#e0b896'));
        else put(['leafy0', 'leafy1', 'leafy2'][Math.floor(rand() * 3)], x, y - 0.1, z, s, hexRgb(shade(pick(look.leafy, rand), 0.9 + rand() * 0.2)));
    }
    for (let i = 0; i < 700; i += 1) {
        const x = (rand() - 0.5) * 170; const z = -14 + rand() * 88; const y = field.heightAt(x, z);
        if (slope(x, z) > 0.9 || !free(x, z, 0.7) || fbm(x * 0.13, z * 0.13 + 7, 2) < 0.46 || (z > 44 && Math.abs(x + 4) < 26)) continue;
        put('bush', x, y - 0.05, z, 0.75 + rand() * 0.6, hexRgb(pick(look.bush, rand)));
    }
    for (let i = 0; i < 26000; i += 1) {
        const x = (rand() - 0.5) * 150; const z = -6 + rand() * 80; if (slope(x, z) > 0.8 || !free(x, z, 0.1)) continue;
        put('tuft', x, field.heightAt(x, z) - 0.03, z, 0.32 + rand() * 0.34, hexRgb(shade(pick(look.grass, rand), 0.92 + rand() * 0.24)));
    }
    for (let i = 0; i < look.flowerCount * 9; i += 1) {
        const x = (rand() - 0.5) * 140; const z = 4 + rand() * 70; if (slope(x, z) > 0.7 || !free(x, z, 0.2) || fbm(x * 0.16 + 3, z * 0.16, 2) < 0.08) continue;
        put('flower', x, field.heightAt(x, z), z, 0.42 + rand() * 0.34, hexRgb(pick(look.flowers, rand)));
    }
    for (let i = 0; i < 260; i += 1) {
        const x = (rand() - 0.5) * 150; const z = -20 + rand() * 90; const wet = field.waterAt(x, z);
        if ((slope(x, z) < 0.8 && wet > 1.3) || field.roadAt(x, z) < 2.4) continue;
        put('boulder', x, field.heightAt(x, z), z, 0.3 + rand() * 0.7, hexRgb(pick(['#a39a92', '#8f8781', '#b3a99d'], rand)));
    }
    return beds;
}

/** Sunlit oak in place of near-black timber: forms are drawn by light, never by a dark line. */
export function warmTimber(m) {
    for (let i = 0; i < m.count; i += 1) {
        const o = i * 28 + 16; const [r, g, b, mat] = m.u8.subarray(o, o + 4);
        if (r + g + b < 330 && (mat === MAT.WOOD || mat === MAT.PLAIN || mat === MAT.METAL)) { const k = 0.6; m.u8[o] = r + (196 - r) * k; m.u8[o + 1] = g + (138 - g) * k; m.u8[o + 2] = b + (84 - b) * k; }
    }
}

/** The views of the valley. */
export const VIEWS = {
    // The wide picture on the computer; The castle stands clear of the top and the front doors well above the foot, so every screen shows both; `keep` cuts the picture where the painted land ends.
    wide: { eye: [0, 37, 140], forward: [0, -0.216, -1], fov: 37.4, width: 2560, height: 1360, keep: 1216 },
    // The land beyond the woods (realm.mjs), through the very same window: it carries the wide picture on.
    realm: { eye: [0, 37, 140], forward: [0, -0.216, -1], fov: 37.4, width: 2560, height: 1360, keep: 1216 },
    // The trees that pass close by on the way there.
    grove: { eye: [0, 189.5, 58], forward: [0, 0.03, -1], fov: 27, width: 1280, height: 720, sprite: true },
    // The meadow in front of the village (glade.mjs), where Home's cards lie: the same camera, its window slid down.
    glade: { eye: [0, 37, 140 - 55], forward: [0, -0.216, -1], fov: 41.83, shift: -0.598, width: 1920, height: 1152, sun: { centre: [0, 4, 36], w: 104, h: 62 } },
    // The treetops nearest to us, along the page's lower edge.
    foot: { eye: [0, 195, 58], forward: [0, -0.285, -1], fov: 12.8, width: 1920, height: 440, sprite: true, sun: { centre: [0, 178, 0], w: 60, h: 34 } },
    // The same village from closer by, for the tall screen of a phone.
    tall: { eye: [13, 30, 118], forward: [0, -0.115, -1], fov: 38, width: 1080, height: 1080 }
};
/** A softer night than the Quest World's: moonlit snow and meadows, every window lit. */
export const NIGHT = { sun: [0.36, 0.42, 0.72], sky: [0.115, 0.135, 0.3], bounce: [0.05, 0.045, 0.1], haze: [0.115, 0.13, 0.33], lamps: 1 };
/** World point to picture point (shares of width and height). */
export function projectTo(view, [x, y, z]) {
    const l = Math.hypot(...view.forward); const f = view.forward.map((v) => v / l);
    const right = [-f[2], 0, f[0]].map((v) => v / Math.hypot(f[0], f[2]));
    const up = [right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]];
    const d = [x - view.eye[0], y - view.eye[1], z - view.eye[2]]; const dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
    const k = 1 / Math.tan((view.fov * Math.PI) / 360); const depth = dot(f);
    return { x: 0.5 + ((dot(right) * k) / depth) * (view.height / view.width) * 0.5, y: 0.5 - ((dot(up) * k) / depth) * 0.5, depth };
}
