/**
 * The buildings and growing things of the Quest World, modelled in code with
 * meshKit.mjs: timbered cottages, windmills, the mountain fortress, the Golden
 * Citadel, bridges, the market, the crystal isle, trees and rocks. Pure.
 */

import { MAT, Mesh, seeded, shade } from './meshKit.mjs';
import { fbm, ridged } from './landform.mjs';

const TIMBER = '#6b4326';
const PLASTER = '#f3e3c3';
const STONE = '#b9b0a2';
const PLANKS = ['#a9743f', '#94622f', '#b5814a'];

const pane = (m, w, h, z = 0.05) => m.face([[-w / 2, 0, z], [w / 2, 0, z], [w / 2, h, z], [-w / 2, h, z]], '#5f7fa0', MAT.WINDOW, [[0, 0], [1, 0], [1, 1], [0, 1]]);

const windowAt = (m, x, y, z, w = 0.75, h = 1, { shutters = null, box = null } = {}) => {
    m.at({ x, y, z }, () => {
        const t = 0.13;
        pane(m, w, h);
        m.at({ y: -t, z: 0.05 }, () => m.box(w + t * 2.4, t, 0.24, TIMBER, MAT.WOOD));
        m.at({ y: h, z: 0.05 }, () => m.box(w + t * 2, t, 0.2, TIMBER, MAT.WOOD));
        [-1, 1].forEach((k) => {
            m.at({ x: k * (w / 2 + t / 2), z: 0.05 }, () => m.box(t, h, 0.18, TIMBER, MAT.WOOD));
            if (shutters) m.at({ x: k * (w / 2 + 0.34), z: 0.08 }, () => m.box(0.38, h, 0.09, shutters, MAT.WOOD));
        });
        if (!box) return;
        m.at({ y: -0.42, z: 0.22 }, () => m.box(w + 0.4, 0.3, 0.36, '#7a4a28', MAT.WOOD));
        const rand = seeded(Math.round((x + 9) * 71 + y * 13));
        for (let i = 0; i < 9; i += 1) {
            m.at({ x: (rand() - 0.5) * (w + 0.3), y: -0.1 + rand() * 0.12, z: 0.2 + rand() * 0.22 }, () => m.ball(3, 5, () => 0.16, box[i % box.length], MAT.PLAIN));
        }
    });
};

/** A timber-framed cottage with an overhanging upper floor and a steep tiled roof. */
export function cottage(m, { w = 6.4, d = 5, roof = '#a4502f', walls = PLASTER, shutters = '#4f7c6a', flowers = ['#e8536a', '#ffd35c', '#f58fb0'], chimney = 1, wing = false, name = '', tall = 2.7 } = {}) {
    const dark = shade(TIMBER, 0.8);
    m.box(w + 0.3, 0.7, d + 0.3, STONE, MAT.STONE);
    m.at({ y: 0.6 }, () => m.box(w, 2.2, d, walls, MAT.PLASTER));
    const y1 = 2.7;
    const over = 0.42;
    const W = w + over * 2;
    const D = d + over * 2;
    // The jettied upper floor on its beam ends.
    m.at({ y: y1 }, () => m.box(W, tall, D, walls, MAT.PLASTER));
    m.at({ y: y1 - 0.24 }, () => m.box(W + 0.12, 0.34, D + 0.12, TIMBER, MAT.WOOD));
    for (let i = 0; i <= 5; i += 1) m.at({ x: -w / 2 + (w * i) / 5, y: y1 - 0.42, z: d / 2 + over * 0.6 }, () => m.box(0.24, 0.24, over + 0.6, dark, MAT.WOOD));
    const roofY = y1 + tall;
    const rise = D * 0.72;
    const T = 0.24;
    // Framing on all four sides; the last two are the gable ends.
    [[W, D / 2, 0], [W, D / 2, Math.PI], [D, W / 2, Math.PI / 2], [D, W / 2, -Math.PI / 2]].forEach(([len, out, ry], side) => {
        m.at({ y: y1, ry }, () => {
            const z = out + 0.02;
            const posts = side < 2 ? 5 : 4;
            const bay = (len - T) / (posts - 1);
            for (let i = 0; i < posts; i += 1) m.beam([-len / 2 + T / 2 + bay * i, 0, z], [-len / 2 + T / 2 + bay * i, tall, z], T, TIMBER);
            m.beam([-len / 2, tall * 0.52, z], [len / 2, tall * 0.52, z], T * 0.8, TIMBER);
            m.beam([-len / 2, tall - 0.1, z], [len / 2, tall - 0.1, z], T, TIMBER);
            [-1, 1].forEach((k) => m.beam([k * (len / 2 - 0.1), 0.1, z], [k * (len / 2 - bay), tall * 0.5, z], T * 0.75, TIMBER));
            const panes = { shutters, box: flowers };
            if (side >= 2) {
                const g = len / 2;
                m.face([[-g, tall, out], [g, tall, out], [0, tall + rise, out]], walls, MAT.PLASTER, [[0, 0], [len, 0], [len / 2, rise]]);
                m.beam([0, tall, z], [0, tall + rise - 0.3, z], T, TIMBER);
                m.beam([-g * 0.55, tall + rise * 0.42, z], [g * 0.55, tall + rise * 0.42, z], T * 0.85, TIMBER);
                [-1, 1].forEach((k) => m.beam([k * g * 0.5, tall, z], [k * 0.1, tall + rise * 0.4, z], T * 0.7, TIMBER));
                windowAt(m, 0, tall * 0.42, out + 0.04, 0.9, 1.05, panes);
            } else {
                [-1, 1].forEach((k) => windowAt(m, k * bay, tall * 0.42, out + 0.04, 0.8, 1.05, panes));
            }
        });
    });
    // Ground floor: a door with its step and lamp, windows either side.
    m.at({ y: 0.1, z: d / 2 }, () => {
        m.at({ y: 0.4 }, () => m.box(1.35, 2, 0.22, dark, MAT.WOOD));
        m.at({ y: 0.4, z: 0.08 }, () => m.box(1.05, 1.8, 0.2, '#8a5a30', MAT.WOOD));
        m.at({ z: 0.55 }, () => m.box(1.9, 0.42, 0.9, STONE, MAT.STONE));
        m.at({ x: 0.95, y: 1.9, z: 0.3 }, () => { m.box(0.24, 0.34, 0.24, '#ffce73', MAT.LAMP); m.anchor('lamp', 0, 0.2, 0.5); });
        [-1, 1].forEach((k) => windowAt(m, k * w * 0.33, 1.15, 0, 0.8, 0.95, { shutters }));
    });
    [-1, 1].forEach((k) => m.at({ ry: (k * Math.PI) / 2 }, () => windowAt(m, 0, 1.2, w / 2, 0.9, 0.95, { shutters })));
    m.at({ y: roofY }, () => {
        m.gable(W, rise, D, 0.62, 0.34, roof, MAT.TILES, dark);
        for (let i = 0; i < 9; i += 1) m.at({ x: -W / 2 - 0.4 + ((W + 0.8) * i) / 8, y: rise + 0.22 }, () => m.box((W + 0.8) / 8.2, 0.24 + (i % 3) * 0.03, 0.42, shade(roof, 0.86), MAT.TILES));
        if (chimney) {
            m.at({ x: chimney * W * 0.26, y: rise * 0.25, z: -D * 0.16 }, () => {
                const h = rise * 0.95;
                m.box(1.05, h, 1.05, STONE, MAT.STONE);
                m.at({ y: h }, () => m.box(1.35, 0.26, 1.35, shade(STONE, 0.9), MAT.STONE));
                m.at({ y: h + 0.26 }, () => m.lathe([[0.3, 0], [0.24, 0.55]], 8, '#b5603a', MAT.PLAIN));
                m.anchor(`chimney:${name}`, 0, h + 0.85, 0);
            });
        }
        // A dormer on the front slope.
        m.at({ x: -W * 0.16 * (chimney || 1), y: rise * 0.18, z: D * 0.27 }, () => {
            m.box(1.5, 1.35, 1.7, walls, MAT.PLASTER);
            windowAt(m, 0, 0.35, 0.86, 0.75, 0.8);
            m.at({ y: 1.35, ry: Math.PI / 2 }, () => m.gable(1.8, 0.95, 1.5, 0.24, 0.18, roof, MAT.TILES, dark));
            m.face([[-0.75, 1.35, 0.85], [0.75, 1.35, 0.85], [0, 2.3, 0.85]], walls, MAT.PLASTER);
        });
    });
    if (wing) {
        m.at({ x: w / 2 + 1.4, z: 0.4 }, () => {
            const D2 = d * 0.72;
            m.box(3, 2.5, D2, walls, MAT.PLASTER);
            m.at({ z: D2 / 2 }, () => windowAt(m, 0.1, 1, 0, 0.9, 0.9, { shutters, box: flowers }));
            m.at({ y: 2.5 }, () => {
                m.gable(3, 1.9, D2, 0.4, 0.28, shade(roof, 0.92), MAT.TILES, dark);
                m.at({ x: 1.5, ry: Math.PI / 2 }, () => m.face([[-D2 / 2, 0, 0], [D2 / 2, 0, 0], [0, 1.9, 0]], walls, MAT.PLASTER));
            });
        });
    }
}

