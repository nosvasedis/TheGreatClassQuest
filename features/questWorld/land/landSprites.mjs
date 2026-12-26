/**
 * The pieces that move over the painted land, modelled in code: floating
 * islets, clouds, a hot-air balloon, a dragon (one wing beat in two poses), a
 * kite, the windmills' sails and the wildlife (wildlife.mjs). landRenderer.js turns each into one picture. Pure.
 */

import { MAT, seeded, shade } from './meshKit.mjs';
import { CAMP_CLOTHS, camp } from './campModel.mjs';
import { crystal, floatingRock } from './landModels.mjs';
import { eagle, fish, geese, paperLantern, swan } from './wildlife.mjs';

const TIMBER = '#6b4326';

function islet(seed, stones) {
    return (m, look) => {
        floatingRock(m, { r: 2.6, deep: 5, seed, crystals: 6, grass: look.isle });
        stones.forEach(([x, z, r, h, rz, hex]) => m.at({ x, y: 0.2, z }, () => crystal(m, r, h, hex, { rz })));
    };
}

function balloon(m) {
    const stripes = ['#e2433b', '#fff1cf', '#f2b134', '#fff1cf'];
    const profile = [[0.55, 0], [1.15, 0.7], [2, 1.9], [2.65, 3.3], [2.8, 4.4], [2.45, 5.6], [1.6, 6.5], [0.6, 6.95], [0, 7.02]];
    const sides = 32;
    for (let s = 0; s < sides; s += 1) {
        const a0 = (s / sides) * Math.PI * 2; const a1 = ((s + 1) / sides) * Math.PI * 2;
        const pinch = (a) => 1 - 0.035 * Math.abs(Math.cos(a * 8));
        for (let i = 0; i < profile.length - 1; i += 1) {
            const [r0, y0] = profile[i]; const [r1, y1] = profile[i + 1];
            const p = (r, a, y) => [Math.sin(a) * r * pinch(a), y, Math.cos(a) * r * pinch(a)];
            const slope = (r0 - r1) / Math.hypot(r0 - r1, y1 - y0); const out = Math.sqrt(1 - slope * slope);
            const n = (a) => [Math.sin(a) * out, slope, Math.cos(a) * out];
            const band = i === 3;
            m.smoothFace([p(r0, a0, y0), p(r0, a1, y0), p(r1, a1, y1), p(r1, a0, y1)], [n(a0), n(a1), n(a1), n(a0)], band ? (s % 2 ? '#2f6db3' : '#ffd76a') : stripes[Math.floor(s / 2) % 4], MAT.CLOTH);
        }
    }
    m.at({ y: -2.5 }, () => {
        m.lathe([[0.62, 0], [0.78, 0.95], [0.86, 1.02], [0.86, 1.16], [0.66, 1.16]], 12, '#a9743f', MAT.WOOD);
        for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; m.beam([Math.sin(a) * 0.8, 1.1, Math.cos(a) * 0.8], [Math.sin(a) * 0.62, 2.6, Math.cos(a) * 0.62], 0.06, '#5b3b1f'); }
        [0, 2, 5].forEach((i) => { const a = (i / 8) * Math.PI * 2 + 0.2; m.at({ x: Math.sin(a) * 0.86, y: 0.55, z: Math.cos(a) * 0.86 }, () => m.ball(4, 6, () => 0.22, '#d8b27a', MAT.CLOTH)); });
        m.at({ y: 1.7 }, () => m.lathe([[0.2, 0], [0.12, 0.5], [0, 0.8]], 8, '#ffce73', MAT.LAMP));
    });
}

