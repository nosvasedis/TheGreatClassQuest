/**
 * The Crystal Sky's scenery, modelled in code like the land below it
 * (landModels.mjs): sky isles with groves and crystals, the Moonstep boat, the
 * Star Crown, the Aurora Bridge, the star stones and the Celestial Palace. Pure.
 */

import { MAT, seeded, shade } from './meshKit.mjs';
import { crystal, firTree, floatingRock, leafyTree, tower, tuft } from './landModels.mjs';

const TURF = '#7fcf9f';
const BLOSSOM = ['#f7b3d9', '#cdb4ff', '#ffd0e6'];
const VIOLET = '#a56bf0'; const AZURE = '#58b4f2'; const ROSE = '#f08ac4'; const LILAC = '#c9a2ff';
const GOLD = '#ffc94a';

/** Plants a ready model (grey, to be tinted) at a spot. */
const plant = (m, model, at, hex) => m.at(at, () => {
    const { f, i8, u8, count } = model;
    const tint = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    for (let v = 0; v < count; v += 1) {
        const i = v * 28; const j = i >> 2;
        const wood = u8[i + 19] === MAT.WOOD;
        m.vertex(m.point(f[j], f[j + 1], f[j + 2]), m.turn([i8[i + 12] / 127, i8[i + 13] / 127, i8[i + 14] / 127]), [0, 1, 2].map((k) => u8[i + 16 + k] * (wood ? 1 : tint[k])), u8[i + 19], [f[j + 5], f[j + 6]]);
    }
});
const trees = (m, list) => list.forEach(([kind, x, z, s, hex], i) => plant(m, kind === 'fir' ? firTree(i + 3) : leafyTree(i + 5), { x, y: 0.3, z, s, ry: i * 1.7 }, hex));
const crystals = (m, list) => list.forEach(([x, z, r, h, rz, hex]) => m.at({ x, y: 0.2, z }, () => crystal(m, r, h, hex, { rz })));
const grass = (m, r, seed) => { const rand = seeded(seed); for (let i = 0; i < 40; i += 1) { const a = rand() * 6.28; const d = Math.sqrt(rand()) * r; plant(m, tuft(i % 5), { x: Math.sin(a) * d, y: 0.42, z: Math.cos(a) * d, s: 0.7 }, '#9be0a8'); } };

/** A flat star `r` wide and `deep` thick, lying on the ground (or standing, when turned). */
export function starSlab(m, r, deep, top, side, { q = 0.5, topMat = MAT.PLAIN, sideMat = MAT.PLAIN, peak = 0.25, points = 5 } = {}) {
    const n = points * 2;
    const P = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + Math.PI; const k = i % 2 ? r * q : r; return [Math.sin(a) * k, Math.cos(a) * k]; });
    P.forEach(([x, z], i) => {
        const [u, v] = P[(i + 1) % n];
        m.face([[x, 0, z], [u, 0, v], [0, peak, 0]], i % 2 ? top : shade(top, 0.82), topMat);
        m.face([[x, -deep, z], [u, -deep, v], [u, 0, v], [x, 0, z]], side, sideMat);
    });
}

