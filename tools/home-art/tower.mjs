/**
 * The projector's clock tower: castle stone, a tiled spire, two turrets, lanterns and climbing
 * leaves, modelled with the same kit and lit by the same sun as the land it stands on (realm.mjs).
 * The time, the dial and the class's banner are the app's own and hang on it, so every ledge and
 * niche is placed in the wallpaper's own measure: `c` is one hundredth of the tower's width
 * (1cqw in styles/wallpaper_tower.css), counted down from the top of the roof window. Pure.
 */
import { MAT, Mesh, seeded, shade } from '../../features/questWorld/land/meshKit.mjs';
import { modelMesh } from '../../features/questWorld/land/landPlan.mjs';
import { lookOf } from '../../features/questWorld/monthLook.mjs';
import { frosted } from './valley.mjs';

const C = 0.25; // one c in model units
const TOP = 100;
const Y = (c) => TOP - c * C;
const STONE = '#ecd9b4'; const PALE = '#f8ecd2'; const GILT = '#f2bd4a'; const OAK = '#a9713f';
const FRONT = 4.6; // the wall's face

/** The picture's window: 128c wide, from 19c above the roof window to 236c below its top. */
export const TOWER_VIEW = (() => {
    const w = 128 * C; const h = 255 * C; const far = 250; const mid = Y(-19 + 127.5);
    return { eye: [0, mid, FRONT + far], forward: [0, 0, -1], fov: (Math.atan(h / 2 / far) * 360) / Math.PI, width: 960, height: Math.round((960 * h) / w), sprite: true, shadow: 4096, sun: { centre: [0, mid, 0], w: 60, h: 74 } };
})();

/** A ring of stone (or gold) standing out from the wall, `from`..`to` in degrees, squashed by `ry`. */
function ring(m, { r0, r1, z0, z1, from = 0, to = 360, sy = 1, steps = 48, hex, mat = MAT.STONE, every = 0 }) {
    const at = (r, a, z) => [Math.cos(a) * r, Math.sin(a) * r * sy, z];
    for (let i = 0; i < steps; i += 1) {
        const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180; const b = ((from + ((to - from) * (i + 1)) / steps) * Math.PI) / 180;
        const tone = every ? shade(hex, Math.floor(i / every) % 2 ? 1 : 0.9) : hex; const u = i * 0.6;
        const mid = (r0 + r1) / 2; const lip = z1 - Math.min(0.2, (z1 - z0) * 0.28);
        m.face([at(r0, a, lip), at(mid, a, z1), at(mid, b, z1), at(r0, b, lip)], tone, mat, [[u, 0], [u, 1], [u + 0.6, 1], [u + 0.6, 0]]);
        m.face([at(mid, a, z1), at(r1, a, lip), at(r1, b, lip), at(mid, b, z1)], tone, mat, [[u, 1], [u, 2], [u + 0.6, 2], [u + 0.6, 1]]);
        m.face([at(r1, a, lip), at(r1, a, z0), at(r1, b, z0), at(r1, b, lip)], shade(tone, 0.94), mat, [[u, 0], [u, 1], [u + 0.6, 1], [u + 0.6, 0]]);
        m.face([at(r0, a, z0), at(r0, a, lip), at(r0, b, lip), at(r0, b, z0)], shade(tone, 0.86), mat, [[u, 0], [u, 1], [u + 0.6, 1], [u + 0.6, 0]]);
    }
}

/** A flat pane of any rounded shape, its points counted anticlockwise. */
function plate(m, pts, z, hex, mat) {
    const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]); const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const uv = ([x, y]) => [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)];
    for (let i = 1; i < pts.length - 1; i += 1) m.face([pts[0], pts[i], pts[i + 1]].map((p) => [...p, z]), hex, mat, [pts[0], pts[i], pts[i + 1]].map(uv));
}

/** A moulded ledge across the front, `h` c tall, its top at `c`. */
function ledge(m, c, h, w, out, hex = PALE, mat = MAT.STONE) {
    const t = h * C;
    m.at({ y: Y(c) - t, z: 0 }, () => m.box(w * 0.965, t * 0.5, 2 * FRONT + out * 0.9, shade(hex, 0.93), mat));
    m.at({ y: Y(c) - t * 0.52, z: 0 }, () => m.box(w, t * 0.52, 2 * FRONT + out * 1.6, hex, mat));
}

