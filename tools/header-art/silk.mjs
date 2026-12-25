/**
 * Paints the light on the tab headers' silk: white where a fold catches it, dark where it turns away,
 * see-through everywhere else, so one picture works on every tab's colour.
 *   node tools/header-art/silk.mjs            writes assets/tab-headers/silk-{wide,phone}.webp
 * The folds follow ui/tabs/valance.mjs#hemY. Change a swag there, then run this again.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { SWAGS, hemY } from '../../ui/tabs/valance.mjs';

const OUT = new URL('../../assets/tab-headers/', import.meta.url);
const SIZES = { wide: [1000, 106], phone: [480, 124] };
const LIGHT = norm([-0.34, -0.66, 0.67]);
const HALF = norm([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);

function norm(v) { const l = Math.hypot(...v); return v.map((n) => n / l); }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rand = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
/** Smooth noise along one line. */
const noise = (x, seed) => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return rand(i + seed * 57) * (1 - t) + rand(i + 1 + seed * 57) * t; };

/** How far the cloth stands out at (x, y), both in the 1000 x 100 box; `px` = pixels per unit of height. */
function height(shape, x, y) {
    const swags = SWAGS[shape];
    const i = Math.max(0, swags.findIndex((s) => x <= s[4]));
    const [x0, , , , x1] = swags[i];
    const u = (x - x0) / (x1 - x0);
    const s = y / hemY(shape, x);
    const belly = 4 * u * (1 - u);
    // Folds that hang from gather to gather, each a shallower copy of the hem; tighter near the hem.
    // They wander on the way, and meet their neighbours again where the cloth is pinned.
    const wander = ((noise(u * 3.2, i + 1) - 0.5) * 0.55 + (noise(u * 7, i + 9) - 0.5) * 0.16) * belly;
    const phase = (s ** 1.25) * (shape === 'phone' ? 2.7 : 3) + wander;
    const k = Math.floor(phase + 0.5);
    const strength = 0.8 + 0.8 * (noise(u * 2.6 + k * 3.1, k + i * 7) - 0.5) * belly;
    const ridge = (0.5 + 0.5 * Math.cos(2 * Math.PI * phase)) ** 1.5;
    // Quiet behind the words, deeper towards the gathers and the hem.
    let h = ridge * strength * (1.9 + 3 * (1 - belly) ** 1.4 + 2 * smooth(0.55, 1, s));
    // Pleats fanning out from every gather.
    if (shape !== 'phone') for (const c of [280, 720]) {
        const dx = (x - c) / 1000 * 1366;
        const dy = y + 16;
        const reach = Math.exp(-Math.abs(dx) / 62);
        const fan = dx / (0.55 * dy + 14);
        h += reach * 6.4 * (0.5 + 0.5 * Math.cos(fan * 7.5 + 0.6)) ** 1.2;
    }
    // The belly itself swells towards us.
    return h + belly * 9 * Math.sin(Math.PI * Math.min(1, s * 0.92));
}

function paint(shape) {
    const [w, h] = SIZES[shape];
    const data = new Uint8ClampedArray(w * h * 4);
    const at = (px, py) => height(shape, Math.min(1000, Math.max(0, px / w * 1000)), py / h * 100);
    const flat = LIGHT[2];
    for (let py = 0; py < h; py += 1) for (let px = 0; px < w; px += 1) {
        const o = (py * w + px) * 4;
        const y = py / h * 100;
        const hem = hemY(shape, px / w * 1000);
        if (y > hem + 0.6) continue;
        const n = norm([-(at(px + 1.5, py) - at(px - 1.5, py)) / 3 * 1.5, -(at(px, py + 1.5) - at(px, py - 1.5)) / 3 * 1.5, 1]);
        const lit = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2] - flat;
        const satin = Math.max(0, n[0] * HALF[0] + n[1] * HALF[1] + n[2] * HALF[2]) ** 26 - Math.max(0, HALF[2]) ** 26;
        let v = lit * 0.95 + Math.max(0, satin) * 0.42;
        v -= 0.16 * smooth(hem - 9, hem, y); // the cloth turns under at the hem
        v -= 0.42 * (1 - smooth(0, 27, y)); // the sky's drape hangs over it
        const white = v > 0;
        data[o] = white ? 255 : 16; data[o + 1] = white ? 250 : 6; data[o + 2] = white ? 236 : 40;
        data[o + 3] = 2 * Math.round(255 / 2 * Math.min(0.5, Math.abs(v) * (white ? 0.62 : 0.6))); // in steps of 2: half the file
    }
    return { w, h, data: Buffer.from(data.buffer).toString('base64') };
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
for (const shape of Object.keys(SIZES)) {
    const url = await page.evaluate(({ w, h, data }) => {
        const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
        c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(data), (ch) => ch.charCodeAt(0)), w, h), 0, 0);
        return c.toDataURL('image/webp', 0.68);
    }, paint(shape));
    const file = Buffer.from(url.split(',')[1], 'base64');
    writeFileSync(new URL(`silk-${shape}.webp`, OUT), file);
    console.log(`silk-${shape}.webp`, Math.round(file.length / 1024), 'KB');
}
await browser.close();