/** A tower windmill; the sails themselves turn in the scene (worldArt.mjs). */
export function windmill(m, { name }) {
    m.lathe([[3.3, 0], [3.1, 0.9]], 10, STONE, MAT.STONE, { flat: true });
    m.at({ y: 0.9 }, () => {
        const ringAt = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
        m.lathe([[2.95, 0], [2.1, 7.4]], 10, '#efdcb6', MAT.PLASTER, { flat: true });
        for (let i = 0; i < 10; i += 1) {
            const a = (i / 10) * Math.PI * 2;
            m.beam(ringAt(a, 2.98, 0), ringAt(a, 2.13, 7.4), 0.24, TIMBER);
        }
        [2.5, 5].forEach((y) => m.at({ y }, () => {
            const r = 2.97 - (y / 7.4) * 0.85;
            m.lathe([[r, 0], [r + 0.1, 0.03], [r + 0.1, 0.22], [r - 0.03, 0.25]], 10, TIMBER, MAT.WOOD, { flat: true });
        }));
        // The gallery round the middle.
        m.at({ y: 2.55 }, () => {
            m.lathe([[2.6, 0], [3.7, 0.1], [3.7, 0.28], [2.6, 0.3]], 14, '#8d6037', MAT.WOOD, { flat: true });
            for (let i = 0; i < 14; i += 1) {
                const a = (i / 14) * Math.PI * 2; const b = ((i + 1) / 14) * Math.PI * 2;
                m.beam(ringAt(a, 3.6, 0.2), ringAt(a, 3.6, 1.05), 0.13, TIMBER);
                m.beam(ringAt(a, 3.6, 1.05), ringAt(b, 3.6, 1.05), 0.12, TIMBER);
            }
        });
        m.at({ z: 2.85 }, () => {
            m.box(1.4, 2.1, 0.3, shade(TIMBER, 0.8), MAT.WOOD);
            m.at({ z: 0.1 }, () => m.box(1.05, 1.8, 0.2, '#8a5a30', MAT.WOOD));
            m.anchor('lamp', 1.2, 1.8, 0.8);
        });
        [-0.9, 0, 0.9].forEach((ry) => m.at({ ry }, () => windowAt(m, 0, 4, 2.45, 0.7, 0.95)));
        m.at({ y: 7.4 }, () => {
            m.lathe([[2.45, 0], [2.5, 0.28]], 12, TIMBER, MAT.WOOD);
            m.at({ y: 0.25 }, () => m.lathe([[2.55, 0], [2.2, 0.9], [1.45, 2], [0.55, 2.9], [0, 3.3]], 14, '#a4502f', MAT.TILES));
            m.beam([0, 0.95, 0], [0, 0.95, 3.2], 0.42, shade(TIMBER, 0.8));
            m.anchor(`hub:${name}`, 0, 0.95, 3.3);
        });
    });
}

const crenels = (m, r, hex, count) => {
    for (let i = 0; i < count; i += 1) {
        const a = (i / count) * Math.PI * 2;
        m.at({ x: Math.sin(a) * (r - 0.18), z: Math.cos(a) * (r - 0.18), ry: a }, () => m.box(((Math.PI * 2 * r) / count) * 0.56, 0.7, 0.42, hex, MAT.STONE));
    }
};
/** An arched window on a wall whose face is at depth `r` after turning by `a`. */
const slit = (m, a, r, y, w = 0.42, h = 1.15) => m.at({ ry: a }, () => m.at({ y, z: r }, () => {
    pane(m, w, h, 0.06);
    m.face([[-w / 2, h, 0.06], [w / 2, h, 0.06], [0, h + w * 0.75, 0.06]], '#5f7fa0', MAT.WINDOW, [[0, 0.9], [1, 0.9], [0.5, 1]]);
    m.at({ y: -0.12 }, () => m.box(w + 0.34, 0.14, 0.26, '#d9c79c', MAT.STONE));
}));