const westIsle = (m) => {
    floatingRock(m, { r: 7, deep: 8.6, seed: 21, crystals: 12, grass: TURF });
    grass(m, 5.6, 4);
    crystals(m, [[-3.4, -1.6, 1, 6.6, 0.16, VIOLET], [-1.9, -2.6, 1.15, 8.4, 0.03, AZURE], [-4.7, -0.6, 0.7, 4.2, 0.3, LILAC], [-0.4, -2.8, 0.75, 5.4, -0.12, ROSE], [-2.7, 0.3, 0.45, 2.2, 0.1, AZURE]]);
    trees(m, [['leafy', 2.4, -0.8, 1.05, BLOSSOM[0]], ['leafy', 4.5, 0.5, 0.78, BLOSSOM[1]], ['leafy', 1.2, 1.9, 0.62, BLOSSOM[2]], ['fir', 4.2, -2.4, 0.72, '#63b9a4']]);
};
/** An old round temple: columns, a ring of stone and a crystal in its heart. */
const northIsle = (m) => {
    floatingRock(m, { r: 5.4, deep: 7, seed: 34, crystals: 9, grass: TURF });
    grass(m, 4.4, 9);
    m.at({ y: 0.45 }, () => {
        [[3, 0.3], [2.6, 0.6]].forEach(([r, y]) => m.lathe([[r, 0], [r, y], [0, y + 0.01]], 24, '#e9e2f4', MAT.STONE));
        for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2 + 0.2; m.at({ x: Math.sin(a) * 2.2, y: 0.6, z: Math.cos(a) * 2.2 }, () => m.lathe([[0.34, 0], [0.26, 0.2], [0.22, 2.5], [0.34, 2.75]], 9, '#f6f0ff', MAT.PLASTER)); }
        m.at({ y: 3.35 }, () => { m.lathe([[1.9, 0], [2.6, 0], [2.65, 0.35], [2.2, 0.5]], 24, '#f3ecff', MAT.PLASTER); m.lathe([[2.3, 0.45], [2, 1.3], [1.2, 2], [0, 2.35]], 24, '#5a7fe0', MAT.TILES); m.at({ y: 2.2 }, () => m.lathe([[0.2, 0], [0.34, 0.3], [0, 1]], 10, GOLD, MAT.METAL)); });
        m.at({ y: 0.9 }, () => crystal(m, 0.6, 2, '#8feaff'));
    });
    trees(m, [['leafy', -3.6, 1.2, 0.6, BLOSSOM[1]], ['leafy', 3.6, 1.6, 0.55, BLOSSOM[0]]]);
};
const eastIsle = (m) => {
    floatingRock(m, { r: 6, deep: 8, seed: 47, crystals: 11, grass: TURF });
    grass(m, 4.8, 14);
    crystals(m, [[2.2, -1.8, 0.95, 6.8, -0.12, ROSE], [3.6, -0.8, 0.7, 4.6, -0.28, VIOLET], [0.8, -2.4, 0.8, 5.4, 0.06, LILAC]]);
    trees(m, [['fir', -2.2, -1, 0.92, '#57ae9b'], ['fir', -3.7, 0.4, 0.68, '#6cc2ab'], ['fir', -0.9, 0.7, 0.55, '#57ae9b'], ['leafy', 2.6, 1.4, 0.55, BLOSSOM[2]]]);
};
const tinyIsle = (seed, stones, tree) => (m) => {
    floatingRock(m, { r: 3.6, deep: 5.4, seed, crystals: 7, grass: TURF });
    crystals(m, stones);
    trees(m, [tree]);
};
/** Comet's Rest: where a comet settled, in a bowl of tall crystals. */
const cometIsle = (m) => {
    floatingRock(m, { r: 7.4, deep: 8, seed: 58, crystals: 13, grass: TURF });
    grass(m, 6, 23);
    m.at({ y: 0.42 }, () => m.lathe([[3.1, 0], [3, 0.34], [2.3, 0.4], [1.9, 0.1], [0, 0.05]], 26, '#cfc6e8', MAT.STONE));
    m.at({ y: 1.5 }, () => { m.ball(10, 16, () => 1.05, '#d8f8ff', MAT.GLOW); for (let i = 0; i < 9; i += 1) { const a = i * 2.4; const e = Math.sin(i * 1.7) * 0.9; m.at({ ry: a, rx: 1.57 - e }, () => m.at({ y: 0.8 }, () => crystal(m, 0.2, 1.05, '#9fe6ff'))); } });
    crystals(m, [[-4.7, -1.4, 0.8, 5, 0.22, AZURE], [-3.6, -2.8, 0.95, 6.6, 0.1, VIOLET], [4.6, -1.6, 0.85, 5.6, -0.2, LILAC], [3.4, -3, 0.9, 7, -0.08, AZURE], [5.6, 0.4, 0.5, 2.8, -0.35, ROSE], [-5.8, 0.4, 0.5, 2.6, 0.35, ROSE]]);
};

