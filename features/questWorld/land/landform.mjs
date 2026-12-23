/**
 * The lie of the land: the Quest World as a real three-dimensional place.
 *
 * The road's bends are fixed on the map (worldGeometry.mjs, 1600 × 900). Here
 * each bend gets a height, a camera looks down on the valley, and the ground is
 * shaped so that the road, seen through that camera, falls exactly on those
 * bends. Everything else (mountain, plateau, lake, river) is built round it.
 *
 * Pure: no DOM, no WebGL. World units: x right, y up, z towards the viewer;
 * the lake lies at y = 0. One unit is about ten map pixels.
 */

import { ROUTE_POINTS, WORLD_H, WORLD_W, catmullRomBeziers } from '../worldGeometry.mjs';

const RAD = Math.PI / 180;
const PITCH = 27 * RAD;
const FOV_Y = 30 * RAD;
const DISTANCE = 170;
/** Focal length in map pixels. */
export const FOCAL = (WORLD_H / 2) / Math.tan(FOV_Y / 2);

export const CAMERA = Object.freeze({
    pitch: PITCH,
    fovY: FOV_Y,
    eye: Object.freeze([0, DISTANCE * Math.sin(PITCH), DISTANCE * Math.cos(PITCH)]),
    forward: Object.freeze([0, -Math.sin(PITCH), -Math.cos(PITCH)]),
    up: Object.freeze([0, Math.cos(PITCH), -Math.sin(PITCH)])
});

/** World point → map point, with its depth from the camera. */
export function project(x, y, z) {
    const dy = y - CAMERA.eye[1];
    const dz = z - CAMERA.eye[2];
    const depth = dy * CAMERA.forward[1] + dz * CAMERA.forward[2];
    const rise = dy * CAMERA.up[1] + dz * CAMERA.up[2];
    return { sx: WORLD_W / 2 + (FOCAL * x) / depth, sy: WORLD_H / 2 - (FOCAL * rise) / depth, depth };
}

/** Map point → the world point on the level plane at height `y`. */
export function unproject(sx, sy, y = 0) {
    const px = (sx - WORLD_W / 2) / FOCAL;
    const py = (WORLD_H / 2 - sy) / FOCAL;
    const dirY = CAMERA.forward[1] + py * CAMERA.up[1];
    const dirZ = CAMERA.forward[2] + py * CAMERA.up[2];
    const t = (y - CAMERA.eye[1]) / dirY;
    return { x: px * t, y, z: CAMERA.eye[2] + dirZ * t };
}

/** Map point → the world point at depth-line `z` (for things that float). */
export function unprojectAtZ(sx, sy, z) {
    const px = (sx - WORLD_W / 2) / FOCAL;
    const py = (WORLD_H / 2 - sy) / FOCAL;
    const dirY = CAMERA.forward[1] + py * CAMERA.up[1];
    const dirZ = CAMERA.forward[2] + py * CAMERA.up[2];
    const t = (z - CAMERA.eye[2]) / dirZ;
    return { x: px * t, y: CAMERA.eye[1] + dirY * t, z };
}

// ── Noise (seeded, the same on every machine) ─────────────────────────────
const PERM = (() => {
    const table = new Uint8Array(512);
    let seed = 20261223;
    const order = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i -= 1) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const j = seed % (i + 1);
        [order[i], order[j]] = [order[j], order[i]];
    }
    for (let i = 0; i < 512; i += 1) table[i] = order[i & 255];
    return table;
})();