/** A round tower with a corbelled head; `spire` puts a tall cone on it, else battlements. */
export function tower(m, { r = 1.8, h = 8, wall: hex = '#e9d3a0', spire = null, spireH = 5, slits = 3, crown = true, name = null, sides = 18 }) {
    const lean = 0.94;
    m.lathe([[r * 1.14, 0], [r * 1.06, h * 0.08], [r, h * 0.13], [r * lean, h * 0.86], [r * 1.16, h * 0.93], [r * 1.18, h]], sides, hex, MAT.STONE, { cap: true });
    m.at({ y: h * 0.85 }, () => m.lathe([[r * lean, 0], [r * lean + 0.12, 0.05], [r * lean + 0.12, 0.2], [r * lean, 0.25]], sides, shade(hex, 0.88), MAT.STONE));
    for (let i = 0; i < slits; i += 1) {
        const y = h * (0.26 + (0.48 * i) / Math.max(1, slits - 1));
        const R = r * (1 - (1 - lean) * (y / h));
        slit(m, -0.5 + (i % 2) * 0.95, R, y);
        slit(m, 1.45 - (i % 2) * 0.4, R, y + 0.4);
        slit(m, -1.5 + (i % 2) * 0.3, R, y + 0.2);
    }
    if (crown) m.at({ y: h }, () => crenels(m, r * 1.18, hex, Math.max(8, Math.round(r * 6))));
    if (!spire) {
        if (name) m.anchor(`flag:${name}`, 0, h + 0.2, 0);
        return;
    }
    const R = crown ? r * 0.98 : r * 1.36;
    if (crown) m.at({ y: h }, () => m.lathe([[r * 0.92, 0], [r * 0.92, 1.1]], sides, hex, MAT.STONE));
    m.at({ y: h + (crown ? 1.05 : 0) }, () => {
        m.lathe([[R * 1.1, -0.16], [R, 0.16], [R * 0.72, spireH * 0.22], [R * 0.4, spireH * 0.55], [R * 0.13, spireH * 0.88], [0, spireH]], sides, spire, MAT.TILES);
        m.at({ y: spireH - 0.35 }, () => m.lathe([[0.1, 0], [0.24, 0.24], [0.08, 0.46], [0.05, 1.15], [0, 1.3]], 8, '#ffd76a', MAT.METAL));
        if (R > 1.7) {
            m.at({ y: spireH * 0.14, z: R * 0.72 }, () => {
                m.box(0.75, 0.9, 0.9, hex, MAT.STONE);
                m.at({ y: 0.18, z: 0.42 }, () => pane(m, 0.36, 0.5));
                m.at({ y: 0.9, ry: Math.PI / 2 }, () => m.gable(0.95, 0.6, 0.75, 0.14, 0.12, spire));
            });
        }
        if (name) m.anchor(`flag:${name}`, 0, spireH + 0.7, 0);
    });
}

/** A battlemented wall from a to b (ground points), `h` tall. */
export function wall(m, a, b, h, hex, { thick = 1.1, merlons = true } = {}) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    m.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) }, () => {
        m.box(len, h, thick, hex, MAT.STONE);
        m.at({ y: h * 0.84 }, () => m.box(len, 0.22, thick + 0.3, shade(hex, 0.88), MAT.STONE));
        if (!merlons) return;
        const n = Math.max(2, Math.round(len / 1.25));
        for (let i = 0; i < n; i += 1) {
            [1, -1].forEach((k) => m.at({ x: -len / 2 + (len * (i + 0.5)) / n, y: h, z: k * (thick / 2 - 0.16) }, () => m.box((len / n) * 0.56, 0.72, 0.34, hex, MAT.STONE)));
        }
    });
}

/** An arched gate with doors, iron bands and lamps, facing +z. */
function gate(m, { w = 3, h = 3.6, hex, door = '#7a4a28', banner = null }) {
    const arch = (r, z, colour, mat) => {
        const pts = [[r, 0]];
        for (let i = 0; i <= 10; i += 1) { const a = (i / 10) * Math.PI; pts.push([Math.cos(a) * r, h - w / 2 + Math.sin(a) * r]); }
        pts.push([-r, 0]);
        for (let i = 1; i < pts.length - 1; i += 1) m.face([[pts[0][0], 0, z], [...pts[i], z], [...pts[i + 1], z]], colour, mat, [pts[0], pts[i], pts[i + 1]]);
    };
    arch(w / 2 + 0.42, 0.03, shade(hex, 0.8), MAT.STONE);
    arch(w / 2, 0.08, door, MAT.WOOD);
    for (let i = -2; i <= 2; i += 1) m.beam([i * w * 0.2, 0, 0.12], [i * w * 0.2, h - Math.abs(i) * 0.35 - 0.2, 0.12], 0.13, shade(door, 0.62));
    [0.28, 0.6].forEach((k) => m.beam([-w * 0.48, h * k, 0.15], [w * 0.48, h * k, 0.15], 0.17, '#4f4740', MAT.METAL));
    [-1, 1].forEach((k) => {
        m.at({ x: k * (w / 2 + 0.95), y: h * 0.52, z: 0.3 }, () => { m.box(0.36, 0.55, 0.36, '#ffce73', MAT.LAMP); m.anchor('lamp', 0, 0.2, 0.9); });
        if (!banner) return;
        m.at({ x: k * (w / 2 + 2.1), y: h * 0.3, z: 0.14 }, () => {
            m.face([[-0.55, 0.55, 0], [0, 0, 0.02], [0.55, 0.55, 0]], banner, MAT.CLOTH);
            m.face([[-0.55, 0.55, 0], [0.55, 0.55, 0], [0.55, 3.4, 0], [-0.55, 3.4, 0]], banner, MAT.CLOTH);
        });
    });
}
const gableEnds = (m, half, rise, out, hex) => [1, -1].forEach((k) => m.at({ ry: (k * Math.PI) / 2 }, () => m.face([[-half, 0, out], [half, 0, out], [0, rise, out]], hex, MAT.STONE, [[0, 0], [half * 2, 0], [half, rise]])));

/** The white fortress on Silver Peaks (its gate opens where the road arrives). */
export function fortress(m) {
    const W = '#dfe6f0';
    const roof = '#4d6f9f';
    const x = 5.2; const zf = 3.4; const zb = -4.4;
    wall(m, [-x, zf], [x, zf], 5, W, { thick: 1.3 });
    wall(m, [x, zb], [-x, zb], 5.6, W);
    wall(m, [-x, zb], [-x, zf], 5.2, W);
    wall(m, [x, zf], [x, zb], 5.2, W);
    [-3.6, -1.4].forEach((k) => m.at({ x: k }, () => slit(m, 0, zf + 0.65, 1.9, 0.4, 1)));
    m.at({ x: 2.9, z: zf }, () => {
        [-2, 2].forEach((k) => m.at({ x: k, z: 0.35 }, () => tower(m, { r: 0.95, h: 6.4, wall: W, slits: 1, sides: 12, spire: roof, spireH: 2.4, crown: false })));
        m.box(3, 6.2, 2, W, MAT.STONE);
        m.at({ z: 1.02 }, () => gate(m, { w: 2, h: 3.2, hex: W, door: '#6b4a34' }));
    });
    m.at({ x: -x, z: zf }, () => tower(m, { r: 1.75, h: 8, wall: W, slits: 2, name: 'silver-west' }));
    m.at({ x: x + 0.7, z: zf - 0.8 }, () => tower(m, { r: 1.6, h: 7.6, wall: W, slits: 2, name: 'silver-east' }));
    [x, -x].forEach((k) => m.at({ x: k, z: zb }, () => tower(m, { r: 1.5, h: 9, wall: W, slits: 2, spire: roof, spireH: 4 })));
    m.at({ x: -1.6, z: -0.8 }, () => {
        m.box(5, 6.2, 3.6, W, MAT.STONE);
        m.at({ y: 6.2 }, () => { m.gable(5, 2.6, 3.6, 0.45, 0.3, roof); gableEnds(m, 1.8, 2.6, 2.5, W); });
        [-1.5, 0, 1.5].forEach((k) => m.at({ x: k }, () => slit(m, 0, 1.8, 3.6, 0.5, 1.2)));
    });
    m.at({ x: 1.6, z: -1.6 }, () => tower(m, { r: 2.05, h: 11.2, wall: W, slits: 3, spire: roof, spireH: 5.6, name: 'silver-keep' }));
}