/** A long friendly dragon flying to the right; `beat` lifts (+) or lowers (−) its wings. */
function dragon(beat) {
    return (m) => {
        const skin = '#3fa37a'; const belly = '#f2dc9a'; const wing = '#e8743b';
        const spine = [[-5.4, 0.5, 0.03], [-4.4, 0.1, 0.13], [-3.2, -0.15, 0.27], [-2, -0.05, 0.44], [-0.8, 0.1, 0.64], [0.4, 0.15, 0.68], [1.4, 0.35, 0.5], [2.2, 0.85, 0.34], [2.9, 1.25, 0.31], [3.5, 1.35, 0.4], [4.1, 1.22, 0.34], [4.65, 1.02, 0.2]];
        const sides = 10;
        for (let i = 0; i < spine.length - 1; i += 1) {
            for (let s = 0; s < sides; s += 1) {
                const q = (k, a) => { const [x, y, r] = spine[k]; return [x, y + Math.cos(a) * r, Math.sin(a) * r]; };
                const n = (a) => [0, Math.cos(a), Math.sin(a)];
                const a0 = (s / sides) * Math.PI * 2; const a1 = ((s + 1) / sides) * Math.PI * 2;
                m.smoothFace([q(i, a1), q(i + 1, a1), q(i + 1, a0), q(i, a0)], [n(a1), n(a1), n(a0), n(a0)], Math.abs((a0 + a1) / 2 - Math.PI) < 0.75 ? belly : skin, MAT.PLAIN);
            }
            const [x, y, r] = spine[i];
            if (i > 0 && i < 9) m.face([[x - 0.18, y + r * 0.92, 0], [x + 0.26, y + r * 0.92, 0], [x - 0.12, y + r + 0.34, 0]], wing, MAT.PLAIN);
        }
        m.face([[-5.3, 0.5, 0], [-6.2, 1, 0], [-5.7, 0.45, 0], [-6.2, -0.1, 0]], wing, MAT.PLAIN);
        [1, -1].forEach((side) => {
            m.at({ x: 3.95, y: 1.45, z: side * 0.27 }, () => m.ball(4, 6, () => 0.11, '#fff7de', MAT.PLAIN));
            m.at({ x: 4.02, y: 1.46, z: side * 0.34 }, () => m.ball(4, 6, () => 0.06, '#24140c', MAT.PLAIN));
            m.beam([3.4, 1.62, side * 0.2], [2.8, 2.15, side * 0.42], 0.13, '#f7e3b0');
            [[-0.9, -0.5], [1.05, -0.25]].forEach(([x, y]) => { m.beam([x, y, side * 0.4], [x - 0.35, y - 0.55, side * 0.5], 0.24, skin, MAT.PLAIN); m.beam([x - 0.35, y - 0.55, side * 0.5], [x + 0.05, y - 0.8, side * 0.5], 0.16, skin, MAT.PLAIN); });
            // The wing: an arm and three fingers with a scalloped sail between them.
            const lift = beat * (side > 0 ? 1 : 0.92);
            const root = [0.7, 0.6, side * 0.4]; const elbow = [0.9, 0.6 + 1.5 * lift, side * 2.1];
            const tips = [[-0.2, 0.6 + 2.6 * lift, side * 4.7], [-1.7, 0.6 + 1.7 * lift, side * 4.2], [-2.5, 0.6 + 0.8 * lift, side * 3], [-1.9, 0.35, side * 0.5]];
            m.beam(root, elbow, 0.2, skin, MAT.PLAIN);
            tips.slice(0, 3).forEach((t) => m.beam(elbow, t, 0.1, skin, MAT.PLAIN));
            for (let k = 0; k < 3; k += 1) {
                const a = tips[k]; const b = tips[k + 1];
                const mid = [0, 1, 2].map((j) => (a[j] + b[j]) / 2 * 0.8 + elbow[j] * 0.2);
                m.face([elbow, a, mid], wing, MAT.CLOTH); m.face([elbow, mid, b], shade(wing, 0.88), MAT.CLOTH);
            }
            m.face([root, elbow, tips[3]], shade(wing, 0.8), MAT.CLOTH);
        });
    };
}

function kite(m) {
    const top = [0, 2.2, 0]; const foot = [0, -2.6, 0]; const l = [-1.7, 0.5, 0]; const r = [1.7, 0.5, 0]; const mid = [0, 0.5, 0.36];
    [[top, l, '#ffd34d'], [l, foot, '#e2433b'], [foot, r, '#ffd34d'], [r, top, '#2f8fd8']].forEach(([a, b, hex]) => m.face([a, b, mid], hex, MAT.CLOTH));
    m.beam([0, 2.2, 0.05], [0, -2.6, 0.05], 0.09, TIMBER); m.beam([-1.7, 0.5, 0.05], [1.7, 0.5, 0.05], 0.09, TIMBER);
    let x = 0; let y = -2.6;
    for (let i = 0; i < 7; i += 1) {
        const nx = Math.sin(i * 1.1) * 0.55; const ny = y - 0.55;
        m.beam([x, y, 0], [nx, ny, 0], 0.06, TIMBER);
        const hex = ['#e2433b', '#ffd34d', '#2f8fd8'][i % 3];
        m.face([[nx, ny, 0.05], [nx - 0.42, ny + 0.22, 0.05], [nx - 0.42, ny - 0.22, 0.05]], hex, MAT.CLOTH); m.face([[nx, ny, 0.05], [nx + 0.42, ny - 0.22, 0.05], [nx + 0.42, ny + 0.22, 0.05]], hex, MAT.CLOTH);
        x = nx; y = ny;
    }
}

/** Four lattice sails on their hub, face on. */
function sails(m) {
    for (let k = 0; k < 4; k += 1) {
        m.at({ rz: (k * Math.PI) / 2 }, () => {
            m.beam([0, 0, 0], [0, 6, 0], 0.26, shade(TIMBER, 0.85));
            m.at({ x: 0.72, y: 1.3 }, () => m.box(1.15, 4.4, 0.06, k % 2 ? '#fff4dc' : '#f7e4bd', MAT.CLOTH));
            for (let i = 0; i < 8; i += 1) m.beam([0, 1.35 + i * 0.62, 0.07], [1.34, 1.35 + i * 0.62, 0.07], 0.1, TIMBER);
            [0.45, 0.9, 1.34].forEach((x) => m.beam([x, 1.35, 0.07], [x, 5.7, 0.07], 0.08, TIMBER));
        });
    }
    m.at({ rx: Math.PI / 2, z: -0.1 }, () => m.lathe([[0.62, 0], [0.62, 0.3], [0.3, 0.55], [0, 0.6]], 12, '#8d5b2f', MAT.WOOD));
}