export function valueNoise(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = PERM[(xi & 255) + PERM[yi & 255]];
    const b = PERM[((xi + 1) & 255) + PERM[yi & 255]];
    const c = PERM[(xi & 255) + PERM[(yi + 1) & 255]];
    const d = PERM[((xi + 1) & 255) + PERM[(yi + 1) & 255]];
    return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) / 127.5 - 1;
}
export function fbm(x, y, octaves = 4) {
    let sum = 0;
    let amp = 0.5;
    for (let i = 0; i < octaves; i += 1) {
        sum += amp * valueNoise(x, y);
        const nx = x * 1.6 + y * 1.2 + 7.3;
        y = y * 1.6 - x * 1.2 + 3.1;
        x = nx;
        amp *= 0.5;
    }
    return sum;
}
/** Sharp-crested noise for rock (0..1). */
export function ridged(x, y, octaves = 4) {
    let sum = 0;
    let amp = 0.55;
    let carry = 1;
    for (let i = 0; i < octaves; i += 1) {
        const n = 1 - Math.abs(valueNoise(x, y));
        const r = n * n;
        sum += amp * r * carry;
        carry = Math.min(1, r * 1.6);
        const nx = x * 1.7 + y * 1.1 + 4.7;
        y = y * 1.7 - x * 1.1 + 9.2;
        x = nx;
        amp *= 0.5;
    }
    return sum;
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a, b, v) => {
    const t = clamp01((v - a) / (b - a));
    return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

// ── The road in three dimensions ──────────────────────────────────────────
/** Ground height at each bend of the road, up to the foot of the stair of light. */
const ROAD_HEIGHTS = [
    1.9, 2.1, 1.9, 1.7, 1.7, 1.7, 1.7, 1.7, 1.7, 1.7, 2.3, 4, 7, 10.5, 13, 15, 17.5, 19.5,
    20.6, 21.4, 22.3, 23.6, 25.4, 27.1, 28.6, 28, 26.3, 24.2, 21.6, 18.6, 15.4, 11.8, 8.9, 6.9, 6.1, 6.2, 6.2,
    6.4, 6.7, 6.9, 7, 7, 7,
    6.8, 6.2, 5.4, 4.6, 3.9, 3.3, 3, 2.9, 2.9, 3.1, 3.5, 4.1, 4.9, 5.8, 6.5, 6.9, 7
];
export const STAIR_START_INDEX = ROAD_HEIGHTS.length - 1;
/** How far back the floating isle hangs. */
export const ISLE_Z = 18;

let roadCache = null;
/** The road as closely spaced world points: { x, y, z, sx, sy }. */
export function roadLine() {
    if (roadCache) return roadCache;
    const curves = catmullRomBeziers(ROUTE_POINTS);
    const points = [];
    const steps = 6;
    for (let i = 0; i < STAIR_START_INDEX; i += 1) {
        const [p0, c1, c2, p3] = curves[i];
        for (let s = i === 0 ? 0 : 1; s <= steps; s += 1) {
            const t = s / steps;
            const u = 1 - t;
            const sx = u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0];
            const sy = u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1];
            points.push({ sx, sy, ...unproject(sx, sy, mix(ROAD_HEIGHTS[i], ROAD_HEIGHTS[i + 1], t)) });
        }
    }
    roadCache = points;
    return points;
}

/** The stair of light, step by step from the citadel to the isle. */
export function stairLine(count = 26) {
    const curves = catmullRomBeziers(ROUTE_POINTS).slice(STAIR_START_INDEX);
    const raw = [];
    curves.forEach(([p0, c1, c2, p3]) => {
        for (let s = 0; s < 12; s += 1) {
            const t = s / 12;
            const u = 1 - t;
            raw.push([
                u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0],
                u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1]
            ]);
        }
    });
    raw.push([...ROUTE_POINTS[ROUTE_POINTS.length - 1]]);
    const lengths = [0];
    for (let i = 1; i < raw.length; i += 1) lengths.push(lengths[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    const total = lengths[lengths.length - 1];
    const startZ = unproject(raw[0][0], raw[0][1], 7).z;
    const steps = [];
    let k = 1;
    for (let i = 0; i < count; i += 1) {
        const target = (total * i) / (count - 1);
        while (k < lengths.length - 1 && lengths[k] < target) k += 1;
        const f = (target - lengths[k - 1]) / (lengths[k] - lengths[k - 1] || 1);
        const sx = mix(raw[k - 1][0], raw[k][0], f);
        const sy = mix(raw[k - 1][1], raw[k][1], f);
        steps.push({ sx, sy, ...unprojectAtZ(sx, sy, mix(startZ, ISLE_Z + 2, i / (count - 1))) });
    }
    return steps;
}

// ── Water ─────────────────────────────────────────────────────────────────
/** The lake's shore, traced on the map (level y = 0). */
const LAKE_SHORE = [
    [470, 960], [560, 905], [612, 872], [640, 838], [700, 822], [760, 806], [815, 774], [870, 752], [925, 742],
    [975, 716], [1030, 722], [1060, 754], [1120, 776], [1166, 800], [1190, 838], [1180, 880], [1215, 960]
];
/** Running water: [map x, map y, half width]. */
const STREAMS = [
    // the meadow stream, under the wooden bridge, into the lake
    [[-60, 728, 2.5], [40, 726, 2.3], [130, 716, 1.9], [212, 712, 1.6], [272, 733, 1.6], [330, 757, 1.6], [400, 776, 1.8], [470, 792, 1.9], [540, 822, 2.2], [620, 858, 3]],
    // from the pool under the waterfall, under the stone bridge, into the lake
    [[948, 487, 3.3], [928, 506, 2.4], [912, 530, 2.1], [916, 566, 2.2], [940, 604, 2.4], [972, 640, 2.7], [1000, 676, 3], [1010, 716, 3.6], [980, 760, 4]]
];
/** The river above the waterfall, at its own level. */
export const UPPER_RIVER_Y = 10.4;
const UPPER_RIVER = [[948, 361, 2.35], [934, 345, 2.1], [912, 330, 2], [890, 317, 1.9], [882, 303, 1.8], [892, 291, 1.7], [905, 281, 1.6], [903, 268, 1.6]];
const WATER_REACH = 13;

function sampleLine(points, steps, level) {
    const curves = catmullRomBeziers(points.map(([x, y]) => [x, y]));
    const out = [];
    curves.forEach(([p0, c1, c2, p3], i) => {
        for (let s = i === 0 ? 0 : 1; s <= steps; s += 1) {
            const t = s / steps;
            const u = 1 - t;
            const p = unproject(
                u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0],
                u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1],
                level
            );
            out.push({ ...p, w: mix(points[i][2] ?? 0, points[i + 1][2] ?? 0, t) });
        }
    });
    return out;
}
export const upperRiverLine = () => sampleLine(UPPER_RIVER, 4, UPPER_RIVER_Y);
export const streamLines = () => STREAMS.map((line) => sampleLine(line, 4, 0));
export const lakeShore = () => sampleLine(LAKE_SHORE, 5, 0);