/** The Golden Citadel: a walled court, stepped keep and a crown of spires. */
export function citadel(m) {
    const W = '#f0cf8b';
    const roof = '#e2682a';
    const c = 9.4; const f = 6.2; const b = -9;
    wall(m, [-c, f], [c, f], 6, W, { thick: 1.5 });
    wall(m, [c, b], [-c, b], 7, W);
    wall(m, [-c, b], [-c, f], 6.4, W);
    wall(m, [c, f], [c, b], 6.4, W);
    [-7, -4.6, -2.2].forEach((k) => m.at({ x: k }, () => slit(m, 0, f + 0.75, 2.4, 0.5, 1.2)));
    m.at({ x: 3.2, z: f + 0.4 }, () => {
        m.box(6.2, 7.6, 3.2, W, MAT.STONE);
        m.at({ y: 7.6 }, () => { m.gable(6.2, 2.7, 3.2, 0.5, 0.32, roof); gableEnds(m, 1.6, 2.7, 3.1, W); });
        m.at({ z: 1.62 }, () => { gate(m, { w: 2.9, h: 4.1, hex: W, banner: '#c8323a' }); [-1.7, 0, 1.7].forEach((k) => m.at({ x: k }, () => slit(m, 0, 0, 5.2, 0.55, 1.1))); });
        [-3.4, 3.4].forEach((k, i) => m.at({ x: k, z: 0.9 }, () => tower(m, { r: 1.3, h: 9, wall: W, slits: 2, spire: roof, spireH: 4.6, crown: false, sides: 14, name: i ? 'gold-gate' : null })));
    });
    m.at({ x: -c, z: f }, () => tower(m, { r: 2, h: 9.6, wall: W, spire: roof, spireH: 5.4, name: 'gold-sw' }));
    m.at({ x: c + 0.6, z: f - 0.6 }, () => tower(m, { r: 2, h: 10.4, wall: W, spire: roof, spireH: 5.8, name: 'gold-se' }));
    m.at({ x: -c, z: b }, () => tower(m, { r: 1.9, h: 12, wall: W, spire: roof, spireH: 6, name: 'gold-nw' }));
    m.at({ x: c, z: b }, () => tower(m, { r: 1.9, h: 13, wall: W, spire: roof, spireH: 6.4, name: 'gold-ne' }));
    // The keep, in three steps, each with its turrets.
    m.at({ z: -2 }, () => {
        const row = (n, len, z, y, w = 0.7, h = 1.5) => { for (let i = 0; i < n; i += 1) m.at({ x: -len / 2 + (len * i) / (n - 1) }, () => slit(m, 0, z, y, w, h)); };
        m.box(11.4, 11, 9, W, MAT.STONE);
        row(5, 8.6, 4.5, 7.6);
        [1, -1].forEach((k) => m.at({ ry: (k * Math.PI) / 2 }, () => row(4, 6.4, 5.7, 7.4)));
        m.at({ y: 10.2 }, () => m.box(12, 0.5, 9.6, shade(W, 0.9), MAT.STONE));
        wall(m, [-5.7, 4.5], [5.7, 4.5], 11.4, W, { thick: 0.5 });
        [-5.7, 5.7].forEach((x, i) => m.at({ x, z: 4.5 }, () => tower(m, { r: 1.25, h: 14, wall: W, slits: 3, spire: roof, spireH: 5, crown: false, sides: 14, name: i ? 'gold-keep' : null })));
        m.at({ y: 11, z: -0.6 }, () => {
            m.box(7.4, 6, 6, W, MAT.STONE);
            row(3, 4.6, 3, 2.2, 0.8, 1.9);
            m.at({ y: 5.6 }, () => m.box(8, 0.5, 6.6, shade(W, 0.9), MAT.STONE));
            m.at({ y: 6 }, () => m.lathe([[5.3, 0.1], [3.6, 1.7], [2.8, 3]], 4, roof, MAT.TILES, { flat: true, phase: Math.PI / 4 }));
            [[-3.6, 3], [3.6, 3], [3.6, -3]].forEach(([x, z]) => m.at({ x, z }, () => tower(m, { r: 0.8, h: 7.6, wall: W, slits: 1, spire: roof, spireH: 3.6, crown: false, sides: 12 })));
            m.at({ y: 5 }, () => tower(m, { r: 2.3, h: 6.6, wall: W, slits: 2, spire: roof, spireH: 9.6, crown: false, sides: 22, name: 'gold-spire' }));
        });
        // A rose window glows over the court.
        m.at({ y: 4.2, z: 4.56 }, () => {
            for (let i = 0; i < 12; i += 1) {
                const a = (i / 12) * Math.PI * 2; const e = ((i + 1) / 12) * Math.PI * 2;
                m.face([[0, 1.1, 0.04], [Math.cos(a) * 1.1, 1.1 + Math.sin(a) * 1.1, 0.04], [Math.cos(e) * 1.1, 1.1 + Math.sin(e) * 1.1, 0.04]], ['#e8536a', '#5bb6e8', '#ffd35c', '#7fd18a'][i % 4], MAT.WINDOW, [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2]]);
            }
        });
    });
}