/** The Moonstep: a crescent moon that sails like a boat, a lantern at each horn. */
const moonBoat = (m) => {
    const n = 34; const ring = [];
    for (let i = 0; i <= n; i += 1) {
        const a = -2.08 + (i / n) * 4.16; const thick = 1.55 * Math.cos((a / 2.08) * Math.PI / 2) ** 0.72 + 0.02;
        ring.push({ c: [Math.sin(a) * (5.4 - thick * 0.55), -Math.cos(a) * (5.4 - thick * 0.55)], n: [Math.sin(a), -Math.cos(a)], r: thick });
    }
    const sides = 14;
    for (let i = 0; i < n; i += 1) for (let s = 0; s < sides; s += 1) {
        const q = (k, b) => { const g = ring[k]; const w = Math.cos(b) * g.r; return [g.c[0] + g.n[0] * w, g.c[1] + g.n[1] * w, Math.sin(b) * g.r * 0.62]; };
        const nn = (k, b) => { const g = ring[k]; return [g.n[0] * Math.cos(b), g.n[1] * Math.cos(b), Math.sin(b) * 1.4]; };
        const a = (s / sides) * Math.PI * 2; const b = ((s + 1) / sides) * Math.PI * 2;
        m.smoothFace([q(i, a), q(i + 1, a), q(i + 1, b), q(i, b)], [nn(i, a), nn(i + 1, a), nn(i + 1, b), nn(i, b)], '#ffd35c', MAT.METAL);
    }
    [-1, 1].forEach((k) => {
        const g = ring[k < 0 ? 0 : n]; const x = g.c[0]; const y = g.c[1];
        m.beam([x, y, 0], [x, y - 1, 0], 0.09, '#8a5a1c', MAT.METAL);
        m.at({ x, y: y - 2 }, () => { m.lathe([[0.2, -0.1], [0.46, 0.05], [0.46, 0.16]], 8, GOLD, MAT.METAL); m.lathe([[0.34, 0.15], [0.44, 0.5], [0.34, 0.85]], 8, '#fff0b8', MAT.GLOW); m.lathe([[0.5, 0.85], [0.2, 1.15], [0, 1.3]], 8, GOLD, MAT.METAL); });
    });
    m.at({ y: -1.7, z: 0.4, rx: Math.PI / 2 }, () => starSlab(m, 1.5, 0.35, '#fff6cf', '#f1a72c', { topMat: MAT.GLOW }));
};

/** The Star Crown: a floating crown of gold, a star on every point. */
const starCrown = (m) => {
    m.lathe([[3.1, 0], [3.3, 0.1], [3.3, 0.7], [3.1, 0.8]], 36, GOLD, MAT.METAL);
    const n = 40;
    for (let i = 0; i < n; i += 1) {
        const peak = (k) => 1 + 2.3 * Math.abs(((k / n) * 8 % 1) * 2 - 1) ** 1.4;
        const q = (k, h, r) => { const a = (k / n) * Math.PI * 2; return [Math.sin(a) * r, h, Math.cos(a) * r]; };
        const a = q(i, 0.7, 3.2); const b = q(i + 1, 0.7, 3.2); const c = q(i + 1, peak(i + 1), 3.55); const d = q(i, peak(i), 3.55);
        m.face([a, b, c, d], '#ffbf38', MAT.METAL); m.face([d, c, b, a], '#c98a1e', MAT.METAL);
    }
    for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        m.at({ ry: a }, () => {
            m.at({ y: 3.75, z: 3.55, rx: Math.PI / 2 - 0.1 }, () => starSlab(m, 0.62, 0.2, '#fffbe0', '#ffb52e', { topMat: MAT.GLOW }));
            m.at({ y: 0.42, z: 3.3 }, () => m.ball(5, 8, () => 0.26, i % 2 ? '#e8436e' : '#4a8cf0', MAT.CRYSTAL));
        });
    }
};

const RAINBOW = ['#64f0c8', '#5fd6f0', '#6ea2ff', '#9a85ff', '#cf8bff', '#ff94dc', '#ffb0a8'];
/** The Aurora Bridge: a bow of coloured light between two crystal piers. */
const auroraBridge = (m) => {
    const n = 34;
    for (let i = 0; i < n; i += 1) {
        const at = (k, r) => { const a = Math.PI * (k / n); return [-Math.cos(a) * r * 1.52, Math.sin(a) * r]; };
        const hex = RAINBOW[Math.min(6, Math.floor((i / n) * 7))];
        [[6.4, 5.9, 0.9, hex], [5.75, 5.45, 0.6, shade(hex, 1.2)]].forEach(([o, r, z, c]) => {
            const [a, b, d, e] = [at(i, o), at(i + 0.9, o), at(i + 0.9, r), at(i, r)];
            const f = (p, k) => [p[0], p[1], k];
            m.face([f(e, z), f(d, z), f(b, z), f(a, z)], c, MAT.GLOW); m.face([f(a, z), f(b, z), f(b, -z), f(a, -z)], shade(c, 0.86), MAT.GLOW); m.face([f(e, -z), f(d, -z), f(d, z), f(e, z)], shade(c, 0.72), MAT.GLOW);
        });
    }
    [-1, 1].forEach((k) => m.at({ x: k * 9.3, y: -0.5 }, () => {
        floatingRock(m, { r: 1.9, deep: 3, seed: 61 + k, crystals: 4, grass: TURF });
        crystals(m, [[k * 0.9, -0.5, 0.42, 3, -k * 0.2, k < 0 ? '#64f0c8' : '#ff94dc'], [k * 0.2, 0.7, 0.3, 1.6, 0, LILAC], [k * 1.2, 0.5, 0.26, 1.4, -k * 0.35, AZURE]]);
    }));
};

