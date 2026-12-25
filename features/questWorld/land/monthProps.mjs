/**
 * What each month sets out on the land: a pumpkin patch in October, a lit fir and
 * a boat of lights in December, an igloo in January, a carnival tent in February,
 * a maypole in May, parasols by the lake in June… Small models and where they
 * stand (map places, 1600 × 900), all clear of the road. Pure.
 */

import { MAT, Mesh, seeded, shade } from './meshKit.mjs';
import { hayBale, rowboat } from './landModels.mjs';
import { HERD } from './wildlife.mjs';

const WOOD = '#8a5d35';
const LIGHTS = ['#ff5a5a', '#ffd25a', '#5ad27f', '#5aa8ff', '#ff8ad0'];
const ball = (m, x, y, z, r, hex, mat = MAT.PLAIN, rings = 6, sides = 10) => m.at({ x, y, z }, () => m.ball(rings, sides, () => r, hex, mat));
const cone = (m, x, y, z, r, h, hex, mat = MAT.PLAIN, sides = 12) => m.at({ x, y, z }, () => m.lathe([[r, 0], [0, h]], sides, hex, mat));

export function pumpkin(m, r, { lit = false, hex = '#f08a24' } = {}) {
    const n = 18; const squash = 0.78;
    m.at({ y: r * squash * 0.9, sy: squash }, () => m.ball(9, n, (d) => { const a = Math.atan2(d[0], d[2]); return r * (0.9 + 0.12 * Math.abs(Math.cos(a * 4))) * (1 - 0.1 * d[1] ** 6); }, hex, MAT.PLAIN));
    m.beam([0, r * 1.45, 0], [r * 0.16, r * 1.9, 0], r * 0.2, '#5f7a35');
    if (!lit) return;
    const f = (pts) => m.face(pts.map(([x, y]) => { const px = x * r; const py = (y + 0.7) * r; return [px, py, Math.sqrt(Math.max(0.05, r * r * 1.04 - px * px - ((py - r * 0.7) / squash) ** 2)) + r * 0.05]; }), '#ffd34d', MAT.LAMP);
    f([[-0.5, 0.12], [-0.16, 0.12], [-0.33, 0.42]]); f([[0.16, 0.12], [0.5, 0.12], [0.33, 0.42]]);
    f([[-0.55, -0.12], [-0.3, -0.34], [0.3, -0.34], [0.55, -0.12], [0.18, -0.16], [0, -0.05], [-0.18, -0.16]]);
}
export function leafPile(m, seed) {
    const rand = seeded(seed);
    m.at({ sy: 0.42 }, () => m.ball(6, 12, () => 1.35, '#b85a22', MAT.LEAF));
    for (let i = 0; i < 150; i += 1) {
        const a = rand() * 6.28; const r = Math.sqrt(rand()) * 1.75; const y = Math.max(0.05, 0.62 * (1 - (r / 1.7) ** 2)) + rand() * 0.08;
        const x = Math.sin(a) * r; const z = Math.cos(a) * r; const s = 0.13 + rand() * 0.1; const b = rand() * 6.28;
        m.smoothFace([0, 1, 2, 3].map((k) => [x + Math.sin(b + k * 1.571) * s * (k % 2 ? 0.55 : 1), y + (k % 2) * 0.05, z + Math.cos(b + k * 1.571) * s * (k % 2 ? 0.55 : 1)]), [0, 1, 2, 3].map(() => [0, 1, 0]), ['#e8862e', '#d9572b', '#f2b134', '#c93f2c'][i % 4], MAT.LEAF);
    }
}
function logs(m) {
    [[0, 0], [0.62, 0], [1.24, 0], [0.31, 0.52], [0.93, 0.52], [0.62, 1.04]].forEach(([x, y], i) => m.at({ x: x - 0.62, y: y + 0.3, rx: Math.PI / 2 }, () => { m.lathe([[0.31, -1.1], [0.31, 1.1]], 9, shade('#7a5433', 0.9 + (i % 3) * 0.1), MAT.WOOD); m.at({ y: 1.1 }, () => m.lathe([[0.29, 0], [0, 0.01]], 9, '#d9b382', MAT.PLAIN)); }));
}
export function campfire(m) {
    for (let i = 0; i < 9; i += 1) { const a = (i / 9) * 6.28; ball(m, Math.sin(a) * 0.95, 0.12, Math.cos(a) * 0.95, 0.24, '#8f8781', MAT.ROCK, 4, 6); }
    [0, 2.1, 4.2].forEach((a) => m.beam([Math.sin(a) * 0.7, 0.1, Math.cos(a) * 0.7], [0, 0.75, 0], 0.2, '#5f4128'));
    [[0, 0.42, 1.5, '#ff8a2a'], [0.16, 0.28, 1.05, '#ffc23a'], [-0.14, 0.2, 0.8, '#fff0a0']].forEach(([x, r, h, hex]) => m.at({ x, y: 0.2, z: x }, () => m.lathe([[r * 0.6, 0], [r, h * 0.28], [r * 0.5, h * 0.66], [0, h]], 8, hex, MAT.GLOW)));
    [[-2, 0.4, 0.5], [2, 0.6, -0.5]].forEach(([x, z, ry]) => m.at({ x, z, y: 0.3, ry, rx: Math.PI / 2 }, () => m.lathe([[0, -1], [0.3, -1], [0.3, 1], [0, 1]], 9, '#7a5433', MAT.WOOD)));
    m.anchor('lamp', 0, 1, 0.4);
}
export function mushrooms(m) {
    [[0, 0, 1], [0.8, 0.3, 0.7], [-0.7, 0.4, 0.62], [0.35, -0.6, 0.5]].forEach(([x, z, s]) => m.at({ x, z, s }, () => { m.lathe([[0.2, 0], [0.16, 0.6], [0.2, 0.75]], 8, '#f6ead2', MAT.PLAIN); m.lathe([[0.2, 0.7], [0.62, 0.72], [0.5, 1.02], [0, 1.22]], 14, '#d8412f', MAT.PLAIN); [[0.3, 0.95, 0.24], [-0.22, 1.02, 0.28], [0.02, 1.15, 0.06]].forEach(([a, b, c]) => ball(m, a, b, c, 0.08, '#ffffff', MAT.PLAIN, 3, 5)); }));
}
/** A fir hung with lights and gold, a star on top. */
export function festiveFir(m, h = 7) {
    const tiers = 7; const rand = seeded(12);
    m.lathe([[0.34, 0], [0.28, 1]], 8, '#6b4a30', MAT.WOOD);
    for (let t = 0; t < tiers; t += 1) {
        const k = t / tiers; const r = (h * 0.31) * (1 - k) ** 0.85 + 0.12; const y = 0.7 + k * (h - 1.5);
        m.at({ y, ry: t * 0.4 }, () => m.lathe([[r * 0.62, 0.1], [r, -0.16], [r * 0.5, h * 0.13], [0.05, h * 0.27]], 13, shade('#236b45', 0.86 + (t % 2) * 0.2), MAT.LEAF, { flat: true }));
        const n = Math.max(3, Math.round(r * 5));
        for (let i = 0; i < n; i += 1) { const a = (i / n) * 6.28 + t * 0.9 + rand() * 0.2; ball(m, Math.sin(a) * r * 0.98, y - 0.08, Math.cos(a) * r * 0.98, 0.17, LIGHTS[(i + t) % 5], (i + t) % 3 ? MAT.GLOW : MAT.METAL, 4, 6); }
    }
    m.at({ y: h - 0.15 }, () => { for (let i = 0; i < 5; i += 1) { const a = (i / 5) * 6.283; m.face([[Math.sin(a) * 0.62, Math.cos(a) * 0.62 + 0.4, 0], [Math.sin(a - 0.63) * 0.26, Math.cos(a - 0.63) * 0.26 + 0.4, 0], [0, 0.4, 0.2], [Math.sin(a + 0.63) * 0.26, Math.cos(a + 0.63) * 0.26 + 0.4, 0]], '#ffe27a', MAT.GLOW); } });
    m.anchor('lamp', 0, h * 0.4, h * 0.3);
}
export function presents(m) {
    [[-0.7, 0.4, 0.9, 0.7, '#d8343f', '#ffe08a'], [0.4, 0.7, 0.7, 0.9, '#2f8f5a', '#ffffff'], [1.3, 0.2, 0.8, 0.55, '#3f7fd8', '#ffe08a']].forEach(([x, z, w, h, hex, band], i) => m.at({ x, z, ry: i * 0.5 }, () => { m.box(w, h, w, hex, MAT.PLAIN); m.box(w * 0.2, h + 0.02, w * 1.03, band, MAT.PLAIN); m.box(w * 1.03, h + 0.02, w * 0.2, band, MAT.PLAIN); [-1, 1].forEach((k) => ball(m, k * 0.13, h + 0.1, 0, 0.13, band, MAT.PLAIN, 4, 6)); }));
}
export function snowman(m, scarf = '#d8343f') {
    ball(m, 0, 0.82, 0, 0.98, '#f3f8ff', MAT.PLAIN, 9, 16); ball(m, 0, 2.05, 0, 0.7, '#f6faff', MAT.PLAIN, 9, 14); ball(m, 0, 3, 0, 0.5, '#f8fbff', MAT.PLAIN, 8, 12);
    m.at({ y: 2.6 }, () => m.lathe([[0.42, 0], [0.56, 0.06], [0.52, 0.22], [0.36, 0.26]], 12, scarf, MAT.CLOTH));
    m.at({ x: 0.3, y: 2, z: 0.55, rz: 0.2 }, () => m.box(0.24, 0.7, 0.1, scarf, MAT.CLOTH));
    m.at({ y: 3.02, z: 0.46, rx: Math.PI / 2 }, () => m.lathe([[0.09, 0], [0, 0.55]], 7, '#f0862c', MAT.PLAIN));
    [[-0.18, 3.18, 0.43], [0.18, 3.18, 0.43], [0, 2.3, 0.68], [0, 2, 0.71]].forEach(([x, y, z]) => ball(m, x, y, z, 0.07, '#26202a', MAT.PLAIN, 4, 6));
    m.at({ y: 3.36, rz: -0.12 }, () => { m.lathe([[0.62, 0], [0.62, 0.08], [0.4, 0.09]], 14, '#2f2a3a', MAT.PLAIN); m.lathe([[0.4, 0.05], [0.38, 0.62], [0, 0.63]], 14, '#2f2a3a', MAT.PLAIN); m.lathe([[0.41, 0.09], [0.41, 0.22]], 14, scarf, MAT.CLOTH); });
    m.beam([-0.6, 2.2, 0], [-1.5, 2.8, 0.1], 0.09, '#5f4128'); m.beam([0.6, 2.2, 0], [1.45, 2.6, 0.1], 0.09, '#5f4128');
}
function igloo(m) {
    const R = 2.2;
    for (let j = 0; j < 6; j += 1) for (let i = 0; i < 16; i += 1) {
        const a = ((i + (j % 2) * 0.5) / 16) * 6.283; const b = a + 6.283 / 16 * 0.94; const u = (j / 6) * 1.5; const v = ((j + 0.92) / 6) * 1.5;
        const P = (t, w) => [Math.sin(t) * Math.cos(w) * R, Math.sin(w) * R, Math.cos(t) * Math.cos(w) * R];
        m.face([P(a, u), P(b, u), P(b, v), P(a, v)], ['#eaf4ff', '#dcebfb', '#f4f9ff'][(i + j) % 3], MAT.PLAIN);
    }
    m.at({ sy: 0.985, sx: 0.985, sz: 0.985 }, () => m.lathe([[R, 0], [R * 0.86, R * 0.5], [R * 0.5, R * 0.86], [0, R]], 16, '#a9c6e6', MAT.PLAIN));
    m.at({ z: 1.9 }, () => { for (let i = 0; i < 9; i += 1) { const a = Math.PI * (i / 9); const b = Math.PI * ((i + 0.92) / 9); const p = (t, r, z) => [Math.cos(t) * r, Math.sin(t) * r, z]; m.face([p(a, 1.15, 1.2), p(b, 1.15, 1.2), p(b, 1.15, -0.6), p(a, 1.15, -0.6)], '#e4f0fd', MAT.PLAIN); m.face([p(b, 1.15, 1.2), p(a, 1.15, 1.2), p(a, 0.8, 1.2), p(b, 0.8, 1.2)].reverse(), '#f4f9ff', MAT.PLAIN); m.face([[0, 0, 0.6], p(a, 0.82, 0.6), p(b, 0.82, 0.6)], '#ffc668', MAT.LAMP); } });
    m.anchor('lamp', 0, 0.7, 3.4);
}
/** Poles along `line` with a string of pennants (or lights) sagging between them. */
export function bunting(m, line, colours, { h = 4.6, lights = false } = {}) {
    line.forEach((p, i) => {
        m.beam([p[0], p[1] - 0.3, p[2]], [p[0], p[1] + h, p[2]], 0.22, WOOD);
        ball(m, p[0], p[1] + h + 0.12, p[2], 0.2, '#ffd25a', MAT.METAL, 4, 7);
        const q = line[i + 1]; if (!q) return;
        const len = Math.hypot(q[0] - p[0], q[2] - p[2]); const n = Math.max(4, Math.round(len / (lights ? 0.9 : 1.05)));
        const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + h - Math.sin(t * Math.PI) * Math.min(1.3, len * 0.11), p[2] + (q[2] - p[2]) * t];
        for (let k = 0; k < n; k += 1) {
            const a = at(k / n); const b = at((k + 1) / n); m.beam(a, b, 0.055, '#6b4a30');
            const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; const hex = colours[k % colours.length];
            if (lights) { ball(m, c[0], c[1] - 0.16, c[2], 0.24, hex, MAT.GLOW, 4, 6); continue; }
            const u = [a[0] + (b[0] - a[0]) * 0.1, a[1] - 0.02, a[2] + (b[2] - a[2]) * 0.1]; const v = [a[0] + (b[0] - a[0]) * 0.9, b[1] - 0.02, a[2] + (b[2] - a[2]) * 0.9]; const d = [c[0], c[1] - 1.15, c[2] + 0.06];
            m.face([d, v, u], hex, MAT.CLOTH); m.face([u, v, d], shade(hex, 0.8), MAT.CLOTH);
        }
    });
}
export function tent(m) {
    const n = 16; const c = ['#e8434f', '#fff4dc'];
    for (let i = 0; i < n; i += 1) {
        const a = (i / n) * 6.283; const b = ((i + 1) / n) * 6.283; const p = (t, r, y) => [Math.sin(t) * r, y, Math.cos(t) * r]; const hex = c[i % 2];
        m.face([p(a, 2.5, 0), p(b, 2.5, 0), p(b, 2.5, 2.1), p(a, 2.5, 2.1)], hex, MAT.CLOTH);
        m.face([p(a, 2.85, 2), p(b, 2.85, 2), p(b, 0.4, 4.3), p(a, 0.4, 4.3)], hex, MAT.CLOTH);
        m.face([p(a, 2.85, 2), p(b, 2.85, 2), p((a + b) / 2, 2.87, 1.55)].reverse(), i % 2 ? '#ffc94a' : '#7b5be0', MAT.CLOTH);
    }
    m.at({ y: 4.2 }, () => m.lathe([[0.45, 0], [0.3, 0.3], [0, 1]], 10, '#ffc94a', MAT.CLOTH));
    m.beam([0, 5, 0], [0, 6.2, 0], 0.1, WOOD); m.face([[0, 6.2, 0], [0, 5.5, 0], [1.2, 5.85, 0.1]], '#7b5be0', MAT.CLOTH); m.face([[1.2, 5.85, 0.1], [0, 5.5, 0], [0, 6.2, 0]], '#7b5be0', MAT.CLOTH);
    m.face([[-0.7, 0, 2.62], [0.7, 0, 2.62], [0, 2, 2.56]], '#5a2438', MAT.PLAIN);
}
export function maypole(m) {
    const colours = ['#ff5f7e', '#ffd84a', '#5ab8ff', '#7ed06a', '#c98aff', '#ff9a4a'];
    m.lathe([[0.17, 0], [0.13, 6.6]], 9, '#f6ead2', MAT.WOOD); ball(m, 0, 6.8, 0, 0.32, '#ffd25a', MAT.METAL);
    m.at({ y: 6.1 }, () => { for (let i = 0; i < 22; i += 1) { const a = (i / 22) * 6.283; ball(m, Math.sin(a) * 0.72, Math.sin(i * 2) * 0.06, Math.cos(a) * 0.72, 0.21, ['#ff7fa6', '#ffffff', '#ffd84a', '#7fc455'][i % 4], MAT.LEAF, 4, 6); } });
    for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * 6.283; const n = 7; const hex = colours[i % 6];
        const p = (t, w) => { const r = 0.6 + 2.7 * t ** 1.6; const k = a + w * (0.13 / (r * 0.35 + 0.4)) + t * 0.5; return [Math.sin(k) * r, 6 - 5.2 * t ** 0.86, Math.cos(k) * r]; };
        for (let k = 0; k < n; k += 1) { m.beam(p(k / n, 0), p((k + 1) / n, 0), 0.2, hex, MAT.CLOTH); }
    }
}
export function parasol(m, a, b) {
    m.beam([0, 0, 0], [0.2, 3, 0], 0.12, '#f6ead2');
    m.at({ x: 0.2, y: 2.35, rz: -0.09 }, () => { for (let i = 0; i < 10; i += 1) { const u = (i / 10) * 6.283; const v = ((i + 1) / 10) * 6.283; const p = (t, r, y) => [Math.sin(t) * r, y, Math.cos(t) * r]; const hex = i % 2 ? a : b; m.face([p(u, 1.75, 0), p(v, 1.75, 0), p(v, 1, 0.62), p(u, 1, 0.62)], hex, MAT.CLOTH); m.face([p(u, 1, 0.62), p(v, 1, 0.62), [0, 0.9, 0]], hex, MAT.CLOTH); m.face([p(v, 1.75, 0), p(u, 1.75, 0), [0, 0.8, 0]], shade(hex, 0.65), MAT.CLOTH); } ball(m, 0, 0.95, 0, 0.1, a, MAT.PLAIN, 4, 6); });
    m.at({ x: -1.6, y: 0.08, z: 0.7, ry: 0.25 }, () => { for (let i = 0; i < 6; i += 1) m.at({ x: 0, z: -1 + i * 0.4 }, () => m.box(1.1, 0.08, 0.4, i % 2 ? a : '#ffffff', MAT.CLOTH)); });
}
export function sunflower(m, h) {
    m.beam([0, 0, 0], [0.05, h, 0.05], 0.14, '#8fc24a');
    [[0.45, 0.35], [-0.45, 0.55]].forEach(([x, k]) => m.face([[0, h * k, 0], [x, h * k + 0.1, 0.24], [x * 1.6, h * k - 0.05, 0]], '#6fa343', MAT.LEAF));
    m.at({ y: h, z: 0.12, rx: 0.25 }, () => { for (let i = 0; i < 14; i += 1) { const a = (i / 14) * 6.283; m.face([[Math.sin(a - 0.2) * 0.26, Math.cos(a - 0.2) * 0.26, 0.05], [Math.sin(a + 0.2) * 0.26, Math.cos(a + 0.2) * 0.26, 0.05], [Math.sin(a) * 0.72, Math.cos(a) * 0.72, 0]].reverse(), i % 2 ? '#ffc928' : '#ffdb4d', MAT.PLAIN); m.face([[Math.sin(a - 0.2) * 0.26, Math.cos(a - 0.2) * 0.26, 0.05], [Math.sin(a + 0.2) * 0.26, Math.cos(a + 0.2) * 0.26, 0.05], [Math.sin(a) * 0.72, Math.cos(a) * 0.72, 0]], i % 2 ? '#ffc928' : '#ffdb4d', MAT.PLAIN); } m.at({ sz: 0.35 }, () => m.ball(4, 9, () => 0.3, '#6b3f1c', MAT.PLAIN)); });
}
function sailboat(m, { sail = '#fff6e2', stripe = '#e8434f', lights = false } = {}) {
    rowboat(m, lights ? '#8a4a2a' : '#f2e6cc');
    m.beam([0, 0.2, 0], [0, 4.6, 0], 0.12, WOOD);
    if (!lights) { const f = [[0.12, 0.9, 0.04], [1.9, 0.95, 0.35], [0.12, 4.4, 0.04]]; m.face(f, sail, MAT.CLOTH); m.face([...f].reverse(), sail, MAT.CLOTH); const g = [[-0.12, 1.1, 0.04], [-0.12, 3.9, 0.04], [-1.4, 1.1, 0.3]]; m.face(g, stripe, MAT.CLOTH); m.face([...g].reverse(), stripe, MAT.CLOTH); return; }
    // The Christmas boat: strings of light from the mast to bow and stern.
    [[-2.1, 1.25], [2.1, 1.25]].forEach(([x, y]) => { for (let i = 0; i <= 8; i += 1) { const t = i / 8; ball(m, x * t, 4.6 + (y - 4.6) * t - Math.sin(t * 3.14) * 0.25, 0.05, 0.16, i % 2 ? '#ffe08a' : '#8fd0ff', MAT.GLOW, 4, 6); } });
    for (let i = 0; i <= 9; i += 1) { const k = (i / 9) * 2 - 1; const w = 0.8 * Math.max(0, 1 - Math.abs(k) ** 2.4) ** 0.7; ball(m, k * 2.1, 0.78 + k * k * 0.42, w, 0.13, i % 2 ? '#ffe08a' : '#ffffff', MAT.GLOW, 4, 6); }
    m.at({ y: 4.6 }, () => cone(m, 0, 0, 0, 0.3, 0.6, '#ffe27a', MAT.GLOW, 5));
    m.anchor('lamp', 0, 1.6, 1);
}
export function egg(m, a, b, r = 0.55) {
    m.at({ y: r, rz: 0.2, sy: 1.28 }, () => { m.ball(9, 14, () => r, a, MAT.PLAIN); [-0.32, 0, 0.32].forEach((y, i) => m.at({ y: y * r }, () => m.lathe([[r * Math.sqrt(1 - (y - 0.09) ** 2) * 1.015, -0.09 * r], [r * Math.sqrt(1 - (y + 0.09) ** 2) * 1.015, 0.09 * r]], 14, i === 1 ? '#ffffff' : b, MAT.PLAIN))); });
}
function floe(m, r, seed) { const rand = seeded(seed); const pts = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283; const k = r * (0.75 + rand() * 0.4); return [Math.sin(a) * k, 0.14, Math.cos(a) * k * 0.8]; }); pts.forEach((p, i) => { const q = pts[(i + 1) % 9]; m.face([p, q, [0, 0.16, 0]], i % 2 ? '#eef7ff' : '#e2f0fc', MAT.PLAIN); m.face([[p[0], -0.1, p[2]], [q[0], -0.1, q[2]], q, p], '#a9d4ee', MAT.PLAIN); }); }
export function sled(m) { [-0.5, 0.5].forEach((z) => { m.beam([-1.1, 0.12, z], [1, 0.12, z], 0.1, '#b9472f'); m.beam([1, 0.12, z], [1.4, 0.65, z], 0.1, '#b9472f'); }); m.at({ y: 0.35 }, () => m.box(2, 0.12, 1.2, '#d99a52', MAT.WOOD, { bottom: true })); }
export function kiteOnString(m, a, b) {
    m.beam([0, 0, 0], [4.6, 9, -1], 0.035, '#f6ead2');
    m.at({ x: 4.6, y: 9.4, z: -1, rz: -0.5 }, () => { const p = [[0, 1.5, 0], [0.95, 0.3, 0], [0, -1.4, 0], [-0.95, 0.3, 0]]; [[0, 1, a], [1, 2, b], [2, 3, a], [3, 0, b]].forEach(([i, k, hex]) => m.face([p[i], [0, 0.3, 0.22], p[k]], hex, MAT.CLOTH)); for (let i = 0; i < 6; i += 1) m.at({ x: Math.sin(i * 1.2) * 0.25, y: -1.7 - i * 0.42 }, () => m.box(0.42, 0.16, 0.05, i % 2 ? a : b, MAT.CLOTH)); });
}