/** An arched stone bridge that follows a run of the road line. */
export function stoneBridge(m, line) {
    const hex = '#c9b795';
    const half = 1.75;
    const n = line.length;
    const span = 0.62;
    const ribs = line.map((p, i) => {
        const q = line[Math.min(n - 1, i + 1)]; const o = line[Math.max(0, i - 1)];
        const dx = q.x - o.x; const dz = q.z - o.z; const l = Math.hypot(dx, dz) || 1;
        const k = (i / (n - 1)) * 2 - 1;
        const soffit = Math.abs(k) < span ? -0.4 + Math.sqrt(1 - (k / span) ** 2) * (p.y - 0.4) : -3;
        return { p, nx: -dz / l, nz: dx / l, top: p.y + 0.02, soffit: Math.min(p.y - 0.75, soffit), run: i * 0.8 };
    });
    const at = (d, side, y, extra = 0) => [d.p.x + d.nx * (half + extra) * side, y, d.p.z + d.nz * (half + extra) * side];
    for (let i = 0; i < n - 1; i += 1) {
        const a = ribs[i]; const b = ribs[i + 1];
        m.face([at(a, 1, a.top), at(b, 1, b.top), at(b, -1, b.top), at(a, -1, a.top)], '#d8c39a', MAT.STONE, [[a.run, 0], [b.run, 0], [b.run, 3], [a.run, 3]]);
        m.face([at(a, -1, a.soffit), at(b, -1, b.soffit), at(b, 1, b.soffit), at(a, 1, a.soffit)], shade(hex, 0.7), MAT.STONE);
        [1, -1].forEach((s) => {
            const wind = (list) => (s > 0 ? list : [...list].reverse());
            m.face(wind([at(a, s, a.soffit), at(b, s, b.soffit), at(b, s, b.top + 0.1), at(a, s, a.top + 0.1)]), hex, MAT.STONE, wind([[a.run, a.soffit], [b.run, b.soffit], [b.run, b.top], [a.run, a.top]]));
            const lo = [at(a, s, a.top), at(b, s, b.top), at(b, s, b.top + 0.72), at(a, s, a.top + 0.72)];
            const out = [at(a, s, a.top - 0.1, 0.3), at(b, s, b.top - 0.1, 0.3), at(b, s, b.top + 0.72, 0.3), at(a, s, a.top + 0.72, 0.3)];
            m.face(wind([lo[3], lo[2], lo[1], lo[0]]), hex, MAT.STONE, wind([[a.run, 1], [b.run, 1], [b.run, 0], [a.run, 0]]));
            m.face(wind(out), hex, MAT.STONE, wind([[a.run, 0], [b.run, 0], [b.run, 0.8], [a.run, 0.8]]));
            m.face(wind([out[3], out[2], lo[2], lo[3]]), shade(hex, 1.08), MAT.STONE);
        });
    }
}

/** A humped plank bridge along the road line. */
export function plankBridge(m, line) {
    const half = 1.65;
    const last = line.length - 1;
    line.forEach((p, i) => {
        const q = line[Math.min(last, i + 1)]; const o = line[Math.max(0, i - 1)];
        const step = Math.hypot(q.x - o.x, q.z - o.z) / (i === 0 || i === last ? 1 : 2);
        const k = (i / last) * 2 - 1;
        m.at({ x: p.x, y: p.y + 0.3 + (1 - k * k) * 0.55, z: p.z, ry: Math.atan2(-(q.z - o.z), q.x - o.x) }, () => {
            [-0.25, 0.25].forEach((dx, j) => m.at({ x: dx * step, y: ((i + j) % 2) * 0.03 }, () => m.box(step * 0.46, 0.2, half * 2 + ((i + j) % 3) * 0.14, PLANKS[(i * 2 + j) % 3], MAT.WOOD, { bottom: true })));
            [-1, 1].forEach((s) => {
                m.at({ z: s * half, y: -0.3 }, () => m.box(step * 1.1, 0.34, 0.3, TIMBER, MAT.WOOD, { bottom: true }));
                if (i % 3 === 0) m.at({ z: s * half }, () => m.box(0.24, 1.3, 0.24, TIMBER, MAT.WOOD));
                m.at({ z: s * half, y: 1 }, () => m.box(step * 1.12, 0.2, 0.22, '#8d5b2f', MAT.WOOD));
                if (i % 4 === 1) m.at({ z: s * half, y: -3 }, () => m.box(0.36, 3, 0.36, shade(TIMBER, 0.7), MAT.WOOD));
            });
        });
    });
}

export function stall(m, { cloth = '#d8433b', goods = ['#e2562f', '#f2b134', '#7db24a'], seed = 3 } = {}) {
    [[-1.5, -1], [1.5, -1], [-1.5, 1], [1.5, 1]].forEach(([x, z]) => m.at({ x, z }, () => m.box(0.16, z > 0 ? 2.2 : 2.7, 0.16, TIMBER, MAT.WOOD)));
    m.at({ y: 0.05, z: 0.55 }, () => m.box(3.2, 1.05, 1.2, '#94622f', MAT.WOOD));
    const rand = seeded(seed);
    for (let i = 0; i < 26; i += 1) m.at({ x: (rand() - 0.5) * 2.8, y: 1.12 + rand() * 0.1, z: 0.15 + rand() * 0.85 }, () => m.ball(3, 5, () => 0.2, goods[Math.floor((i / 26) * goods.length)], MAT.PLAIN));
    for (let i = 0; i < 8; i += 1) {
        const a = -1.95 + (3.9 * i) / 8; const b = -1.95 + (3.9 * (i + 1)) / 8;
        const hex = i % 2 ? '#fff4dc' : cloth;
        m.face([[a, 2.15, 1.6], [b, 2.15, 1.6], [b, 2.95, -1.3], [a, 2.95, -1.3]], hex, MAT.CLOTH);
        m.face([[a, 1.8, 1.62], [b, 1.8, 1.62], [b, 2.16, 1.61], [a, 2.16, 1.61]], hex, MAT.CLOTH);
        m.face([[a, 2.94, -1.3], [b, 2.94, -1.3], [b, 2.14, 1.6], [a, 2.14, 1.6]], shade(hex, 0.7), MAT.CLOTH);
    }
    m.anchor('lamp', 0, 1.9, 1.2);
}

export function fountain(m) {
    const s = '#d7d2c6';
    m.lathe([[2.5, 0], [2.6, 0.25], [2.45, 0.35], [2.45, 0.85], [2.65, 0.95], [2.65, 1.12], [2.2, 1.12], [2.2, 0.7]], 20, s, MAT.STONE);
    m.at({ y: 0.82 }, () => m.lathe([[2.25, 0], [0, 0.02]], 20, '#6fc6e8', MAT.WATER));
    m.lathe([[0.7, 0.6], [0.42, 1.3], [0.36, 2.2], [1.25, 2.55], [1.35, 2.75], [1.1, 2.72]], 14, s, MAT.STONE);
    m.at({ y: 2.7 }, () => m.lathe([[1.15, 0], [0, 0.02]], 14, '#8ad8f2', MAT.WATER));
    m.lathe([[0.28, 2.6], [0.2, 3.4], [0.5, 3.62], [0.3, 3.7], [0.12, 4], [0, 4.15]], 10, s, MAT.STONE);
    m.anchor('fountain', 0, 4, 0);
}

export function fence(m, points, hex = '#8a5d35') {
    for (let i = 0; i < points.length; i += 1) {
        const a = points[i]; const b = points[i + 1];
        m.beam([a[0], a[1] - 0.2, a[2]], [a[0], a[1] + 1.15, a[2]], 0.24, hex);
        if (b) [0.45, 0.9].forEach((y) => m.beam([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], 0.13, shade(hex, 1.1)));
    }
}