/** The Celestial Palace: white towers under sapphire and gold, a stair down to its gate. */
const palace = (m) => {
    const WHITE = '#fbf5ff'; const SAPPHIRE = '#4f74e0'; const PLUM = '#8a5fe6';
    floatingRock(m, { r: 11, deep: 9, seed: 73, crystals: 18, grass: TURF });
    grass(m, 9, 31);
    m.at({ y: 0.4 }, () => {
        crystals(m, [[-7.4, -3, 1.1, 9, 0.16, VIOLET], [-5.4, -4.6, 1.2, 12, 0.07, AZURE], [7.4, -3, 1.1, 9.6, -0.16, ROSE], [5.4, -4.6, 1.2, 12.6, -0.07, VIOLET], [-8.8, -1, 0.8, 5, 0.3, LILAC], [8.8, -1, 0.8, 5.4, -0.3, AZURE], [0, -5, 1.3, 13, 0, LILAC]]);
        [[6.9, 0.5], [6.3, 1]].forEach(([r, y]) => m.at({ sz: 0.7 }, () => m.lathe([[r, 0], [r, y], [0, y + 0.01]], 36, '#efe6fb', MAT.STONE)));
        m.at({ y: 1 }, () => {
            const t = (x, z, r, h, spire, spireH) => m.at({ x, z }, () => tower(m, { r, h, wall: WHITE, spire, spireH, slits: 3, crown: true, sides: 20 }));
            t(0, -1.6, 2, 9.4, GOLD, 7); t(-3.1, -1.2, 1.35, 6.8, SAPPHIRE, 5.2); t(3.1, -1.2, 1.35, 6.8, SAPPHIRE, 5.2);
            t(-5.4, 0.2, 1.05, 4.6, PLUM, 4); t(5.4, 0.2, 1.05, 4.6, PLUM, 4); t(-1.8, 1.5, 0.8, 4.8, SAPPHIRE, 3.4); t(1.8, 1.5, 0.8, 4.8, SAPPHIRE, 3.4);
            m.at({ z: 1.2 }, () => { m.box(10.6, 2.9, 1, WHITE, MAT.STONE); for (let i = 0; i < 12; i += 1) m.at({ x: -4.95 + i * 0.9, y: 2.9 }, () => m.box(0.5, 0.55, 1.05, '#ffe7a6', MAT.STONE)); });
            // The gate: a golden arch with light in it.
            const arch = (r, z, hex, mat) => { for (let i = 0; i < 14; i += 1) { const a = Math.PI * (i / 14); const b = Math.PI * ((i + 1) / 14); m.face([[0, 1.5, z], [Math.cos(a) * r, 1.5 + Math.sin(a) * r, z], [Math.cos(b) * r, 1.5 + Math.sin(b) * r, z]], hex, mat); } m.face([[-r, 0, z], [r, 0, z], [r, 1.5, z], [-r, 1.5, z]], hex, mat); };
            m.at({ z: 1.5 }, () => { m.box(3, 3.4, 1.2, '#fff8e6', MAT.STONE); arch(1.15, 0.62, GOLD, MAT.METAL); arch(0.86, 0.66, '#fff1b0', MAT.GLOW); });
            m.at({ y: 4.1, z: 2.2, rx: Math.PI / 2 }, () => starSlab(m, 0.85, 0.25, '#fff6cf', '#ffb52e', { topMat: MAT.GLOW }));
            m.at({ y: 18.2, z: -1.6, rx: Math.PI / 2 }, () => { starSlab(m, 1.7, 0.4, '#fffbe0', '#ffb52e', { topMat: MAT.GLOW, peak: 0.5 }); });
        });
        for (let i = 0; i < 6; i += 1) m.at({ y: 1 - (i + 1) * 0.17, z: 4.1 + i * 0.5 }, () => m.box(3 + i * 0.28, 0.2, 0.52, i % 2 ? '#f4ecff' : '#ffeec4', MAT.PLASTER));
    });
    trees(m, [['leafy', -7.4, 2.6, 0.72, BLOSSOM[0]], ['leafy', 7.4, 2.6, 0.72, BLOSSOM[1]], ['leafy', -4.8, 4.6, 0.5, BLOSSOM[2]], ['leafy', 4.8, 4.6, 0.5, BLOSSOM[0]]]);
};