/** A cloud's nine round heads, big in the middle, small at the ends (x, y, z, radius). */
export function cloudPuffs({ seed, wide, tall }) {
    const rand = seeded(Math.round(seed * 100));
    const puffs = [];
    for (let i = 0; i < 9; i += 1) {
        const x = (i / 8) * 2 - 1;
        const crown = 1 - Math.abs(x) ** 1.7;
        const r = 0.13 + (0.13 + rand() * 0.10) * crown * tall;
        const lift = i % 2 ? crown * (0.1 + rand() * 0.24) * tall : 0;
        puffs.push(x * (wide - 0.1) + (rand() - 0.5) * 0.12, -0.36 + r * 0.55 + lift, (rand() - 0.5) * 0.3, r);
    }
    return new Float32Array(puffs);
}

/** name → how big a picture it needs, how it is framed, and what it is. */
export const SPRITES = Object.freeze({
    'cloud-0': { w: 640, h: 322, cloud: { seed: 3.1, wide: 1.28, tall: 0.86 } },
    'cloud-1': { w: 640, h: 322, cloud: { seed: 7.7, wide: 1.06, tall: 1.22 } },
    'cloud-2': { w: 640, h: 322, cloud: { seed: 12.4, wide: 1.2, tall: 1.02 } },
    'cloud-3': { w: 640, h: 322, cloud: { seed: 18.9, wide: 0.78, tall: 0.78 } },
    'islet-0': { w: 176, h: 264, half: 3.7, centre: [0, -1.2, 0], model: islet(3, [[-0.6, 0, 0.5, 3, 0.16, '#a06be8'], [0.7, -0.4, 0.62, 3.9, -0.14, '#c08bff'], [0.1, 0.7, 0.32, 1.7, 0.02, '#6f8df0']]) },
    'islet-1': { w: 176, h: 264, half: 3.7, centre: [0, -1.4, 0], model: islet(9, [[0.5, 0, 0.55, 2.6, -0.24, '#8a55dc'], [-0.6, -0.3, 0.44, 3.2, 0.18, '#e29bf2']]) },
    balloon: { w: 220, h: 330, half: 3.3, centre: [0, 2.25, 0], look: [0.1, 0.12, -1], model: balloon, snow: false },
    'dragon-up': { w: 360, h: 220, half: 6.6, centre: [-0.6, 1.3, 0], look: [-0.25, -0.38, -1], model: dragon(0.95), snow: false },
    'dragon-down': { w: 360, h: 220, half: 6.6, centre: [-0.6, 1.3, 0], look: [-0.25, -0.38, -1], model: dragon(-0.55), snow: false },
    kite: { w: 180, h: 400, half: 2.1, centre: [0, -2, 0], look: [0.12, 0, -1], model: kite, snow: false },
    sails: { w: 300, h: 300, half: 6.2, centre: [0, 0, 0], look: [0, 0, -1], model: sails, snow: false },
    swan: { w: 192, h: 168, half: 2.3, centre: [0, 1.25, 0], look: [-0.12, -0.42, -1], model: swan(), snow: false },
    cygnet: { w: 120, h: 105, half: 2.1, centre: [-0.1, 0.95, 0], look: [-0.12, -0.42, -1], model: swan({ young: true }), snow: false },
    'geese-up': { w: 420, h: 210, half: 9.4, centre: [-0.4, 0, 0], look: [-0.1, -0.62, -1], model: geese(false), snow: false },
    'geese-down': { w: 420, h: 210, half: 9.4, centre: [-0.4, 0, 0], look: [-0.1, -0.62, -1], model: geese(true), snow: false },
    eagle: { w: 160, h: 110, half: 2.9, centre: [0, 0.3, 0], look: [-0.5, -0.6, -1], model: eagle, snow: false },
    fish: { w: 96, h: 48, half: 1.9, centre: [-0.3, 0.05, 0], look: [-0.1, -0.2, -1], model: fish, snow: false },
    lantern: { w: 96, h: 120, half: 1.15, centre: [0, 1.2, 0], look: [0, 0.12, -1], model: paperLantern, snow: false }
});

/** The classes' camps, only on the travelling map (travel/): the Team Quest tab neither shows nor paints them. */
export const CAMP_SPRITES = Object.freeze(Object.fromEntries(CAMP_CLOTHS.map((cloth, i) => [`camp-${i}`, { w: 384, h: 324, half: 4.35, centre: [-0.35, 2.35, 0], look: [-0.12, -0.44, -1], model: camp(cloth), snow: false }])));