export function lampPost(m) {
    const iron = '#4b3a2c';
    m.beam([0, 0, 0], [0, 2.1, 0], 0.17, iron);
    m.beam([0, 2, 0], [0.45, 2.15, 0], 0.12, iron);
    m.at({ x: 0.45, y: 1.55 }, () => {
        m.box(0.32, 0.46, 0.32, '#ffce73', MAT.LAMP);
        m.at({ y: 0.46 }, () => m.lathe([[0.3, 0], [0, 0.26]], 4, iron, MAT.METAL, { flat: true, phase: Math.PI / 4 }));
        m.anchor('lamp', 0, 0.2, 0.2);
    });
}
export function barrel(m) {
    m.lathe([[0.36, 0], [0.46, 0.4], [0.46, 0.65], [0.36, 1.05]], 10, '#9a683a', MAT.WOOD, { cap: true });
    [0.22, 0.8].forEach((y) => m.lathe([[0.45, y], [0.46, y + 0.1]], 10, '#5a5048', MAT.METAL));
}
export function hayBale(m) { m.at({ y: 0.75, rx: Math.PI / 2 }, () => m.lathe([[0, -0.6], [0.78, -0.6], [0.78, 0.6], [0, 0.6]], 14, '#e3b84e', MAT.WHEAT)); }
export function cart(m) {
    m.at({ y: 0.7 }, () => {
        m.box(2.6, 0.7, 1.4, '#9a683a', MAT.WOOD);
        m.at({ y: 0.6, sx: 1.25, sz: 0.75 }, () => m.ball(5, 8, () => 0.9, '#e3b84e', MAT.WHEAT));
    });
    [[-0.7, 0.8], [0.7, 0.8], [-0.7, -0.8], [0.7, -0.8]].forEach(([x, z]) => m.at({ x, z, y: 0.6, rx: Math.PI / 2 }, () => m.lathe([[0, -0.08], [0.6, -0.08], [0.6, 0.08], [0, 0.08]], 12, TIMBER, MAT.WOOD)));
}
export function rowboat(m, hex = '#a2572f') {
    const n = 9;
    const rib = (i) => { const k = (i / n) * 2 - 1; return { x: k * 2.1, w: 0.8 * Math.pow(Math.max(0, 1 - Math.abs(k) ** 2.4), 0.7), lift: k * k * 0.42 }; };
    for (let i = 0; i < n; i += 1) {
        const a = rib(i); const b = rib(i + 1);
        [1, -1].forEach((s) => {
            const f = [[a.x, -0.12, a.w * 0.45 * s], [b.x, -0.12, b.w * 0.45 * s], [b.x, 0.75 + b.lift, b.w * s], [a.x, 0.75 + a.lift, a.w * s]];
            m.face(s > 0 ? f : [...f].reverse(), hex, MAT.WOOD);
            m.face(s > 0 ? [...f].reverse() : f, shade(hex, 0.75), MAT.WOOD);
        });
        m.face([[a.x, 0.12, a.w * 0.6], [b.x, 0.12, b.w * 0.6], [b.x, 0.12, -b.w * 0.6], [a.x, 0.12, -a.w * 0.6]], shade(hex, 0.6), MAT.WOOD);
    }
    [-0.7, 0.5].forEach((x) => m.at({ x, y: 0.5 }, () => m.box(0.34, 0.1, 1.35, shade(hex, 1.25), MAT.WOOD, { bottom: true })));
}
export function jetty(m) {
    for (let i = 0; i < 9; i += 1) m.at({ x: i * 0.62, y: 0.75 }, () => m.box(0.54, 0.16, 1.7 + (i % 3) * 0.12, PLANKS[i % 3], MAT.WOOD, { bottom: true }));
    [0, 2.4, 4.8].forEach((x) => [-0.8, 0.8].forEach((z) => m.at({ x, z, y: -2 }, () => m.box(0.26, 3.4, 0.26, TIMBER, MAT.WOOD))));
}

/** A six-sided crystal, pointed, from its foot. */
export function crystal(m, r, h, hex, turn = {}) {
    m.at(turn, () => m.lathe([[r * 0.72, -0.4], [r, h * 0.16], [r * 0.86, h * 0.72], [0, h]], 6, hex, MAT.CRYSTAL, { flat: true, colours: [shade(hex, 0.72), hex, shade(hex, 1.25)] }));
}
const AMETHYST = ['#a06be8', '#8a55dc', '#c08bff', '#7446c9', '#e29bf2', '#6f8df0'];

/** A floating rock with a grassy top; `r` wide, hanging `deep` below. */
export function floatingRock(m, { r, deep, seed = 1, crystals = 8, grass = '#79b552', rock = ['#7d6d78', '#8b7a83', '#6d5f70'], rim = '#8f7a5c' }) {
    const rings = 16; const sides = 26;
    const radius = (k, a) => {
        const taper = k < 0.12 ? 1 : Math.pow(Math.max(0, 1 - (k - 0.12) / 0.88), 0.72);
        return r * taper * (0.86 + 0.34 * (ridged(Math.sin(a) * 1.6 + seed * 3.1, Math.cos(a) * 1.6 + k * 3.4, 3) - 0.2));
    };
    const P = (i, s) => {
        const k = i / rings; const a = ((s % sides) / sides) * Math.PI * 2; const q = radius(k, a);
        return [Math.sin(a) * q, -k * deep + (i ? fbm(Math.sin(a) * 2 + seed, Math.cos(a) * 2 + k * 6, 2) * 0.7 : 0), Math.cos(a) * q];
    };
    for (let i = 0; i < rings; i += 1) {
        for (let s = 0; s < sides; s += 1) m.face([P(i + 1, s), P(i + 1, s + 1), P(i, s + 1), P(i, s)], i < 1 ? rim : rock[(i * 3 + s) % 3], MAT.ROCK);
    }
    const G = (q, j) => {
        const k = q / 4; const a = ((j % sides) / sides) * Math.PI * 2; const e = radius(0, a) * 1.04;
        return [Math.sin(a) * e * k, 0.55 * (1 - k * k * 0.9) - (q === 4 ? 0.1 : 0), Math.cos(a) * e * k];
    };
    for (let ring = 0; ring < 4; ring += 1) {
        for (let s = 0; s < sides; s += 1) {
            const pts = ring === 0 ? [G(1, s), G(1, s + 1), G(0, s)] : [G(ring + 1, s), G(ring + 1, s + 1), G(ring, s + 1), G(ring, s)];
            m.smoothFace(pts, pts.map(() => [0, 1, 0]), shade(grass, 0.9 + ((s * 7 + ring) % 5) * 0.04), MAT.LEAF);
        }
    }
    const rand = seeded(seed * 97 + 5);
    for (let i = 0; i < crystals; i += 1) {
        const a = (i / crystals) * Math.PI * 2 + rand();
        const k = 0.2 + rand() * 0.55;
        const q = radius(k, a) * 0.86;
        m.at({ x: Math.sin(a) * q, y: -k * deep, z: Math.cos(a) * q, ry: a }, () => crystal(m, 0.28 + rand() * 0.45, 1.6 + rand() * 2.6, AMETHYST[i % 6], { rx: 1.9 + rand() * 0.7 }));
    }
}