// ── The heightfield ───────────────────────────────────────────────────────
export const LAND = Object.freeze({ x0: -118, x1: 118, z0: -78, z1: 74 });
/** The citadel's level ground and the mountain's summit, in world units. */
export const CITADEL = Object.freeze({ ...unproject(1172, 520, 7) });
export const SUMMIT = Object.freeze({ x: -16.2, y: 28.9, z: -3.2 });
const MOUNTAIN = { x: -15.5, z: -2.5 };

/** The citadel's plateau: how deep inside its edge a point lies (negative outside). */
function plateauDepth(x, z) {
    const cx = 44;
    const cz = 24.5;
    const dx = (x - cx) / 30.5;
    const dz = (z - cz) / 20;
    const r = Math.pow(Math.pow(Math.abs(dx), 3) + Math.pow(Math.abs(dz), 3), 1 / 3);
    return (1 - r) * 20 + fbm(x * 0.14 + 3, z * 0.14, 3) * 3.4;
}

/** The ground before the road and the water shape it. */
export function rawHeight(x, z) {
    // Meadow, with the land rolling up towards the back.
    let h = 1.8 + fbm(x * 0.05, z * 0.05, 3) * 1.6;
    // The wooded hills on the left, the high ground behind the falls, low hills far right.
    const left = smooth(-24, -62, x) * smooth(34, -6, z);
    h += left * (7.5 + fbm(x * 0.045 + 9, z * 0.045, 4) * 8);
    const back = smooth(16, -14, z) * smooth(-34, -6, x) * smooth(58, 30, x);
    h = mix(h, 11.4 + fbm(x * 0.07, z * 0.07 + 5, 4) * 3.4, clamp01(smooth(9, 2.5, z + (x - 15) * 0.1) * smooth(-14, 2, x) * smooth(33, 23, x)));
    h += back * smooth(-4, -26, z) * (3 + fbm(x * 0.06 + 2, z * 0.06, 3) * 5);
    const farRight = smooth(56, 86, x) * smooth(24, -12, z);
    h += farRight * (5.5 + fbm(x * 0.05 + 21, z * 0.05, 4) * 6);

    // Silver Peaks: a broad crag with buttresses, never a smooth cone.
    const mx = x - MOUNTAIN.x;
    const mz = z - MOUNTAIN.z;
    const angle = Math.atan2(mz, mx);
    const warp = 1 + 0.13 * Math.sin(angle * 3 + 0.8) + 0.07 * Math.sin(angle * 7 + 2.1);
    const r = Math.hypot(mx * (mx < 0 ? 0.93 : 1.08), mz) / warp;
    const body = 1 - smooth(4, 40, r);
    if (body > 0.001) {
        const crag = ridged(x * 0.085 + 1.7, z * 0.085 + 4.1, 5) - 0.42;
        const fine = ridged(x * 0.27, z * 0.27 + 8, 3) - 0.4;
        const roughness = smooth(5, 13, r) * smooth(0, 0.22, body);
        h = Math.max(h, h * (1 - body) + 29.6 * body + (crag * 9 + fine * 2.6) * roughness);
    }
    // Two lesser peaks stand behind it to the left, paling with distance.
    const peak = (px, pz, height, width, seed) => {
        const d = Math.hypot(x - px, (z - pz) * 0.8) / width;
        if (d >= 1) return;
        const shape = Math.pow(1 - d, 1.15);
        h = Math.max(h, height * shape + (ridged(x * 0.1 + seed, z * 0.1, 4) - 0.4) * 9 * smooth(0, 0.35, shape));
    };
    peak(-52, -34, 33, 32, 3);
    peak(-76, -28, 22, 26, 11);
    peak(8, -44, 31, 27, 17);
    peak(33, -46, 24, 24, 29);

    // The Golden Citadel's plateau with its cliffs.
    const depth = plateauDepth(x, z);
    const top = 7 + fbm(x * 0.09, z * 0.09 + 11, 2) * 0.35;
    const cliff = smooth(-3.2, 1.2, depth + (ridged(x * 0.3, z * 0.3, 3) - 0.4) * 2.2);
    h = mix(h, Math.max(top, z < 6 ? h : top), cliff);
    // The summit is levelled for the fortress.
    const summit = 1 - smooth(6.5, 11, Math.hypot(x - SUMMIT.x, (z - SUMMIT.z) * 1.15));
    h = mix(h, SUMMIT.y, summit);
    // The back of the world falls away behind the ridges.
    h -= smooth(-50, -76, z) * 40;
    return h;
}

