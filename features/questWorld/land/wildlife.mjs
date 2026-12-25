/**
 * The living things of the Quest World, modelled like the land they live in and
 * painted by the same light: deer in the meadow, swans on the lake, wild geese
 * and an eagle in the sky, the fish that leaps, and the paper lanterns that rise
 * from the village after dusk. All stand on y = 0 and look along +x. Pure.
 */

import { MAT, shade } from './meshKit.mjs';

const mix = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** A smooth round body along a line of [x, y, half height, half width]; `paint(angle, share)` colours it (angle 0 = its back). */
function tube(m, line, paint, { sides = 12, steps = 4, floor = -Infinity, mat = MAT.PLAIN } = {}) {
    const rings = [];
    for (let i = 0; i < line.length - 1; i += 1) {
        const [a, b, c, d] = [line[Math.max(0, i - 1)], line[i], line[i + 1], line[Math.min(line.length - 1, i + 2)]];
        for (let s = 0; s < steps; s += 1) rings.push([0, 1, 2, 3].map((k) => mix(a[k] ?? a[2], b[k] ?? b[2], c[k] ?? c[2], d[k] ?? d[2], s / steps)));
    }
    const end = line[line.length - 1];
    rings.push([end[0], end[1], end[2], end[3] ?? end[2]]);
    const frame = rings.map(([x, y, h, w], i) => {
        const p = rings[Math.max(0, i - 1)]; const q = rings[Math.min(rings.length - 1, i + 1)];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        return { x, y, h: Math.max(0.005, h), w: Math.max(0.005, w), up: [-(q[1] - p[1]) / l, (q[0] - p[0]) / l] };
    });
    const at = (r, a) => [r.x + r.up[0] * Math.cos(a) * r.h, Math.max(floor, r.y + r.up[1] * Math.cos(a) * r.h), Math.sin(a) * r.w];
    const out = (r, a) => [r.up[0] * Math.cos(a), r.up[1] * Math.cos(a), Math.sin(a)];
    for (let i = 0; i < frame.length - 1; i += 1) {
        const r = frame[i]; const q = frame[i + 1];
        for (let s = 0; s < sides; s += 1) {
            const a = (s / sides) * Math.PI * 2; const b = ((s + 1) / sides) * Math.PI * 2;
            const hex = typeof paint === 'string' ? paint : paint((a + b) / 2, i / (frame.length - 1));
            m.smoothFace([at(r, b), at(q, b), at(q, a), at(r, a)], [out(r, b), out(q, b), out(q, a), out(r, a)], hex, mat);
        }
    }
}
const dot = (m, x, y, z, r, hex, mat = MAT.PLAIN) => m.at({ x, y, z }, () => m.ball(5, 8, () => r, hex, mat));
const isBelly = (a, wide = 0.9) => Math.abs(a - Math.PI) < wide;

