/**
 * The land beyond the village's woods, where the projector's clock tower stands. It is painted
 * through the same window as the valley (valley.mjs), on the next stretch of the same hills, so
 * the camera can travel from Home's village to the wallpaper over one unbroken land. Pure.
 */
import { Mesh, seeded, shade } from '../../features/questWorld/land/meshKit.mjs';
import { fbm, ridged, smooth } from '../../features/questWorld/land/landform.mjs';
import { modelMesh } from '../../features/questWorld/land/landPlan.mjs';
import * as model from '../../features/questWorld/land/landModels.mjs';
import * as prop from '../../features/questWorld/land/monthProps.mjs';
import { lookOf } from '../../features/questWorld/monthLook.mjs';
import { curve, frosted, groundOf, lampsAlong, plantLand, planOf, streamAt } from './valley.mjs';

/** This stretch begins so far to the right of the valley's middle: at the woods' depth the two pictures show the same hills. */
const EAST = 143;
const MILL = { x: -40, z: 2 }; const KEEP = { x: 66, z: -30 }; const LAKE = { x: 40, z: 6, rx: 25, rz: 10 };
const lane = curve([[-118, 40], [-92, 34], [-70, 30], [-48, 24], [-26, 27], [-4, 32], [18, 31], [40, 27], [62, 25], [78, 12], [80, -6], [72, -17]]);
const stream = curve([[24, 12, 1.4], [14, 24, 2], [10, 36, 2.4], [16, 52, 3], [10, 74, 3.8]]);
const HOUSES = [
    [-60, 14, 0.4, { roof: '#7a5a8c', shutters: '#4f7c6a', chimney: 1 }],
    [-25, 14, 0.12, { roof: '#a4502f', shutters: '#3f6d8f', chimney: -1, w: 5.8 }],
    [-14, -4, 0.08, { roof: '#3f7f86', shutters: '#b0563f', chimney: 1 }],
    [71, 16, -0.45, { roof: '#4f6fa8', shutters: '#b0563f', chimney: 1, w: 6.2 }],
    [88, 2, -0.5, { roof: '#b05a35', shutters: '#3f6d8f', chimney: -1 }]
];

const lakeEdge = (x, z) => (Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) - 1 + (fbm(x * 0.09, z * 0.09, 2) - 0.5) * 0.24) * LAKE.rz;
const brook = streamAt(stream);
const wetAt = (x, z) => Math.min(brook(x, z), lakeEdge(x, z));

function height(x, z) {
    const u = x + EAST; const woods = smooth(-44, -78, x);
    let y = 1.9 + fbm(u * 0.03 + 5, z * 0.03, 3) * 2.2 + smooth(24, -6, z) * 1.6 + smooth(66, 78, z) * -1.2;
    y += 5.5 * smooth(19, 4, Math.hypot(x - MILL.x, z - MILL.z)); // the miller's knoll
    const r = Math.hypot((x - KEEP.x) / 1.3, z - KEEP.z);
    y += smooth(-14, -52, z) * (5 + fbm(u * 0.035 + 11, z * 0.05, 3) * 11) * (0.55 + 0.45 * woods);
    y = Math.max(y, y * 0.4 + 14 * smooth(22, 8, r + (fbm(x * 0.12, z * 0.12, 2) - 0.5) * 3));
    // Snowy mountains far off on both sides, open sky in the middle where the clock tower stands.
    y += smooth(-44, -72, z) * (4 + Math.max(0, ridged(u * 0.028 + 2.3, z * 0.03, 4)) * 30) * (0.18 + 0.5 * smooth(-12, -52, x) * (1 - woods) + 0.62 * smooth(18, 74, x));
    y += (woods + 0.6 * smooth(84, 112, x)) * smooth(60, 10, z) * 7 * (0.4 + fbm(u * 0.05, z * 0.05, 2));
    return y;
}

let shared = null;

