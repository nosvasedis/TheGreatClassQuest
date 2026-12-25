// features/familiarArt/paint.mjs — paints one child's familiar from the sculpted pictures. Each picture holds,
// for every spot: the light on it, how much of each of the child's colours it takes, and what never changes
// (nose, gold, sparkle). Runs in a worker (worker.js); only canvases and numbers here, no page.

import { fileOf, NECK, HEAD, eyesAt, KIN_ORDER, TAILLESS } from './names.mjs';

const LIN = new Float32Array(256); const SQ = new Float32Array(256); const FIX = new Float32Array(256);
for (let i = 0; i < 256; i++) { LIN[i] = (i / 255) ** 2.2; SQ[i] = (i / 255) ** 2 * 1.8; FIX[i] = (i / 255) ** 2; }
const OUT = new Uint8ClampedArray(2049); for (let i = 0; i <= 2048; i++) OUT[i] = Math.round(255 * (i / 2048) ** (1 / 2.2));
export const linear = (hex) => { const n = parseInt(String(hex).slice(1, 7), 16) || 0; return [LIN[(n >> 16) & 255], LIN[(n >> 8) & 255], LIN[n & 255]]; };

/**
 * One layer in the child's colours.
 * @param {{ data: Uint8ClampedArray, w: number }} sheet three bands under each other, `band` pixels tall
 * @param {number[]} at x, y, w, h on the sheet
 * @param {number[][]} tint four linear colours
 * @param {{ data: Uint8ClampedArray, w: number, at: number[], ch: number, colour: number[] }[]} marks half-size masks
 */
export function paintLayer(sheet, band, at, tint, marks = [], shiny = false, target = null) {
    const [X, Y, w, h] = at; const src = sheet.data; const sw = sheet.w; const out = target || new Uint8ClampedArray(w * h * 4);
    const [A, B, C, D] = tint;
    for (let y = 0; y < h; y++) {
        let p = ((Y + y) * sw + X) * 4; let q = y * w * 4; const t = band * sw * 4;
        for (let x = 0; x < w; x++, p += 4, q += 4) {
            const alpha = src[p + 3]; if (!alpha) { out[q + 3] = 0; continue; }
            const a = src[p + t] / 255; const b = src[p + t + 1] / 255; const c = src[p + t + 2] / 255; let d = 1 - a - b - c; if (d < 0.02) d = 0;
            let r = a * A[0] + b * B[0] + c * C[0] + d * D[0]; let g = a * A[1] + b * B[1] + c * C[1] + d * D[1]; let u = a * A[2] + b * B[2] + c * C[2] + d * D[2];
            for (let i = 0; i < marks.length; i++) {
                const m = marks[i]; const fx = Math.min(m.at[2] - 1.001, x * m.k); const fy = Math.min(m.at[3] - 1.001, y * m.k); const x0 = fx | 0; const y0 = fy | 0; const kx = fx - x0; const ky = fy - y0;
                const o = ((m.at[1] + y0) * m.w + m.at[0] + x0) * 4 + m.ch; const down = m.w * 4;
                let s = ((m.data[o] * (1 - kx) + m.data[o + 4] * kx) * (1 - ky) + (m.data[o + down] * (1 - kx) + m.data[o + down + 4] * kx) * ky) / 255;
                if (s < 0.03) continue; s = s * s * (3 - 2 * s);
                r += (m.colour[0] - r) * s; g += (m.colour[1] - g) * s; u += (m.colour[2] - u) * s;
            }
            const f = 2 * t; let R = r * SQ[src[p]] + FIX[src[p + f]]; let G = g * SQ[src[p + 1]] + FIX[src[p + f + 1]]; let U = u * SQ[src[p + 2]] + FIX[src[p + f + 2]];
            if (shiny) { const l = (SQ[src[p]] + SQ[src[p + 1]] + SQ[src[p + 2]]) / 3; const wave = (x * 0.9 + y * 1.4) / Math.max(60, w) * 5; const k = 0.16 * l * (a + b); R += k * (0.6 + 0.5 * Math.sin(wave)); G += k * (0.6 + 0.5 * Math.sin(wave + 2.1)); U += k * (0.6 + 0.5 * Math.sin(wave + 4.2)); }
            const top = Math.max(R, G, U); const k = (1.06 / (1 + top * 0.16)) * 2048;
            const oR = OUT[Math.min(2048, R * k) | 0]; const oG = OUT[Math.min(2048, G * k) | 0]; const oU = OUT[Math.min(2048, U * k) | 0]; const grey = oR * 0.3 + oG * 0.59 + oU * 0.11;
            out[q] = grey + (oR - grey) * 1.12; out[q + 1] = grey + (oG - grey) * 1.12; out[q + 2] = grey + (oU - grey) * 1.12; out[q + 3] = alpha;
        }
    }
    return out;
}