/** The Portal's isle; the vortex itself turns in the map (worldMap.js). */
export function portalIsle(m, { grass, ring }) {
    floatingRock(m, { r: 7.4, deep: 10.4, seed: 4, crystals: 15, grass });
    const rand = seeded(77);
    const cluster = (x, z, n, big) => {
        for (let i = 0; i < n; i += 1) {
            m.at({ x: x + (rand() - 0.5) * 2.2, z: z + (rand() - 0.5) * 1.8, y: 0.1 }, () => crystal(m, (0.35 + rand() * 0.5) * big, (1.8 + rand() * 3.4) * big, AMETHYST[Math.floor(rand() * 6)], { rz: (x > 0 ? -1 : 1) * (0.06 + rand() * 0.42), rx: (rand() - 0.6) * 0.4 }));
        }
    };
    [[-5.1, -1.6, 7, 1.15], [5.2, -1.7, 8, 1.35], [-3.4, -4, 5, 1.5], [3.2, -4.2, 6, 1.75], [0, -5, 4, 1.3], [6.1, 1.2, 5, 0.75], [-6.2, 1.1, 5, 0.65]].forEach((c) => cluster(...c));
    m.at({ x: ring.x, z: ring.z }, () => {
        [[3.4, 0.55], [2.9, 0.85], [2.4, 1.15]].forEach(([r, y]) => m.lathe([[r, 0.1], [r, y], [0, y + 0.01]], 22, '#cfc6dc', MAT.STONE));
        m.at({ y: ring.y }, () => {
            const n = 18; const R = ring.r;
            const q = (angle, rad, z) => [Math.sin(angle) * rad, Math.cos(angle) * rad, z];
            for (let i = 0; i < n; i += 1) {
                const a = (i / n) * Math.PI * 2; const b = ((i + 0.93) / n) * Math.PI * 2;
                const key = i % 3 === 0; const o = R * (key ? 1.34 : 1.27); const hex = key ? '#e9dfef' : '#c3b8d4';
                m.face([q(a, o, 0.5), q(b, o, 0.5), q(b, R, 0.5), q(a, R, 0.5)].reverse(), hex, MAT.STONE, [[a * 3, 1], [b * 3, 1], [b * 3, 0], [a * 3, 0]]);
                m.face([q(a, o, 0.5), q(b, o, 0.5), q(b, o, -0.5), q(a, o, -0.5)], hex, MAT.STONE);
                m.face([q(a, R, -0.5), q(b, R, -0.5), q(b, R, 0.5), q(a, R, 0.5)], shade(hex, 0.8), MAT.STONE);
                if (key) m.at({ x: Math.sin((a + b) / 2) * R * 1.17, y: Math.cos((a + b) / 2) * R * 1.17, z: 0.5 }, () => m.ball(4, 8, () => 0.27, '#8fe6ff', MAT.GLOW));
            }
            // The heart of the ring stays softly lit behind the turning vortex.
            for (let i = 0; i < 24; i += 1) m.face([[0, 0, 0], q(((i + 1) / 24) * Math.PI * 2, R, 0), q((i / 24) * Math.PI * 2, R, 0)], '#5a55d8', MAT.GLOW);
        });
    });
}

export function stairStep(m, { w = 3.3, i }) {
    m.at({ y: -0.22 }, () => m.box(w, 0.26, 1.15, i % 2 ? '#e6dcff' : '#d3ecff', MAT.GLOW, { bottom: true }));
    [-1, 1].forEach((k) => m.at({ x: k * w * 0.5, y: -0.05 }, () => m.lathe([[0.16, 0], [0.13, 0.55], [0, 0.85]], 6, '#c9a2ff', MAT.CRYSTAL, { flat: true })));
}

// ── Growing things (one model, planted many times; the planting tints them) ──
const grey = (k) => { const v = Math.max(0, Math.min(255, Math.round(k))); return [v, v, v]; };

/** One leaf standing out of a crown, lit like the crown itself. */
const leafCard = (m, c, n, size, turn, colour) => {
    const cs = Math.cos(turn) * size; const sn = Math.sin(turn) * size;
    const a = Math.abs(n[1]) > 0.94 ? [1, 0, 0] : [n[2], 0, -n[0]];
    const al = Math.hypot(a[0], a[1], a[2]) || 1;
    const ax = [a[0] / al, a[1] / al, a[2] / al];
    const bx = [n[1] * ax[2] - n[2] * ax[1], n[2] * ax[0] - n[0] * ax[2], n[0] * ax[1] - n[1] * ax[0]];
    const p = (u, v, o) => [0, 1, 2].map((k) => c[k] + (ax[k] * cs + bx[k] * sn) * u + (bx[k] * cs - ax[k] * sn) * v + n[k] * o * size);
    const nn = [n[0], n[1] + 0.35, n[2]];
    m.smoothFace([p(-1, 0, 0), p(0, -0.52, 0.22), p(1.05, 0, 0.5), p(0, 0.52, 0.22)], [nn, nn, nn, nn], colour, MAT.LEAF);
};
const onSphere = (rand, low = -1) => {
    const u = low + rand() * (1 - low); const a = rand() * Math.PI * 2; const s = Math.sqrt(Math.max(0, 1 - u * u));
    return [s * Math.sin(a), u, s * Math.cos(a)];
};

/** A round, leafy tree about 5 units tall. */
export function leafyTree(seed = 1) {
    const m = new Mesh(8192);
    const rand = seeded(seed);
    m.lathe([[0.42, -0.4], [0.26, 0.6], [0.2, 1.9], [0.16, 2.6]], 7, '#7a5636', MAT.WOOD);
    const lobes = [[0, 3.3, 0, 1.5]];
    const n = 5 + Math.floor(rand() * 2);
    for (let i = 0; i < n; i += 1) { const a = (i / n) * Math.PI * 2 + rand(); lobes.push([Math.sin(a) * 1.05, 2.5 + rand() * 0.7, Math.cos(a) * 1.05, 0.95 + rand() * 0.35]); }
    lobes.push([(rand() - 0.5) * 0.8, 4.3, (rand() - 0.5) * 0.8, 1.05]);
    lobes.forEach(([x, y, z, r]) => {
        m.at({ x, y, z }, () => m.ball(5, 8, () => r * 0.86, grey(140), MAT.LEAF));
        const count = Math.round(r * r * 52);
        for (let i = 0; i < count; i += 1) {
            const d = onSphere(rand);
            const c = [x + d[0] * r * 0.92, y + d[1] * r * 0.92, z + d[2] * r * 0.92];
            const out = Math.min(1, Math.hypot(c[0], (c[1] - 3) * 0.9, c[2]) / 2.4);
            leafCard(m, c, d, 0.21 + rand() * 0.13, rand() * Math.PI * 2, grey(150 + 100 * out * (0.72 + rand() * 0.28) * (0.8 + 0.2 * d[1])));
        }
    });
    return m;
}