const stone = (lit) => (m) => {
    starSlab(m, 3, 0.75, lit ? '#fff3b0' : '#d9d4f4', lit ? '#f0a321' : '#8d84c4', { topMat: lit ? MAT.GLOW : MAT.PLAIN, sideMat: lit ? MAT.METAL : MAT.PLAIN, peak: 0.45 });
    if (!lit) m.at({ y: 0.2 }, () => starSlab(m, 1.4, 0.1, '#f6f3ff', '#b3abe0', { peak: 0.45 }));
    else m.at({ y: 0.2 }, () => starSlab(m, 1.5, 0.1, '#ffffff', '#ffd76a', { peak: 0.45, topMat: MAT.GLOW }));
};
const shardOf = (hex) => (m) => { crystal(m, 0.8, 3, hex); m.at({ rz: Math.PI }, () => crystal(m, 0.8, 2, hex)); };

const base = { snow: false, look: [0.06, -0.24, -1], lamps: 0.9 };
/** name → picture size, framing and model (the same shape as landSprites.mjs#SPRITES). */
export const SKY_SPRITES = Object.freeze({
    'sky-west': { ...base, w: 460, h: 520, half: 8.4, centre: [0, 0.6, 0], model: westIsle },
    'sky-north': { ...base, w: 320, h: 360, half: 6.4, centre: [0, 0.3, 0], model: northIsle },
    'sky-east': { ...base, w: 360, h: 414, half: 7.2, centre: [0, -0.4, 0], model: eastIsle },
    'sky-far': { ...base, w: 200, h: 240, half: 4.4, centre: [0, -0.2, 0], model: tinyIsle(83, [[0.9, -0.8, 0.6, 4.2, -0.1, AZURE], [-0.2, -1.2, 0.45, 3, 0.1, VIOLET]], ['leafy', -1.4, 0.4, 0.6, BLOSSOM[1]]) },
    'sky-low': { ...base, w: 260, h: 312, half: 4.4, centre: [0, -0.2, 0], model: tinyIsle(91, [[-1, -0.8, 0.6, 3.8, 0.14, ROSE], [0.2, -1.2, 0.5, 3, -0.06, LILAC]], ['fir', 1.4, 0.2, 0.62, '#63b9a4']) },
    'sky-comet': { ...base, w: 400, h: 400, half: 8.6, centre: [0, 0, 0], model: cometIsle },
    'sky-moon': { ...base, w: 300, h: 240, half: 6.3, centre: [0, -1.4, 0], look: [0.18, -0.08, -1], model: moonBoat },
    'sky-crown': { ...base, w: 240, h: 180, half: 4.3, centre: [0, 1.9, 0], look: [0.08, -0.3, -1], model: starCrown },
    'sky-bridge': { ...base, w: 620, h: 310, half: 11.8, centre: [0, 2.2, 0], look: [0.1, -0.16, -1], model: auroraBridge },
    'sky-palace': { ...base, w: 660, h: 760, half: 12.4, centre: [0, 7.4, 0], look: [0.04, -0.2, -1], model: palace },
    'sky-stone': { ...base, w: 112, h: 100, half: 3.2, centre: [0, -0.1, 0], look: [0, -1.3, -1], model: stone(false) },
    'sky-stone-lit': { ...base, w: 112, h: 100, half: 3.2, centre: [0, -0.1, 0], look: [0, -1.3, -1], model: stone(true) },
    'sky-shard-violet': { ...base, w: 60, h: 140, half: 1.15, centre: [0, 0.5, 0], model: shardOf(VIOLET) },
    'sky-shard-cyan': { ...base, w: 60, h: 140, half: 1.15, centre: [0, 0.5, 0], model: shardOf(AZURE) },
    'sky-shard-rose': { ...base, w: 60, h: 140, half: 1.15, centre: [0, 0.5, 0], model: shardOf(ROSE) }
});
