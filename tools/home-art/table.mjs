/**
 * The table the storybook lies on (sign-in screen), seen from above: old oak boards, a candle, an
 * inkwell and quill, a sealed letter, coins and gems. Everything small stands in the outer strips,
 * because the book covers the middle. Painted offline by render.mjs into assets/storybook. Pure.
 */
import { MAT, Mesh, seeded, shade } from '../../features/questWorld/land/meshKit.mjs';
import { lookOf } from '../../features/questWorld/monthLook.mjs';

const GILT = '#f2bd4a';
const UP = 60; // crystals darken below the ground line, so the whole table stands above it
export const TABLE_VIEW = (() => { const far = 380; const h = 108; return { eye: [0, UP, far], forward: [0, 0, -1], fov: (Math.atan(h / 2 / far) * 360) / Math.PI, width: 1920, height: 1080, sprite: true, shadow: 4096, sun: { centre: [0, UP, 0], w: 210, h: 170 } }; })();

/** A round thing lying flat: its profile turns about the line to the viewer. */
const flat = (m, at, draw) => m.at(at, () => m.at({ rx: Math.PI / 2 }, draw));
const starFace = (m, r, z, hex) => { for (let i = 0; i < 10; i += 1) { const p = (j) => { const a = Math.PI / 2 + (j / 10) * 2 * Math.PI; const d = j % 2 ? r * 0.45 : r; return [Math.cos(a) * d, Math.sin(a) * d, z]; }; m.face([[0, 0, z + r * 0.34], p(i), p(i + 1)], hex, MAT.METAL); } };

function boards(m) {
    const rand = seeded(5); const tones = ['#a37c5e', '#987256', '#ab8566', '#9e7759', '#916b50'];
    for (let i = 0, y = -56; y < 56; i += 1) {
        const h = 12.4 + rand() * 2.6; let x = -100 - rand() * 60;
        while (x < 100) {
            const w = 82 + rand() * 46; const hex = shade(tones[Math.floor(rand() * 5)], 0.95 + rand() * 0.1); const a = x + 0.12; const b = x + w - 0.12; const c = y + 0.16; const d = y + h - 0.16; const e = 0.42; const o = rand() * 40;
            const uv = (px, py) => [(px + o) * 0.06 - px * 0.235, 9 + o + (py - y) * 1.5]; // plaster's soft noise, drawn out along the board, reads as grain
            const f = (pts) => m.face(pts, hex, MAT.PLASTER, pts.map((p) => uv(p[0], p[1])));
            f([[a + e, c + e, 0], [b - e, c + e, 0], [b - e, d - e, 0], [a + e, d - e, 0]]);
            f([[a, c, -0.6], [b, c, -0.6], [b - e, c + e, 0], [a + e, c + e, 0]]); f([[b, d, -0.6], [a, d, -0.6], [a + e, d - e, 0], [b - e, d - e, 0]]);
            f([[a, d, -0.6], [a, c, -0.6], [a + e, c + e, 0], [a + e, d - e, 0]]); f([[b, c, -0.6], [b, d, -0.6], [b - e, d - e, 0], [b - e, c + e, 0]]);
            x += w;
        }
        y += h;
    }
    m.face([[-120, -70, -0.7], [120, -70, -0.7], [120, 70, -0.7], [-120, 70, -0.7]], '#2c160b', MAT.PLAIN);
}

