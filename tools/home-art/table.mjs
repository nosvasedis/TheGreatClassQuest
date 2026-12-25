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
/** A cut-glass well of blue ink with a gilt lip. */
function inkwell(m) {
    m.lathe([[5.5, 0], [5.9, 0.7], [5.5, 1.9], [3.7, 3.7], [3, 3.9]], 8, '#3a5fb4', MAT.PLAIN, { flat: true });
    m.lathe([[3, 3.8], [3.35, 4.1], [3.35, 4.7], [2.9, 4.95], [2.5, 4.8], [2.4, 4]], 40, GILT, MAT.METAL);
    m.lathe([[2.5, 4.15], [0, 4.17]], 30, '#24306e', MAT.PLAIN);
}
/** A goose feather lying on the wood: a cut nib at the origin, a bent shaft, and a vane made of single barbs. */
function quill(m) {
    const rand = seeded(23); const L = 41; const VANE = 0.27;
    const spine = (t) => [t * L, 8.4 * t * t - 3 * t, 0.4 + 1.1 * Math.sin(t * Math.PI * 0.7)];
    const along = (t) => Math.atan2(16.8 * t - 3, L);
    const mix = (a, b, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
    const up = (pts, hex) => { const [a, b, c] = pts; const z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); m.face(z > 0 ? pts : [...pts].reverse(), hex, MAT.PLAIN); };
    const count = 120; const splits = { '-1': [46, 80], 1: [62, 94] };
    [-1, 1].forEach((side) => {
        for (let i = 0; i < count; i += 1) {
            const v = i / (count - 1); const t = VANE + (1 - VANE) * v; const down = Math.max(0, 1 - v / 0.16); const [x, y, z] = spine(t);
            const gap = splits[side].reduce((g, at) => (i >= at && i < at + 4 ? 1 - (i - at) / 4 : g), 0);
            const reach = (side > 0 ? 6.6 : 4.7) * Math.min(1, 0.62 + v * 2.4) * (1 - 0.62 * v ** 3.2) * (1 - gap * 0.2) * (0.97 + rand() * 0.06) * (1 - down * rand() * 0.3);
            const lean = along(t) + side * ((0.98 - 0.8 * v ** 1.7) + down * (rand() * 0.75 - 0.15) + gap * 0.1); const curl = -side * (0.34 - down * 0.6);
            const hex = mix('#fbf3e0', '#3f6fd0', Math.min(1, Math.max(0, (v - 0.3) / 0.62)) ** 1.2); const tone = shade(hex, 0.965 + rand() * 0.06);
            const wide = ((L * (1 - VANE)) / count) * (down ? 1.25 : 1.6); let from = null;
            for (let j = 0; j <= 4; j += 1) {
                const k = j / 4; const a = lean + curl * k; const w = (wide * (1 - 0.72 * k ** 3)) / 2; const d = reach * k;
                const c = [x + Math.cos(lean + curl * k * 0.5) * d, y + Math.sin(lean + curl * k * 0.5) * d, z + 0.75 * Math.sin(k * 2.2) - 0.5 * k + 0.004 * i];
                const now = [[c[0] - Math.sin(a) * w, c[1] + Math.cos(a) * w, c[2]], [c[0] + Math.sin(a) * w, c[1] - Math.cos(a) * w, c[2] + 0.05]];
                if (from) up([from[0], from[1], now[1], now[0]], tone);
                from = now;
            }
        }
    });
    const rail = (t) => { const [x, y, z] = spine(t); const a = along(t); const w = 0.52 * (1 - t) ** 0.75 + 0.05; const n = [-Math.sin(a) * w, Math.cos(a) * w]; return [[x + n[0], y + n[1], z + 0.45], [x, y, z + 0.6 + w * 0.8], [x - n[0], y - n[1], z + 0.45]]; };
    for (let i = 0; i < 48; i += 1) { const t = i / 48; const p = rail(t); const q = rail((i + 1) / 48); const hex = mix('#e9c583', '#fffaf0', Math.min(1, t * 3)); up([p[0], p[1], q[1], q[0]], hex); up([p[1], p[2], q[2], q[1]], shade(hex, 0.86)); }
    // The nib: a gold collar, two shoulders and the slit the ink runs down.
    const nib = [[1.6, 0.62], [0.9, 0.78], [-1.2, 0.72], [-2.6, 0.4], [-4.6, 0.04]];
    nib.slice(1).forEach(([x, w], i) => { const [x0, w0] = nib[i]; const z = (d) => 0.75 + Math.min(1.1, d * 1.1); up([[x0, -0.16, z(w0)], [x0, 0.0, z(w0)], [x, 0.0, z(w)], [x, -0.02, z(w)]], '#5b3a16'); [-1, 1].forEach((k) => up([[x0, 0.03 * k, z(w0)], [x0, k * w0 - 0.16, 0.7], [x, k * w - 0.06, 0.7], [x, 0.03 * k, z(w)]], k > 0 ? '#ffd873' : '#d99a35')); });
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
    m.at({ x: 85.2, y: 26.4, rz: -1.64, s: 0.9 }, () => quill(m)); m.at({ x: -88, y: -34, rz: 0.24, s: 0.95 }, () => letter(m));
    [[-90, 4, 0], [-86.4, 7.4, 0], [-88.4, 5.6, 0.5], [-84.6, 2.2, 0], [-91.4, -1.6, 0], [84, -20, 0], [88.6, -17.6, 0]].forEach(([x, y, z]) => coin(m, x, y, z));
    gem(m, 86, -37, 3.6, '#ff5c7a'); gem(m, 91.6, -31.6, 2.5, '#6fc3ff'); gem(m, 80.6, -43, 2.2, '#8fe08a'); gem(m, -82.4, 12, 2, '#b98cf2'); });
    return { look: { ...lookOf('may'), snow: 0 }, meshes: [m], plants: [], lamps: m.anchors.filter((a) => a.name === 'lamp').map((a) => a.at), anchors: [], golden: { sun: [2.1, 1.62, 1.24], sky: [0.52, 0.48, 0.52] }, night: { sun: [0.8, 0.76, 0.86], sky: [0.34, 0.34, 0.44], bounce: [0.14, 0.09, 0.07], haze: [0.115, 0.13, 0.33], lamps: 1 } };
}