/** A tall fir about 6.5 units tall: tiers of drooping boughs. */
export function firTree(seed = 1) {
    const m = new Mesh(8192);
    const rand = seeded(seed);
    m.lathe([[0.3, -0.5], [0.2, 0.9], [0.05, 5.6]], 6, '#6b4a30', MAT.WOOD);
    const tiers = 9;
    for (let t = 0; t < tiers; t += 1) {
        const k = t / (tiers - 1);
        const y = 0.75 + k * 5.1;
        const r = 1.72 * Math.pow(1 - k, 0.8) + 0.16;
        const boughs = Math.round(11 - k * 5);
        const lean = rand() * 6;
        // A dark skirt so the tier never shows through.
        m.at({ y }, () => m.lathe([[r * 0.74, -0.35], [0.05, r * 0.62 + 0.35]], 9, grey(112), MAT.LEAF));
        for (let b = 0; b < boughs; b += 1) {
            const a = lean + (b / boughs) * Math.PI * 2 + (rand() - 0.5) * 0.25;
            const len = r * (0.88 + rand() * 0.26);
            const dx = Math.sin(a); const dz = Math.cos(a);
            const w = len * 0.36 + 0.12;
            const drop = 0.3 + len * 0.3;
            const P = (u, v, h) => [dx * u + dz * v, y + h, dz * u - dx * v];
            const tip = P(len, 0, -drop); const root = P(0.05, 0, 0.36); const ridge = P(len * 0.55, 0, 0.02);
            const left = P(len * 0.6, -w, -drop * 0.75); const right = P(len * 0.6, w, -drop * 0.75);
            const up = [dx * 0.55, 0.95, dz * 0.55];
            const nl = [up[0] - dz * 0.5, 0.8, up[2] + dx * 0.5]; const nr = [up[0] + dz * 0.5, 0.8, up[2] - dx * 0.5];
            m.smoothFace([root, left, ridge], [up, nl, up], grey(150), MAT.LEAF);
            m.smoothFace([left, tip, ridge], [nl, up, up], grey(210), MAT.LEAF);
            m.smoothFace([root, ridge, right], [up, up, nr], grey(150), MAT.LEAF);
            m.smoothFace([ridge, tip, right], [up, up, nr], grey(250), MAT.LEAF);
            for (let f = -1; f <= 1; f += 1) {
                const v = f * w * 0.62;
                const base = P(len * (0.92 - Math.abs(f) * 0.1), v, -drop * 0.72 - 0.34);
                m.smoothFace([P(len * 0.56, v - w * 0.22, -drop * 0.55), base, P(len * 0.56, v + w * 0.22, -drop * 0.55)], [up, up, up], grey(205), MAT.LEAF);
            }
        }
    }
    return m;
}

export function bush(seed = 1) {
    const m = new Mesh(2048);
    const rand = seeded(seed);
    [[0, 0.45, 0, 0.62], [0.55, 0.34, 0.1, 0.45], [-0.5, 0.36, 0.2, 0.48]].forEach(([x, y, z, r]) => {
        m.at({ x, y, z }, () => m.ball(4, 7, () => r * 0.85, grey(145), MAT.LEAF));
        for (let i = 0; i < 26; i += 1) {
            const d = onSphere(rand, -0.4);
            leafCard(m, [x + d[0] * r * 0.9, y + d[1] * r * 0.9, z + d[2] * r * 0.9], d, 0.2, rand() * 6, grey(165 + rand() * 80));
        }
    });
    return m;
}

/** A tuft of meadow grass, or ears of wheat. */
export function tuft(seed = 1, { wheat = false } = {}) {
    const m = new Mesh(512);
    const rand = seeded(seed);
    const mat = wheat ? MAT.WHEAT : MAT.LEAF;
    for (let i = 0; i < (wheat ? 13 : 9); i += 1) {
        const a = rand() * Math.PI * 2; const r = rand() * (wheat ? 0.42 : 0.24); const lean = 0.16 + rand() * (wheat ? 0.16 : 0.34);
        const x = Math.sin(a) * r; const z = Math.cos(a) * r; const h = (wheat ? 1.1 : 0.55) + rand() * 0.4; const w = wheat ? 0.05 : 0.07;
        const tx = x + Math.sin(a) * lean; const tz = z + Math.cos(a) * lean;
        const up = [Math.sin(a) * 0.3, 1, Math.cos(a) * 0.3];
        const cx = Math.cos(a) * w; const cz = -Math.sin(a) * w;
        m.smoothFace([[x - cx, 0, z - cz], [x + cx, 0, z + cz], [tx, h, tz]], [up, up, up], grey(wheat ? 190 : 165), mat);
        if (!wheat) continue;
        [[0.11, 0], [0, 0.11]].forEach(([ex, ez]) => m.smoothFace([[tx - ex, h - 0.32, tz - ez], [tx + ex, h - 0.32, tz + ez], [tx, h + 0.16, tz]], [up, up, up], grey(255), mat));
    }
    return m;
}
export function flower(seed = 1) {
    const m = new Mesh(512);
    const rand = seeded(seed);
    for (let i = 0; i < 5; i += 1) {
        m.at({ x: (rand() - 0.5) * 0.9, y: 0.35 + rand() * 0.3, z: (rand() - 0.5) * 0.9 }, () => m.ball(3, 6, () => 0.17, grey(255), MAT.PLAIN));
    }
    return m;
}
/** A tree that has dropped its leaves: a trunk forking into fine twigs. */
export function bareTree(seed = 1) {
    const m = new Mesh(8192);
    const rand = seeded(seed);
    const grow = (from, dir, len, thick, depth) => {
        const to = [from[0] + dir[0] * len, from[1] + dir[1] * len, from[2] + dir[2] * len];
        m.beam(from, to, thick, grey(150 + depth * 22), MAT.WOOD);
        if (depth > 3) return;
        const n = depth ? 3 : 4;
        const spin = rand() * 6.28;
        for (let i = 0; i < n; i += 1) {
            const a = spin + (i / n) * 6.28; const out = 0.5 + rand() * 0.35;
            const d = [dir[0] * 0.6 + Math.sin(a) * out, dir[1] * 0.7 + 0.34, dir[2] * 0.6 + Math.cos(a) * out];
            const l = Math.hypot(...d);
            grow(to, d.map((v) => v / l), len * (0.62 + rand() * 0.14), thick * 0.58, depth + 1);
        }
    };
    grow([0, -0.4, 0], [0.04, 1, 0], 2.1, 0.42, 0);
    return m;
}
/** A tulip's cup. */
export function tulip() {
    const m = new Mesh(256);
    m.lathe([[0.05, 0], [0.2, 0.12], [0.22, 0.3], [0.14, 0.48]], 6, grey(255), MAT.PLAIN);
    return m;
}
export function boulder(seed = 1) {
    const m = new Mesh(1024);
    m.ball(6, 9, (d) => 0.72 + 0.5 * (ridged(d[0] * 1.3 + seed * 5, d[2] * 1.3 + d[1] * 1.7, 3) - 0.35), grey(255), MAT.ROCK, { flat: true });
    return m;
}