export function realmPlan(month) {
    const squares = [];
    const { field, maps, ground } = shared ??= groundOf({ height, lane, wetAt, houses: HOUSES, squares });
    const look = { ...lookOf(month) }; if (look.snow > 0.8) look.snow = 1;
    const white = look.snow > 0.8;
    const m = new Mesh(260000); const solid = [];
    const stand = (x, z, r, draw, extra = {}) => { solid.push({ x, z, r }); m.at({ x, y: field.heightAt(x, z) - 0.12, z, ...extra }, draw); };
    HOUSES.forEach(([x, z, ry, options]) => stand(x, z, 6.2, () => model.cottage(m, { ...options, roof: white ? frosted(options.roof) : options.roof }), { ry }));
    stand(MILL.x, MILL.z, 6, () => model.windmill(m, { name: 'mill' }), { ry: 0.3, s: 1.35 });
    // The old watch on its rock.
    stand(KEEP.x, KEEP.z, 11, () => {
        const wall = '#e4cda6'; const roof = white ? '#6f8fc0' : '#5a78b8';
        m.at({ x: 0, z: 0 }, () => model.tower(m, { r: 3.4, h: 15, wall, spire: roof, spireH: 9, slits: 4 }));
        m.at({ x: -7, z: 2.6 }, () => model.tower(m, { r: 2.1, h: 8, wall, spire: roof, spireH: 5.6 }));
        m.at({ x: 7, z: 2 }, () => model.tower(m, { r: 2.2, h: 9.6, wall, spire: roof, spireH: 6 }));
        model.wall(m, [-7, 3.4], [7, 3.4], 4.8, wall, { thick: 1.3 });
        model.wall(m, [7, 1], [0, -3], 4.8, wall); model.wall(m, [0, -3], [-7, 1], 4.8, wall);
    }, { ry: -0.18, s: 1.05 });
    const crossing = lane.filter(([x, z]) => field.waterAt(x, z) < 2.4).map(([x, z]) => ({ x, z, y: Math.max(field.heightAt(x, z), 2.4) }));
    if (crossing.length > 2) { model.stoneBridge(m, crossing); crossing.forEach((p) => solid.push({ x: p.x, z: p.z, r: 3 })); }
    if (!white) m.at({ x: 46, y: 0.05, z: 9, ry: 0.5, s: 1.3 }, () => model.rowboat(m));
    if (look.key === 'october') [[-19, 21, 1.5], [-16.8, 22, 1], [58, 21, 1.3]].forEach(([x, z, r], i) => stand(x, z, 1.4, () => prop.pumpkin(m, r, { lit: i % 2 === 0 })));
    if (look.key === 'december') stand(-33, 21, 2.4, () => prop.festiveFir(m, 9.5));
    if (look.key === 'january' || look.key === 'february') stand(-33, 21, 1.6, () => prop.snowman(m, '#3f7fc8'), { ry: 0.3, s: 1.35 });
    if (look.key === 'september' || look.key === 'summer') [[-34, 20], [-31.5, 21.5], [54, 21]].forEach(([x, z], i) => stand(x, z, 1.6, () => model.hayBale(m), { ry: 0.4 + i, s: 1.4 }));
    lampsAlong(m, field, lane, solid);
    const hides = (x, z) => HOUSES.some(([hx, hz]) => z > hz && z - hz < 14 && Math.abs(x - hx) < 6.5) || (Math.abs(x - KEEP.x) < 14 && z > KEEP.z && z < -8)
        || (Math.abs(x - MILL.x) < 9 && z > MILL.z && z < 18) || (z > 33 && x > -52 && x < 60);
    const beds = plantLand({ look, field, solid, squares, hides, sides: (x) => Math.max(smooth(-46, -66, x), smooth(84, 104, x)) });
    return planOf({ look, field, maps, ground, m, beds });
}

/** A few tall trees, close enough to touch, that drift past in front as the camera leaves the village. Nothing but air behind them. */
export function grovePlan(month) {
    const look = { ...lookOf(month) }; if (look.snow > 0.8) look.snow = 1;
    const rand = seeded(77); const beds = new Map(); const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const put = (name, x, y, z, s, hex) => { if (!beds.has(name)) beds.set(name, []); beds.get(name).push(x, y, z, s, rand() * 6.283, ...rgb(hex)); };
    const fir = (i) => shade(look.fir[i % look.fir.length], 0.82);
    [[-13.6, 178, 0, 3.1], [-8.4, 175.6, 5, 3], [0.4, 178.6, -3, 3.5], [6.6, 174.5, 6, 3], [13.4, 177, 1, 3]].forEach(([x, y, z, s], i) => put(`fir${i % 2}`, x, y, z, s, fir(i)));
    // Leaves of the month between the firs; in the bare months a naked crown.
    const bare = (look.bare || 0) > 0.3;
    [[-4.4, 176.4, 7, 2.5], [9.8, 178, -2, 2.6]].forEach(([x, y, z, s], i) => (bare ? put('bare', x, y, z, s, look.snow > 0.5 ? '#d0c8cf' : '#c89c7c') : put(`leafy${i}`, x, y, z, s, shade(look.leafy[i % look.leafy.length], 0.86))));
    return { look, meshes: [new Mesh(8)], plants: [...beds].map(([name, list]) => ({ name, mesh: modelMesh(name), instances: new Float32Array(list) })), lamps: [], anchors: [] };
}