/** A deer about two metres long: a stag with antlers, a doe, or (`fawn`) a spotted young one. */
export function deer(m, { stag = false, grazing = false, fawn = false } = {}) {
    const coat = fawn ? '#a67f58' : stag ? '#836750' : '#997658';
    const pale = '#ecd9b8';
    tube(m, [[-1.02, 1.42, 0.1], [-0.92, 1.42, 0.27, 0.23], [-0.5, 1.4, 0.35, 0.29], [0.1, 1.36, 0.33, 0.28], [0.6, 1.42, 0.36, 0.28], [0.86, 1.5, 0.24, 0.2]],
        (a, t) => (isBelly(a, 0.7) || (t < 0.12 && Math.abs(a - Math.PI) < 1.9) ? pale : Math.cos(a) > 0.75 ? shade(coat, 0.84) : coat), { sides: 14 });
    tube(m, [[-1, 1.55, 0.09], [-1.16, 1.42, 0.08], [-1.2, 1.24, 0.02]], (a) => (Math.cos(a) > 0 ? pale : coat), { sides: 6, steps: 2 });
    // The legs: a strong thigh, a fine shank, a dark hoof.
    [[-0.78, 0.17, -0.1], [-0.7, -0.17, 0.12], [0.58, 0.16, 0.08], [0.68, -0.16, -0.06]].forEach(([x, z, swing], i) => m.at({ x, z }, () => {
        const back = i < 2 ? -0.13 : 0.02;
        tube(m, [[0, 1.4, 0.2, 0.13], [0.03, 1.02, 0.12, 0.09], [back, 0.66, 0.062], [swing * 0.5, 0.34, 0.05], [swing, 0.1, 0.055]], (a, t) => (t > 0.5 ? shade(coat, 0.86) : coat), { sides: 7, steps: 2 });
        tube(m, [[swing, 0.12, 0.062], [swing + 0.03, 0, 0.075]], '#33241b', { sides: 7, steps: 1 });
    }));
    const head = grazing ? { x: 1.52, y: 0.42, rz: -0.95 } : { x: 1.24, y: 2.34, rz: -0.22 };
    const neck = grazing
        ? [[0.62, 1.48, 0.3, 0.22], [1.02, 1.3, 0.21, 0.16], [1.3, 0.86, 0.15, 0.13], [1.5, 0.48, 0.13, 0.12]]
        : [[0.6, 1.5, 0.31, 0.22], [0.92, 1.8, 0.21, 0.16], [1.08, 2.12, 0.15, 0.13], [1.2, 2.34, 0.13, 0.12]];
    tube(m, neck, (a) => (isBelly(a, 0.8) ? shade(pale, 0.92) : coat), { sides: 10 });
    m.at(head, () => {
        tube(m, [[-0.12, 0.02, 0.1], [0.05, 0.03, 0.17, 0.145], [0.28, -0.02, 0.12, 0.1], [0.5, -0.06, 0.075], [0.58, -0.06, 0.03]], (a, t) => (t > 0.86 ? '#2b1d16' : isBelly(a) || t > 0.7 ? pale : coat), { sides: 10 });
        [1, -1].forEach((s) => {
            dot(m, 0.14, 0.08, s * 0.125, 0.034, '#1c120c');
            m.at({ x: -0.06, y: 0.14, z: s * 0.1, rx: s * 0.95, rz: 0.35 }, () => m.at({ y: 0.17, sz: 0.4 }, () => m.ball(5, 7, (d) => 0.09 + 0.1 * Math.abs(d[1]), shade(coat, 0.92))));
            if (!stag) return;
            const horn = '#e2d0b0';
            const p = [[0.02, 0.15, 0.07], [-0.14, 0.5, 0.26], [-0.06, 0.86, 0.42], [0.14, 1.12, 0.44]].map(([x, y, z]) => [x, y, z * s]);
            p.slice(1).forEach((q, i) => m.beam(p[i], q, 0.085 - i * 0.014, horn, MAT.PLAIN));
            m.beam(p[0], [0.26, 0.38, 0.12 * s], 0.055, horn, MAT.PLAIN); m.beam(p[1], [0.16, 0.7, 0.24 * s], 0.055, horn, MAT.PLAIN); m.beam(p[2], [-0.24, 1.1, 0.48 * s], 0.05, horn, MAT.PLAIN);
        });
    });
    if (fawn) [[-0.7, 1.62], [-0.4, 1.66], [-0.1, 1.62], [0.2, 1.6], [-0.55, 1.5], [-0.2, 1.5], [0.1, 1.48]].forEach(([x, y]) => [1, -1].forEach((s) => dot(m, x, y, s * (y > 1.55 ? 0.17 : 0.26), 0.045, pale)));
}