function candle(m) {
    m.lathe([[7.4, 0], [7.6, 0.5], [7.2, 0.9], [5.6, 0.5], [3.4, 0.6], [3, 1.6], [2.5, 2.2]], 44, '#d9a441', MAT.METAL);
    m.at({ x: 8.6, y: 0.5 }, () => m.at({ rx: Math.PI / 2 }, () => m.lathe([[1.5, -0.4], [2.2, -0.2], [2.2, 0.2], [1.5, 0.4]], 22, '#d9a441', MAT.METAL)));
    m.at({ y: 1.8 }, () => m.lathe([[2.4, 0], [2.3, 4], [2.1, 4.5], [1.5, 4.2], [0, 4]], 28, '#fbeccb', MAT.PLAIN));
    m.at({ y: 5.6 }, () => m.lathe([[0.15, 0], [0.95, 0.8], [0.6, 2], [0, 3.4]], 16, '#ffcf6e', MAT.LAMP));
    m.anchor('lamp', 0, 10, 0);
}
function inkwell(m) {
    m.lathe([[5.4, 0], [5.6, 0.6], [5.2, 2.6], [4, 3.6], [2.7, 3.9], [2.7, 4.8], [3.1, 5], [3.1, 5.4], [2.3, 5.4], [2.2, 4.4]], 40, '#3d5f9c', MAT.CRYSTAL);
    m.at({ y: 4.9 }, () => m.lathe([[3.05, 0], [3.35, 0.2], [3.35, 0.6], [2.4, 0.7]], 40, GILT, MAT.METAL)); m.at({ y: 4.5 }, () => m.lathe([[2.35, 0], [0, 0.02]], 30, '#1d2450', MAT.WATER));
}
/** A feather lying on the wood, its tip to the left. */
function quill(m, hex) {
    const n = 26; const L = 34; const w = (t) => 3.3 * Math.sin(Math.min(1, Math.max(0, (t - 0.2) / 0.8)) ** 0.75 * Math.PI) ** 0.75 + 0.02; const y = (t) => 3.4 * t * t; const z = (t) => 0.7 + 1.6 * t;
    for (let i = 0; i < n; i += 1) { const a = i / n; const b = (i + 1) / n; [-1, 1].forEach((k) => { const tone = shade(hex, (k > 0 ? 1.06 : 0.9) * (0.95 + 0.07 * (i % 3))); const p = [[a * L, y(a), z(a) + 0.45], [b * L, y(b), z(b) + 0.45], [b * L - 1.4, y(b) + k * w(b), z(b)], [a * L - 1.4, y(a) + k * w(a), z(a)]]; m.face(k > 0 ? p : [...p].reverse(), tone, MAT.PLAIN); }); m.beam([a * L, y(a), z(a) + 0.5], [b * L, y(b), z(b) + 0.5], 0.42 * (1.15 - a), '#fff3d6', MAT.PLAIN); }
    m.beam([-2.6, 0, 0.5], [0, 0, 1], 0.34, GILT, MAT.METAL);
}
function letter(m) {
    const w = 11; const h = 7.4; m.at({ y: -h / 2 }, () => m.face([[-w, 0, 0.5], [w, 0, 0.5], [w, h * 2 - 1, 0.5], [-w, h * 2 - 1, 0.5]], '#f3e2b8', MAT.PLAIN));
    const t = h * 1.5 - 1; const b = -h / 2; m.face([[-w, t, 0.55], [0, t - 8, 1], [w, t, 0.55]], '#fbeecb', MAT.PLAIN); m.face([[-w, b, 0.52], [w, b, 0.52], [0, b + 7.4, 0.86]], '#ecd7a6', MAT.PLAIN);
    flat(m, { y: t - 8, z: 0.9 }, () => m.lathe([[2.7, 0], [2.9, 0.4], [2.5, 0.8], [2, 0.6], [0, 0.6]], 26, '#b8273a', MAT.PLAIN)); m.at({ y: t - 8, z: 1.5 }, () => starFace(m, 1.5, 0, '#e0596a'));
}
const coin = (m, x, y, z, r = 2.3) => { flat(m, { x, y, z }, () => m.lathe([[r, 0], [r * 1.02, 0.25], [r * 0.95, 0.5], [r * 0.8, 0.42], [0, 0.42]], 30, GILT, MAT.METAL)); m.at({ x, y, z: z + 0.42 }, () => starFace(m, r * 0.5, 0, '#ffd977')); };
const gem = (m, x, y, r, hex) => flat(m, { x, y, z: 0, ry: 0.3 }, () => m.lathe([[r * 0.7, 0], [r, r * 0.35], [r * 0.6, r * 0.8], [0, r * 0.84]], 8, hex, MAT.CRYSTAL, { flat: true }));

export function tablePlan() {
    const m = new Mesh(60000); m.at({ y: UP }, () => { boards(m);
    flat(m, { x: -87, y: 38 }, () => candle(m)); flat(m, { x: 87, y: 39 }, () => inkwell(m));
    m.at({ x: 71, y: 15, rz: 0.92, s: 0.98 }, () => quill(m, '#5f86c9')); m.at({ x: -88, y: -34, rz: 0.24, s: 0.95 }, () => letter(m));
    [[-90, 4, 0], [-86.4, 7.4, 0], [-88.4, 5.6, 0.5], [-84.6, 2.2, 0], [-91.4, -1.6, 0], [84, -20, 0], [88.6, -17.6, 0]].forEach(([x, y, z]) => coin(m, x, y, z));
    gem(m, 86, -37, 3.6, '#ff5c7a'); gem(m, 91.6, -31.6, 2.5, '#6fc3ff'); gem(m, 80.6, -43, 2.2, '#8fe08a'); gem(m, -82.4, 12, 2, '#b98cf2'); });
    return { look: { ...lookOf('may'), snow: 0 }, meshes: [m], plants: [], lamps: m.anchors.filter((a) => a.name === 'lamp').map((a) => a.at), anchors: [], golden: { sun: [2.1, 1.62, 1.24], sky: [0.52, 0.48, 0.52] }, night: { sun: [0.8, 0.76, 0.86], sky: [0.34, 0.34, 0.44], bounce: [0.14, 0.09, 0.07], haze: [0.115, 0.13, 0.33], lamps: 1 } };
}
