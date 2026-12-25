// The light studio of the Quest cursor: paints a form from shapes.mjs into pixels. One lamp, up and
// to the left. Glass, gold and a soft shadow; nothing is drawn as a line.
import { star } from './shapes.mjs';

const LIGHT = [-.52, -.62, .587];
const HALF = (() => { const v = [LIGHT[0], LIGHT[1], LIGHT[2] + 1], l = Math.hypot(...v); return v.map(n => n / l); })();
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = value => [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16));
const ramp = (...stops) => { const list = stops.map(([p, c]) => [p, hex(c)]); return t => {
    for (let i = 1; i < list.length; i++) if (t <= list[i][0]) return mix3(list[i - 1][1], list[i][1], clamp((t - list[i - 1][0]) / (list[i][0] - list[i - 1][0])));
    return list.at(-1)[1];
}; };
const NIGHT = ramp([0, '#1d0f6e'], [.35, '#3b20b4'], [.62, '#6443ee'], [.82, '#9f8cff'], [1, '#dcd6ff']);
const ROSE = ramp([0, '#7b2a6b'], [.35, '#b04587'], [.62, '#dd6f9f'], [.82, '#ffa9c0'], [1, '#ffe0e8']);
const GOLD = ramp([0, '#8f4a08'], [.3, '#cf7d0d'], [.55, '#f7ad1c'], [.8, '#ffd95e'], [1, '#fff8d6']);
const RIM = ramp([0, '#d9860f'], [.35, '#ffbb33'], [.65, '#ffe08a'], [1, '#fffbe6']);
const SHADOW = hex('#1a0f45');

const E = .3;
function normal(h, x, y, k = 1) {
    const nx = -(h(x + E, y) - h(x - E, y)) / (2 * E) * k, ny = -(h(x, y + E) - h(x, y - E)) / (2 * E) * k;
    const l = Math.hypot(nx, ny, 1);
    return [nx / l, ny / l, 1 / l];
}
const lit = n => n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
const shine = (n, p) => Math.max(0, n[0] * HALF[0] + n[1] * HALF[1] + n[2] * HALF[2]) ** p;
const add = (c, light, k) => [c[0] + light[0] * k, c[1] + light[1] * k, c[2] + light[2] * k];

function goldAt(layer, x, y, d) {
    const n = normal(layer.h, x, y, 1.1);
    const edge = smooth(-.75 * Math.min(1, layer.size || 1), 0, d);
    let c = GOLD(clamp(.2 + lit(n) * .78 + (layer.bright || 0) * .2 - edge * .42));
    c = add(c, [255, 250, 225], shine(n, 26) * .55);
    return c;
}
function glassAt(layer, x, y, d, heart, sheen, edge) {
    const size = layer.size || 1, rim = layer.rim * size * edge;
    // The thin gold edge: bright toward the lamp, deep on the far side.
    if (d > -rim) {
        const gx = layer.d(x + E, y) - layer.d(x - E, y), gy = layer.d(x, y + E) - layer.d(x, y - E), l = Math.hypot(gx, gy) || 1;
        return [...RIM(clamp(.56 - (gx * .64 + gy * .77) / l * .44)), 1];
    }
    const sand = layer.sand?.(x, y);
    const n = normal(layer.h, x, y);
    if (sand) return [...add(GOLD(clamp(.45 + lit(n) * .4)), [90, 70, 20], sand - 1), 1];
    const inner = smooth(0, 2.2, -d - rim);
    const tone = clamp(.02 + lit(n) * .86 * (.72 + .28 * inner));
    let c = NIGHT(tone);
    if (layer.rose) c = mix3(c, ROSE(tone), layer.rose);
    // Light that has passed through the glass gathers on the side away from the lamp.
    c = add(c, layer.rose ? [90, 40, 50] : [30, 105, 190], Math.max(0, n[0] * .6 + n[1] * .75) * .62);
    if (heart?.r > .3) c = add(c, [255, 176, 60], Math.exp(-(((x - heart.x) ** 2 + (y - heart.y) ** 2) / (heart.r * 1.45) ** 2)) * .42 * heart.glow);
    c = add(c, [255, 255, 255], shine(n, 34) * .72);
    if (sheen !== undefined) c = add(c, [255, 250, 230], Math.exp(-(((x * .7 + y * .72 - sheen) / 1.7) ** 2)) * .85);
    return [...c, layer.clear ?? 1];
}

/** RGBA bytes of a form, `px` wide. The aiming point sits at form.hot on a 32-unit board. */
export function paint(made, px, samples = Math.max(3, Math.round(192 / px))) {
    const [hx, hy] = made.hot, out = Buffer.alloc(px * px * 4), unit = 32 / px;
    const edge = px <= 40 ? 1.28 : px <= 48 ? 1.15 : 1; // a fuller gold edge where there are few pixels to hold it
    const heart = made.heart?.r > .3 ? made.heart : null;
    const heartD = heart && star(heart.x, heart.y, heart.r, heart.turn || 0, .52);
    const layers = [...(made.under || []), ...made.layers, ...(made.over || []),
        ...(heart ? [{ mat: 'gold', bright: .35 + .25 * heart.glow, d: heartD, h: (x, y) => Math.max(0, -heartD(x, y)) * .95 }] : []), ...(made.charm || [])];
    const all = (x, y) => { let d = Infinity; for (const layer of layers) d = Math.min(d, layer.d(x, y)); return d; };
    for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) {
        if (all((i + .5) * unit - hx, (j + .5) * unit - hy) > 4) continue;
        let r = 0, g = 0, b = 0, a = 0;
        for (let v = 0; v < samples; v++) for (let u = 0; u < samples; u++) {
            const x = (i + (u + .5) / samples) * unit - hx, y = (j + (v + .5) / samples) * unit - hy;
            // A soft shadow below, and a breath of dusk all round for white pages.
            let alpha = Math.max(.42 * smooth(1.9, -1, all(x - .55, y - 1.15)), .2 * smooth(1.1, -.2, all(x, y)));
            const border = Math.min(x + hx, y + hy, 32 - x - hx, 32 - y - hy);
            alpha *= clamp(border / .8);
            let color = SHADOW;
            for (const layer of layers) {
                const d = layer.d(x, y);
                if (d >= 0) continue;
                const [cr, cg, cb, ca = 1] = layer.mat === 'glass' ? glassAt(layer, x, y, d, heart, made.sheen, edge) : [...goldAt(layer, x, y, d), 1];
                const total = ca + alpha * (1 - ca);
                color = [cr, cg, cb].map((n, k) => (clamp(n, 0, 255) * ca + color[k] * alpha * (1 - ca)) / total);
                alpha = total;
            }
            r += color[0] * alpha; g += color[1] * alpha; b += color[2] * alpha; a += alpha;
        }
        const at = (j * px + i) * 4, n = samples * samples;
        if (a > 0) { out[at] = r / a; out[at + 1] = g / a; out[at + 2] = b / a; out[at + 3] = Math.round(a / n * 255); }
    }
    return out;
}