/** A swan at rest on the water, neck in its long S; `young` gives a grey cygnet. */
export const swan = ({ young = false } = {}) => (m) => {
    const white = young ? '#968c80' : '#fffdf6'; const soft = young ? '#7f766c' : '#e9edf3';
    tube(m, [[-1.95, 1.02, 0.03], [-1.5, 0.74, 0.2, 0.26], [-0.8, 0.46, 0.5, 0.58], [0.1, 0.38, 0.58, 0.68], [0.8, 0.42, 0.46, 0.5], [1.2, 0.56, 0.16, 0.18]], (a) => (Math.cos(a) < -0.1 ? soft : white), { sides: 16, floor: 0 });
    // Folded wings, feather over feather, lifted a little at the tips.
    [1, -1].forEach((s) => [[-0.25, 0.68, 1.12, 0.4, 0], [-0.6, 0.78, 0.98, 0.32, 0.12], [-0.98, 0.9, 0.78, 0.22, 0.26]].forEach(([x, y, long, tall, tip], i) => m.at({ x, y, z: s * (0.44 - i * 0.05), rz: -tip, sx: long, sy: tall, sz: 0.24 }, () => m.ball(8, 14, () => 1, i % 2 ? soft : white))));
    const k = young ? 0.72 : 1;
    m.at({ x: 0.75, y: 0.45, s: k }, () => {
        tube(m, [[0, 0, 0.36], [0.42, 0.42, 0.26], [0.48, 0.95, 0.2], [0.27, 1.42, 0.17], [0.3, 1.8, 0.17], [0.56, 1.97, 0.21, 0.19], [0.8, 1.88, 0.15]], white, { sides: 10 });
        tube(m, [[0.74, 1.89, 0.14], [0.94, 1.8, 0.11], [1.24, 1.66, 0.05, 0.09]], young ? '#6d655f' : '#f08a2c', { sides: 8, steps: 2 });
        if (!young) dot(m, 0.77, 2.02, 0, 0.065, '#2a211d');
        [1, -1].forEach((s) => dot(m, 0.66, 1.95, s * 0.165, 0.045, '#1d1512'));
    });
};

/** A bird on the wing: `beat` lifts (+) or lowers (−) its wings. */
function flier(m, { body, back, neck, belly, beat, tail = '#f4efe4', reach = 1, long = true, bill = '#3a2f2a' }) {
    tube(m, [[-1.1, 0.04, 0.05, 0.2], [-0.7, 0, 0.17, 0.22], [0, 0, 0.27, 0.27], [0.55, 0.04, 0.18], [0.72, 0.07, 0.1]], (a, t) => (t < 0.2 ? tail : isBelly(a, 1.1) ? belly : body), { sides: 10, steps: 3 });
    const tip = long ? 1.75 : 1.02;
    tube(m, [[0.6, 0.06, 0.13], [(0.6 + tip) / 2, 0.12, 0.085], [tip - 0.1, 0.15, 0.115], [tip + 0.08, 0.13, 0.08]], neck, { sides: 8, steps: 3 });
    tube(m, [[tip + 0.06, 0.13, 0.06], [tip + 0.32, 0.06, 0.015]], bill, { sides: 6, steps: 1 });
    [1, -1].forEach((s) => {
        const spar = [[0.42, 0.12, 0.16], [0.5, 0.12 + 0.62 * beat, 1.15 * reach], [0.12, 0.12 + 1.05 * beat, 2.15 * reach], [-0.42, 0.12 + 1.12 * beat, 2.75 * reach]];
        const edge = [[-0.5, 0.08, 0.16], [-0.42, 0.06 + 0.56 * beat, 1.1 * reach], [-0.52, 0.08 + 0.96 * beat, 2 * reach], [-0.6, 0.12 + 1.1 * beat, 2.7 * reach]];
        for (let i = 0; i < 3; i += 1) {
            const half = (p, q) => p.map((v, k) => v * 0.55 + q[k] * 0.45);
            const [a, b, c, d] = [spar[i], spar[i + 1], edge[i + 1], edge[i]].map(([x, y, z]) => [x, y, z * s]);
            // Lit from above on both sides, turning gently with the wing.
            const rise = (p, q) => { const n = [0.05, 1, -((q[1] - p[1]) / ((q[2] - p[2]) || 1))]; const l = Math.hypot(...n); return n.map((v) => v / l); };
            const n = rise(a, b);
            const panel = (list, hex) => m.smoothFace(s > 0 ? list : [...list].reverse(), [n, n, n, n], hex, MAT.PLAIN);
            const [ad, bc] = [half(a, d), half(b, c)];
            panel([ad, bc, b, a], i === 2 ? shade(back, 0.72) : back);
            panel([d, c, bc, ad], shade(back, i === 2 ? 0.5 : 0.68));
        }
    });
}