const LEAF = ['#5fae3a', '#2f7a2c', '#cfe8a8', '#f2c14e'];
/** The four colours a worn thing takes. */
function clothes(kind, paint) {
    if (kind === 'own') return [paint.main, paint.second, paint.belly, paint.accent];
    if (kind === 'leaf') return LEAF;
    return [kind === 'cloth' ? paint.cloth : paint.key, paint.second, paint.belly, paint.accent];
}

/** The names of the sheets a picture is painted from; small pictures come from small sheets. */
export function sheetsFor(recipe, small) {
    return filesFor(recipe).map((file) => `${recipe.species}-${recipe.egg ? 'egg' : recipe.form}_${file}${small ? '-s' : ''}`);
}
/** Every file a recipe needs, so a picture loads nothing it does not show. */
export function filesFor(recipe) {
    if (recipe.egg) return [`egg${recipe.design}`];
    return [...new Set(partsOf(recipe).flatMap(([, layers]) => layers.map(([file]) => file)))];
}

/** The moving parts, back to front, with the pictures laid on each: [part, [[file, layer, colours, marks]...]] */
export function partsOf(recipe) {
    const p = recipe.paint; const own = [p.main, p.second, p.belly, p.accent]; const eye = [p.eye, p.second, p.belly, p.accent];
    const paints = { second: p.second, accent: p.accent, belly: p.belly, dusk: p.dusk };
    const coat = recipe.coat.map(([id, colour]) => [id, paints[colour]]); const face = [...coat.filter(([id]) => id !== 17), ...recipe.face.map(([id, colour]) => [id, paints[colour]])];
    const H = `head${recipe.head}`; const B = `body${recipe.body}`; const bands = (leg) => (recipe.on.legs.length ? [['gold', `bands_${leg}`, own, []]] : []);
    const kin = KIN_ORDER.indexOf(recipe.kinWings) >= 0; const leg = (name) => [name, [['base', name, own, coat], ...bands(name)]];
    const worn = (list, order) => [...list].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([name, kind]) => [name.startsWith('kin_') ? `crown_${name.split('_')[1]}` : name, kind]).map(([name, kind]) => [fileOf(name), name, clothes(kind, p), []]);
    return [
        ['tail', recipe.kinTail ? [['kinTail', `tail_${recipe.kinTail}`, own, []]] : recipe.tail < 3 && TAILLESS.has(`${recipe.species}-${recipe.form}`) ? [] : [[`tail${recipe.tail}`, 'tail', own, coat]]],
        ['wingF', kin ? [['kinWings', `wingF_${recipe.kinWings}`, own, []]] : [[recipe.wings ? `wings${recipe.wings}` : 'base', 'wingF', own, []]]],
        leg('legFF'), leg('legFB'),
        ['body', [[B, 'body', own, coat]]],
        leg('legNB'), leg('legNF'),
        ['cloth', worn(recipe.on.body, NECK)],
        ['wingN', kin ? [['kinWings', `wingN_${recipe.kinWings}`, own, []]] : [[recipe.wings ? `wings${recipe.wings}` : 'base', 'wingN', own, []]]],
        ['head', [[H, 'head', own, face]]],
        ['eyes', [[...eyesAt(recipe.eyes), eye, []]]],
        ['lids', [['base', 'eyes_lids', own, []]]],
        ['hat', worn(recipe.on.head, HEAD)]
    ];
}
