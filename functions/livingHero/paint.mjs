// functions/livingHero/paint.mjs: colours one sculpted picture. The familiars and the Living Heroes use the same
// formula, and so does the server when it paints a hero's portrait. Only numbers here.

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
 * @param {{ data: Uint8ClampedArray, colour: number[], on: number[] } | null} dye a pattern as big as the layer (its alpha) and the colour it brings to the channels `on`
 */
export function paintLayer(sheet, band, at, tint, marks = [], shiny = false, target = null, dye = null) {
    const [X, Y, w, h] = at; const src = sheet.data; const sw = sheet.w; const out = target || new Uint8ClampedArray(w * h * 4);
    const [A, B, C, D] = tint; const dyed = [0, 1, 2, 3].map((i) => (dye?.on.includes(i) ? 1 : 0));
    for (let y = 0; y < h; y++) {
        let p = ((Y + y) * sw + X) * 4; let q = y * w * 4; const t = band * sw * 4;
        for (let x = 0; x < w; x++, p += 4, q += 4) {
            const alpha = src[p + 3]; if (!alpha) { out[q + 3] = 0; continue; }
            const a = src[p + t] / 255; const b = src[p + t + 1] / 255; const c = src[p + t + 2] / 255; let d = 1 - a - b - c; if (d < 0.02) d = 0;
            let r = a * A[0] + b * B[0] + c * C[0] + d * D[0]; let g = a * A[1] + b * B[1] + c * C[1] + d * D[1]; let u = a * A[2] + b * B[2] + c * C[2] + d * D[2];
            if (dye) { const s = (dye.data[q + 3] / 255) * Math.min(1, a * dyed[0] + b * dyed[1] + c * dyed[2] + d * dyed[3]); if (s > 0.01) { r += (dye.colour[0] - r) * s; g += (dye.colour[1] - g) * s; u += (dye.colour[2] - u) * s; } }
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