/** Seven wild geese in their arrow, no two wings quite together; `half` is the other half of the beat. */
export const geese = (half) => (m) => {
    [[0, 0], [-2.5, 1.9], [-2.7, -1.9], [-5.1, 3.7], [-5.3, -3.9], [-7.8, 5.5], [-10.3, 7.3]].forEach(([x, z], i) => {
        const beat = Math.cos((half ? Math.PI : 0) + [0, 0.7, -0.6, 1.1, 0.4, 1.5, 0.2][i]) * 0.72 + 0.12;
        m.at({ x: x + 4.6, y: Math.sin(i * 2.1) * 0.2, z: z - 0.6, s: 0.88 }, () => flier(m, { body: '#8d7661', back: '#7b6654', neck: '#2f2a2b', belly: '#e2d6c4', beat }));
    });
};
/** The eagle of Silver Peaks, soaring on level wings. */
export const eagle = (m) => flier(m, { body: '#5f4c3c', back: '#6e5946', neck: '#f7f1e4', belly: '#4d3524', beat: 0.24, reach: 1.12, long: false, bill: '#f0b02e' });

/** The gold fish that leaps from the lake. */
export function fish(m) {
    tube(m, [[-1.1, 0, 0.07, 0.05], [-0.6, 0, 0.2, 0.13], [0.1, 0, 0.36, 0.22], [0.75, 0, 0.27, 0.18], [1.12, -0.03, 0.06]], (a, t) => (isBelly(a, 1.15) ? '#ffe9bd' : t > 0.78 ? '#e8793a' : '#f29a44'), { sides: 12 });
    m.face([[-1, 0.05, 0], [-1.75, 0.48, 0.05], [-1.5, 0, 0], [-1.75, -0.48, 0.05]], '#e2702f', MAT.CLOTH);
    m.face([[-0.35, 0.28, 0], [0.35, 0.33, 0], [-0.05, 0.62, 0], [-0.42, 0.55, 0]], '#e2702f', MAT.CLOTH);
    [1, -1].forEach((s) => dot(m, 0.78, 0.07, s * 0.16, 0.055, '#20140d'));
}

/** A paper lantern with a flame in it: warm below, deeper towards its crown. */
export function paperLantern(m) {
    const rings = [[0.62, 0], [0.8, 0.35], [0.94, 0.95], [0.98, 1.5], [0.86, 2.05], [0.5, 2.42], [0, 2.52]];
    m.lathe(rings, 28, '#ffb254', MAT.PLAIN, { colours: ['#ffdc8a', '#ffcb6c', '#fdb653', '#f6a044', '#ea8638', '#dc7031'] });
    m.lathe([[0.62, -0.09], [0.66, 0.03]], 18, '#8a4f24', MAT.WOOD);
    dot(m, 0, 0.12, 0, 0.2, '#fff6d0', MAT.LAMP);
}

/** Who stands on the land in every month: [map x, map y, room, draw, turn, scale]. */
export const HERD = Object.freeze([
    [1092, 742, 1.7, (m) => deer(m, { stag: true }), 0.35, 1.12],
    [1132, 754, 1.6, (m) => deer(m, { grazing: true }), 2.75, 1],
    [1088, 757, 1.2, (m) => deer(m, { fawn: true }), 0.1, 0.66]
]);