/** month → [map x, map y, room it needs, draw, turn, scale] on land. */
const ON_LAND = {
    september: [
        ...[[700, 618], [762, 604], [716, 684], [824, 584], [850, 648], [772, 690]].map(([x, y], i) => [x, y, 0, hayBale, i * 0.8, 1.25]),
        ...[[676, 634], [806, 612], [752, 668]].map(([x, y], i) => [x, y, 0, (m) => { m.lathe([[0.75, 0], [0.34, 0.95], [0.62, 1.7], [0, 1.6]], 10, '#e8bf5c', MAT.WHEAT); m.at({ y: 0.88 }, () => m.lathe([[0.38, 0], [0.38, 0.16]], 10, '#b9472f', MAT.CLOTH)); }, i, 1.2])
    ],
    october: [
        ...[[704, 742, 1.15, 1], [748, 764, 0.8, 0], [778, 738, 1, 1], [826, 756, 1.3, 1], [668, 760, 0.7, 0], [862, 736, 0.75, 0], [796, 776, 0.62, 0], [226, 668, 0.75, 1], [1238, 566, 0.8, 1], [1072, 568, 0.7, 1]].map(([x, y, r, lit], i) => [x, y, r, (m) => pumpkin(m, r, { lit: !!lit, hex: ['#f08a24', '#e8742a', '#f6a63a'][i % 3] }), (i % 3 - 1) * 0.3, 1]),
        [734, 716, 1.6, (m) => leafPile(m, 3), 0, 1.1], [262, 672, 1.4, (m) => leafPile(m, 8), 0, 0.9]
    ],
    november: [
        [752, 742, 3, campfire, 0, 1.15], [834, 734, 2, logs, 0.4, 1], [226, 668, 1.6, logs, -0.3, 0.9],
        [682, 758, 1.2, mushrooms, 0, 1], [876, 748, 1, mushrooms, 1, 0.8], [804, 772, 1, mushrooms, 2, 0.7], [1240, 566, 1.4, (m) => leafPile(m, 5), 0, 0.8]
    ],
    december: [
        [252, 672, 2.4, (m) => festiveFir(m, 7), 0, 0.95], [1226, 562, 2, (m) => festiveFir(m, 6), 0.4, 0.85], [764, 752, 2.6, (m) => festiveFir(m, 6.4), 0.8, 0.95],
        [806, 764, 1.4, presents, 0, 1], [288, 680, 1, presents, 0.4, 0.75], [706, 752, 1.6, (m) => snowman(m), 0.2, 0.95]
    ],
    january: [
        [764, 746, 3.4, igloo, 0.15, 1.05], [694, 754, 1.4, (m) => snowman(m, '#3f7fd8'), 0.3, 1], [842, 752, 1.4, (m) => snowman(m, '#e8434f'), -0.3, 0.8], [872, 746, 1, (m) => snowman(m, '#f2b134'), -0.2, 0.55],
        [720, 778, 1, sled, 0.5, 1], [250, 672, 1.3, (m) => snowman(m, '#7b5be0'), 0.2, 0.75], [1234, 566, 1.2, (m) => snowman(m, '#2f8f5a'), 0, 0.65]
    ],
    february: [[764, 748, 3.6, tent, 0.1, 1.05], [250, 674, 2.4, tent, 0, 0.6]],
    march: [[720, 760, 0.8, (m) => kiteOnString(m, '#ff5f5f', '#ffd84a'), 0, 0.95], [812, 752, 0.8, (m) => kiteOnString(m, '#4a9ef0', '#ffffff'), -0.35, 0.8]],
    april: [
        ...[[700, 748, 1.3, '#ff7fa6', '#ffe04a'], [748, 766, 1, '#5ab8ff', '#ffffff'], [792, 744, 1.25, '#ffd84a', '#e65a86'], [838, 764, 1.05, '#8fd06a', '#7b5be0'], [872, 744, 0.9, '#c98aff', '#ffe04a'], [240, 672, 1, '#ff8a4a', '#ffffff'], [1238, 568, 0.95, '#5ad2c0', '#ff7fa6']].map(([x, y, s, a, b], i) => [x, y, s * 0.8, (m) => egg(m, a, b), i, s])
    ],
    may: [[768, 752, 3.6, maypole, 0, 1]],
    june: [
        [716, 796, 1.8, (m) => parasol(m, '#ff5f5f', '#fff4dc'), 0.1, 1], [842, 786, 1.8, (m) => parasol(m, '#3fa7e0', '#fff4dc'), -0.2, 0.95],
        [782, 806, 0.7, (m) => { ball(m, 0, 0.55, 0, 0.55, '#ffffff', MAT.PLAIN, 8, 12); [0, 2.1, 4.2].forEach((a, i) => ball(m, Math.sin(a) * 0.09, 0.57, Math.cos(a) * 0.09, 0.53, ['#ff5f5f', '#ffd84a', '#3fa7e0'][i], MAT.PLAIN, 8, 12)); }, 0, 1],
        ...[[690, 734], [704, 742], [722, 732], [738, 744], [756, 734], [834, 730], [850, 742], [866, 730]].map(([x, y], i) => [x, y, 0.4, (m) => sunflower(m, 2 + (i % 3) * 0.35), (i % 3 - 1) * 0.2, 1.1])
    ],
    summer: [[716, 796, 1.8, (m) => parasol(m, '#22a3b8', '#fff4dc'), 0.1, 1], [842, 786, 1.8, (m) => parasol(m, '#ff8f4a', '#fff4dc'), -0.2, 0.95]]
};
/** month → [map x, map y, draw, turn] on the lake. */
const ON_WATER = {
    december: [[964, 806, (m) => sailboat(m, { lights: true }), 0.25]],
    january: [[930, 812, 2], [1002, 840, 2.4], [968, 770, 1.4], [1060, 800, 1.8], [900, 852, 1.6]].map(([x, y, r], i) => [x, y, (m) => floe(m, r, i + 3), i]),
    may: [[972, 806, (m) => sailboat(m, { stripe: '#5ab8ff' }), 0.3]],
    june: [[950, 800, (m) => sailboat(m), 0.3], [1046, 830, (m) => sailboat(m, { stripe: '#ffc94a' }), -0.4]],
    summer: [[950, 800, (m) => sailboat(m, { stripe: '#22a3b8' }), 0.3]]
};
/** month → strings of pennants or lights: [map points, colours, lights?] */
const STRINGS = {
    september: [[[[196, 656], [276, 634], [350, 620]], ['#e8434f', '#ffc94a', '#4a9ef0', '#7ed06a']]],
    december: [[[[190, 658], [272, 634], [352, 618]], LIGHTS, true], [[[1096, 548], [1168, 540], [1240, 530]], ['#ffe08a', '#fff6d6'], true]],
    february: [[[[686, 726], [764, 706], [848, 722]], ['#e8434f', '#ffc94a', '#7b5be0', '#4ac0a0', '#ff8ad0']], [[[196, 656], [276, 634], [350, 620]], ['#7b5be0', '#ffc94a', '#ff8ad0', '#4ac0a0']]],
    march: [[[[196, 656], [276, 634], [350, 620]], ['#3f8fd6', '#ffffff']]],
    may: [[[[196, 656], [276, 634], [350, 620]], ['#ff7fa6', '#ffffff', '#ffd84a', '#7ed06a']]],
    june: [[[[196, 656], [276, 634], [350, 620]], ['#ff5f5f', '#ffd84a', '#3fa7e0', '#ffffff']], [[[1096, 548], [1168, 540], [1240, 530]], ['#ffc94a', '#e8434f', '#ffffff']]]
};

/** The month's pieces as one mesh, the ground they need and the lamps they light. */
export function buildMonthProps(month, { drop, level }) {
    const m = new Mesh(30000);
    const solid = [];
    const big = 1.32; // a little larger than life, so the back of the class can see them
    // The deer of the lakeside meadow stay the whole year.
    [...(ON_LAND[month] || []), ...HERD].forEach(([sx, sy, room, draw, ry = 0, s = 1]) => {
        const at = drop(sx, sy);
        if (room) solid.push({ x: at.x, z: at.z, r: room * big });
        m.at({ x: at.x, y: at.y - 0.05, z: at.z, ry, s: s * big }, () => draw(m));
    });
    (ON_WATER[month] || []).forEach(([sx, sy, draw, ry = 0]) => m.at({ ...level(sx, sy), ry, s: 1.2 }, () => draw(m)));
    (STRINGS[month] || []).forEach(([points, colours, lights]) => bunting(m, points.map(([sx, sy]) => { const p = drop(sx, sy); solid.push({ x: p.x, z: p.z, r: 0.6 }); return [p.x, p.y, p.z]; }), colours, { lights: !!lights }));
    return { mesh: m, solid, lamps: m.anchors.filter((a) => a.name === 'lamp').map((a) => a.at) };
}