/** The great falls: how high the water stands at `z` between the river's lip and the pool, or null. */
export const FALLS = Object.freeze({ x: 14.45, z0: 1.4, z1: 6.6, half: 2.5 });
export const fallsHeight = (z) => {
    const t = clamp01((z - FALLS.z0) / (FALLS.z1 - FALLS.z0));
    return (UPPER_RIVER_Y + 0.05) * (1 - Math.pow(t, 2.6));
};

/** Spreads a poly-line's nearest distance (and a value) into a grid. */
function spread(grid, line, reach, visit) {
    const { nx, nz, x0, z0, step } = grid;
    for (let i = 1; i < line.length; i += 1) {
        const a = line[i - 1];
        const b = line[i];
        const ex = b.x - a.x;
        const ez = b.z - a.z;
        const len2 = ex * ex + ez * ez || 1e-6;
        const ix0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - reach - x0) / step));
        const ix1 = Math.min(nx - 1, Math.ceil((Math.max(a.x, b.x) + reach - x0) / step));
        const iz0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - reach - z0) / step));
        const iz1 = Math.min(nz - 1, Math.ceil((Math.max(a.z, b.z) + reach - z0) / step));
        for (let iz = iz0; iz <= iz1; iz += 1) {
            const pz = z0 + iz * step - a.z;
            for (let ix = ix0; ix <= ix1; ix += 1) {
                const px = x0 + ix * step - a.x;
                const t = clamp01((px * ex + pz * ez) / len2);
                visit(iz * nx + ix, Math.hypot(px - ex * t, pz - ez * t), a, b, t);
            }
        }
    }
}

function insidePolygon(points, x, z) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
        const a = points[i];
        const b = points[j];
        if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
    }
    return inside;
}