export function towerPlan({ snow = false } = {}) {
    const look = { ...lookOf(snow ? 'january' : 'may'), snow: snow ? 1 : 0 };
    const m = new Mesh(120000); const lamps = [];
    const roof = snow ? frosted('#5576ad') : '#5576ad';
    const W = 88 * C;
    // The wall, down past the foot of the picture, with dressed stones at its edges.
    m.at({ y: Y(250) }, () => m.box(W, 250 * C - 33 * C, FRONT * 2, STONE, MAT.STONE));
    for (let i = 0, c = 44; c < 250; i += 1, c += 7.6) [-1, 1].forEach((k) => m.at({ x: k * (W / 2 - (i % 2 ? 0.75 : 1.1)), y: Y(c + 7), z: 0 }, () => m.box(i % 2 ? 1.6 : 2.3, 6.6 * C, FRONT * 2 + 0.34, shade(PALE, i % 3 ? 1 : 0.94), MAT.STONE)));

    // The turrets hug the corners, from corbels beside the time up to their own cones.
    [-1, 1].forEach((k) => m.at({ x: k * (W / 2 + 1.15), z: 2.9, ry: k * 0.42 }, () => {
        const r = 2.35; const foot = Y(74); const head = Y(16);
        m.at({ y: foot - 3 }, () => m.lathe([[0.1, 0], [0.5, 0.35], [0.42, 0.7], [1.2, 1.5], [1.35, 1.9], [r * 0.94, 2.7], [r, 3]], 26, PALE, MAT.STONE));
        m.at({ y: foot }, () => m.lathe([[r, 0], [r * 0.96, (head - foot) * 0.84], [r * 1.16, (head - foot) * 0.93], [r * 1.18, head - foot]], 26, STONE, MAT.STONE, { cap: true }));
        m.at({ y: foot + (head - foot) * 0.8 }, () => m.lathe([[r * 0.98, 0], [r * 1.08, 0.1], [r * 1.08, 0.36], [r * 0.98, 0.46]], 26, GILT, MAT.METAL));
        m.at({ y: head }, () => {
            m.lathe([[r * 1.5, -0.4], [r * 1.36, 0.14], [r * 0.92, 2.1], [r * 0.5, 4.5], [r * 0.17, 6.9], [0, 7.7]], 26, roof, MAT.TILES);
            m.at({ y: 7.2 }, () => m.lathe([[0.12, 0], [0.42, 0.4], [0.14, 0.8], [0.08, 1.7], [0, 1.9]], 12, GILT, MAT.METAL));
        });
        // A lit window in each turret.
        m.at({ y: foot + (head - foot) * 0.36, z: r * 0.985 }, () => {
            const w = 0.62; const h = 2.1; const pts = [[-w, 0], [w, 0]]; for (let i = 0; i <= 10; i += 1) { const a = (i / 10) * Math.PI; pts.push([Math.cos(a) * w, h + Math.sin(a) * w]); }
            plate(m, pts, 0.09, '#5f7fa0', MAT.WINDOW);
            m.at({ y: h, z: 0 }, () => ring(m, { r0: w, r1: w + 0.32, z0: -0.4, z1: 0.24, from: 0, to: 180, steps: 14, hex: PALE }));
            [-1, 1].forEach((s) => m.at({ x: s * (w + 0.16), z: -0.1 }, () => m.box(0.32, h, 0.6, PALE, MAT.STONE)));
            m.at({ y: -0.3, z: 0.1 }, () => m.box(w * 2 + 1, 0.3, 0.8, PALE, MAT.STONE));
        });
    }));

    // The great spire behind the window onto the sky.
    m.at({ y: Y(30), z: -5.6 }, () => {
        const R = 9.4; const H = 11.4;
        m.lathe([[R, 0], [R * 0.8, H * 0.2], [R * 0.5, H * 0.48], [R * 0.2, H * 0.8], [0.12, H]], 8, roof, MAT.TILES, { flat: true, phase: Math.PI / 8 });
        m.at({ y: H - 0.5 }, () => m.lathe([[0.2, 0], [0.62, 0.5], [0.2, 1], [0.1, 1.5], [0.32, 1.8], [0, 2.3]], 14, GILT, MAT.METAL));
    });
    // The window: an arch of cut stones in a gilt line, a hood over it. Its opening is left for the live sky.
    const rx = 34.3 * C; const sy = 19.5 / 34.3;
    m.at({ y: Y(31.4) }, () => {
        ring(m, { r0: rx * 0.985, r1: rx + 0.42, z0: FRONT - 1, z1: FRONT + 0.75, from: 0, to: 180, sy, steps: 56, hex: GILT, mat: MAT.METAL });
        ring(m, { r0: rx + 0.42, r1: rx + 1.65, z0: -3, z1: FRONT + 0.55, from: 0, to: 180, sy: sy + 0.05, steps: 57, hex: PALE, every: 3 });
        [-1, 1].forEach((k) => m.at({ x: k * (rx + 1), y: -2.8 * C, z: FRONT - 0.4 }, () => m.box(1.5, 2.9 * C, 1.9, PALE, MAT.STONE)));
        const pts = [[-rx, -2.4 * C]]; for (let i = 24; i >= 0; i -= 1) { const a = (i / 24) * Math.PI; pts.push([Math.cos(a) * rx, Math.sin(a) * rx * sy]); } pts.push([rx, -2.4 * C]);
        plate(m, pts.reverse(), FRONT - 0.9, '#7fb4e0', MAT.PLAIN);
        m.at({ y: rx * (sy + 0.05) + 0.7, z: FRONT + 0.1 }, () => { m.box(1.9, 2, 1.6, PALE, MAT.STONE, { taper: 1.25 }); m.at({ y: 0.95, z: 0.95 }, () => m.ball(8, 12, () => 0.5, GILT, MAT.METAL)); });
    });
    // The sill: an oak beam in gilt bands, where sunrise and sunset are written.
    m.at({ y: Y(41.4) }, () => m.box(W + 1.6, 7.4 * C, FRONT * 2 + 1.5, OAK, MAT.WOOD));
    [34, 40.6].forEach((c) => m.at({ y: Y(c + 0.8) }, () => m.box(W + 1.9, 0.9 * C, FRONT * 2 + 1.75, GILT, MAT.METAL)));
    // Under the time: a ledge on carved brackets.
    ledge(m, 84.6, 4, W + 1.2, 0.8);
    [-34, -20, 20, 34].forEach((x) => m.at({ x: x * C, y: Y(92.4), z: FRONT }, () => m.box(1, 4 * C, 1.1, PALE, MAT.STONE, { taper: 1.5 })));
    // A shallow bay between slim columns carries the dial and the banner.
    [-1, 1].forEach((k) => m.at({ x: k * 31.5 * C, y: Y(181), z: FRONT + 0.1 }, () => {
        m.lathe([[0.62, 0], [0.62, 0.5], [0.4, 0.8], [0.38, 20.6], [0.62, 21], [0.62, 21.6]], 14, PALE, MAT.STONE);
        [0.62, 20.9].forEach((y) => m.at({ y }, () => m.lathe([[0.44, 0], [0.56, 0.1], [0.56, 0.24], [0.44, 0.34]], 14, GILT, MAT.METAL)));
    }));
    // The dial's round niche.
    m.at({ y: Y(110) }, () => {
        ring(m, { r0: 22 * C, r1: 26.6 * C, z0: FRONT - 0.4, z1: FRONT + 0.85, steps: 60, hex: PALE, every: 3 });
        ring(m, { r0: 21 * C, r1: 22.6 * C, z0: FRONT - 0.4, z1: FRONT + 0.7, steps: 60, hex: GILT, mat: MAT.METAL });
        [0, 90, 180, 270].forEach((d) => { const a = (d * Math.PI) / 180; m.at({ x: Math.cos(a) * 24.5 * C, y: Math.sin(a) * 24.5 * C, z: FRONT + 0.75 }, () => m.ball(7, 12, () => 0.46, GILT, MAT.METAL)); });
    });
    // Lanterns on iron arms either side of the dial.
    [-1, 1].forEach((k) => m.at({ x: k * 37.5 * C, y: Y(117), z: FRONT + 1.2 }, () => {
        const iron = '#7a5a3a';
        m.beam([0, 3.1, -1.4], [0, 3.3, 0], 0.2, iron, MAT.METAL); m.beam([0, 2.1, -1.4], [0, 3.2, -0.2], 0.14, iron, MAT.METAL); m.beam([0, 2.5, 0], [0, 3.3, 0], 0.12, iron, MAT.METAL);
        m.lathe([[0.42, 0], [0.62, 0.12], [0.62, 0.3]], 6, GILT, MAT.METAL, { flat: true });
        m.at({ y: 0.3 }, () => m.lathe([[0.5, 0], [0.62, 1.5]], 6, '#ffce73', MAT.LAMP, { flat: true }));
        m.at({ y: 1.8 }, () => m.lathe([[0.84, 0], [0.42, 0.45], [0.12, 0.8], [0, 0.95]], 6, GILT, MAT.METAL, { flat: true }));
        m.anchor('lamp', 0, 1, 0.9);
    }));
    // Below the banner: a ledge, lit windows and another ledge, down to the meadow.
    ledge(m, 181, 4.5, W + 1.2, 0.8);
    [-22, 22].forEach((x) => m.at({ x: x * C, y: Y(219), z: FRONT }, () => {
        const w = 1.5; const h = 4.4; const pts = [[-w, 0], [w, 0]]; for (let i = 0; i <= 12; i += 1) { const a = (i / 12) * Math.PI; pts.push([Math.cos(a) * w, h + Math.sin(a) * w]); }
        plate(m, pts, 0.06, '#5f7fa0', MAT.WINDOW);
        m.at({ y: h }, () => ring(m, { r0: w, r1: w + 0.6, z0: -0.2, z1: 0.5, from: 0, to: 180, steps: 18, hex: PALE, every: 2 }));
        [-1, 1].forEach((s) => m.at({ x: s * (w + 0.3), z: 0.1 }, () => m.box(0.6, h, 0.6, PALE, MAT.STONE)));
        m.at({ y: -0.5, z: 0.3 }, () => m.box(w * 2 + 2, 0.5, 1.1, PALE, MAT.STONE));
    }));

    // Climbing leaves: up both edges, thinning out towards the top, with roses among them in the green months.
    const rand = seeded(31); const beds = new Map();
    const put = (name, x, y, z, s, hex) => { if (!beds.has(name)) beds.set(name, []); beds.get(name).push(x, y, z, s, rand() * 6.283, ...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)); };
    for (let i = 0; i < 300; i += 1) {
        const c = 236 - rand() ** 1.35 * 122; const k = rand() < 0.62 ? 1 : -1; const reach = (k > 0 ? 9 : 6) * ((c - 100) / 130) + 2;
        const x = k * (W / 2 + 0.2 - rand() * reach * C * 1.5);
        put('bush', x, Y(c) - 0.6, FRONT + 0.1 + rand() * 0.3, 0.5 + rand() * 0.5, shade(['#5f9a45', '#74ad4e', '#4c8740'][i % 3], 0.9 + rand() * 0.2));
        if (!snow && i % 4 === 0) m.at({ x: x + (rand() - 0.5), y: Y(c) + rand() * 0.4, z: FRONT + 1 + rand() * 0.3 }, () => m.ball(5, 8, () => 0.22, ['#ff8fa8', '#ffd1dc', '#f7647f'][(i / 4) % 3], MAT.PLAIN));
    }
    m.anchors.filter((a) => a.name === 'lamp').forEach((a) => lamps.push(a.at));
    return { look, meshes: [m], plants: [...beds].map(([name, list]) => ({ name, mesh: modelMesh(name), instances: new Float32Array(list) })), lamps, anchors: [] };
}