/** Builds the whole ground as a grid of heights with its road and water distances. */
export function buildHeightfield(step = 0.5) {
    const nx = Math.round((LAND.x1 - LAND.x0) / step) + 1;
    const nz = Math.round((LAND.z1 - LAND.z0) / step) + 1;
    const grid = { nx, nz, x0: LAND.x0, z0: LAND.z0, step };
    const size = nx * nz;
    const h = new Float32Array(size);
    const roadDist = new Float32Array(size).fill(99);
    const roadH = new Float32Array(size);
    const water = new Float32Array(size).fill(99); // signed: negative under water
    const upper = new Float32Array(size).fill(99);

    spread(grid, roadLine(), 11, (i, d, a, b, t) => {
        if (d < roadDist[i]) { roadDist[i] = d; roadH[i] = mix(a.y, b.y, t); }
    });
    const shore = lakeShore();
    spread(grid, shore, WATER_REACH, (i, d) => { if (d < water[i]) water[i] = d; });
    for (let iz = 0; iz < nz; iz += 1) {
        const z = grid.z0 + iz * step;
        if (z < 24) continue;
        for (let ix = 0; ix < nx; ix += 1) {
            const x = grid.x0 + ix * step;
            if (x < -45 || x > 45) continue;
            if (insidePolygon(shore, x, z)) { const i = iz * nx + ix; water[i] = -water[i]; }
        }
    }
    streamLines().forEach((line) => spread(grid, line, WATER_REACH, (i, d, a, b, t) => {
        const sd = d - mix(a.w, b.w, t);
        if (sd < water[i]) water[i] = sd;
    }));
    spread(grid, upperRiverLine(), 7, (i, d, a, b, t) => {
        const sd = d - mix(a.w, b.w, t);
        if (sd < upper[i]) upper[i] = sd;
    });

    for (let iz = 0; iz < nz; iz += 1) {
        const z = grid.z0 + iz * step;
        for (let ix = 0; ix < nx; ix += 1) {
            const x = grid.x0 + ix * step;
            const i = iz * nx + ix;
            let y = rawHeight(x, z);
            // Banks: the ground eases down to the shore and on under the water.
            const sd = water[i];
            if (sd < WATER_REACH) {
                // Banks by the falls and under the citadel stay steep; meadow shores are gentle.
                const steep = smooth(30, 22, z) * smooth(2, 8, x);
                const gentle = 0.32 + sd * mix(0.22, 1.5, steep);
                if (sd > 0) y = Math.min(y, mix(gentle, y, smooth(mix(2.5, 0.6, steep), mix(9, 3.2, steep), sd)));
                else y = Math.max(-3.2, sd * 0.75 + 0.18);
            }
            const up = upper[i];
            if (up < 7) {
                if (up < 0) y = UPPER_RIVER_Y - 0.9;
                else y = mix(UPPER_RIVER_Y + 0.35 + up * 0.35, y, smooth(1, 6, up));
            }
            // The falls run in an open chute between two shoulders of rock.
            if (z > 0 && z < 9.5) {
                const side = Math.abs(x - FALLS.x) - FALLS.half - 0.5 * fbm(x * 0.8, z * 0.8, 2);
                if (side < 2) y = mix(Math.min(y, fallsHeight(z) - 0.75), y, smooth(-0.1, 1.6, side));
            }
            // The road lies on a level bench cut into the slope.
            const rd = roadDist[i];
            if (rd < 11) {
                const bench = 1 - smooth(1.5, mix(5, 7, smooth(8, 20, roadH[i])), rd);
                const overWater = sd < 1.1 ? 0 : smooth(1.1, 2.6, sd);
                y = mix(y, roadH[i] - 0.06, bench * overWater);
            }
            h[i] = y;
        }
    }
    const field = { ...grid, h, roadDist, water, upper };
    field.heightAt = (x, z) => sampleGrid(field, h, x, z);
    field.roadAt = (x, z) => sampleGrid(field, roadDist, x, z);
    field.waterAt = (x, z) => Math.min(sampleGrid(field, water, x, z), sampleGrid(field, upper, x, z));
    return field;
}

function sampleGrid({ nx, nz, x0, z0, step }, data, x, z) {
    const gx = Math.min(nx - 1.001, Math.max(0, (x - x0) / step));
    const gz = Math.min(nz - 1.001, Math.max(0, (z - z0) / step));
    const ix = Math.floor(gx);
    const iz = Math.floor(gz);
    const fx = gx - ix;
    const fz = gz - iz;
    const i = iz * nx + ix;
    return (data[i] * (1 - fx) + data[i + 1] * fx) * (1 - fz) + (data[i + nx] * (1 - fx) + data[i + nx + 1] * fx) * fz;
}

/** The first ground a map point's line of sight meets, or null (open sky). */
export function groundAt(field, sx, sy) {
    const far = unprojectAtZ(sx, sy, LAND.z0 + 4);
    const near = unproject(sx, sy, 40);
    let last = null;
    const steps = 420;
    for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const x = mix(near.x, far.x, t);
        const y = mix(near.y, far.y, t);
        const z = mix(near.z, far.z, t);
        const ground = Math.max(0, field.heightAt(x, z));
        if (y <= ground && z < LAND.z1) {
            if (!last) return { x, y: ground, z };
            const k = last.gap / (last.gap + (ground - y) || 1);
            const px = mix(last.x, x, k);
            const pz = mix(last.z, z, k);
            return { x: px, y: Math.max(0, field.heightAt(px, pz)), z: pz };
        }
        last = { x, z, gap: y - ground };
    }
    return null;
}

/** Whether the ground hides a world point from the camera. */
export function isHidden(field, point, slack = 0.35) {
    const [ex, ey, ez] = CAMERA.eye;
    for (let i = 1; i < 160; i += 1) {
        const t = (i / 160) * 0.5;
        const x = mix(point.x, ex, t);
        const y = mix(point.y, ey, t);
        const z = mix(point.z, ez, t);
        if (y > 42 || z > LAND.z1) return false;
        if (field.heightAt(x, z) > y + slack) return true;
    }
    return false;
}
