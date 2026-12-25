// node tools/familiar-art/look-wear.mjs out.png species form px: one creature trying on everything, then every coat mark.
import { writeFileSync } from 'node:fs';
import { openStudio } from './studio.mjs';
import { frameOf, layerUniforms, ready } from './clay.mjs';
import { BODY_MARKS, EYES, FACE_MARKS, HEADWEAR, LIDS, NECKWEAR } from './wardrobe.mjs';
import { FAMILIAR_PALETTES } from '../../features/familiarForge.mjs';
const [out, n, form = '3', px = '170'] = process.argv.slice(2); const S = +px; const f = +form; const COLS = 10;
const s = await openStudio(); const sp = (await import(`./species/${n}.mjs`)).default; await ready(s, n, sp); const fr = await frameOf(s, n, sp, f);
const P = FAMILIAR_PALETTES[n][0]; const tint = [P.main, P.second, P.belly, P.accent]; const eye = [P.eye, P.second, P.belly, P.accent]; const key = ['#3b82f6', P.second, P.belly, P.accent]; const list = [];
const done = {}; const draw = async (k, i) => { done[k] ||= await s.draw({ key: k, program: `${n}.${i.uWear ? 'wear' : i.uMark ? 'mark' : 'skin'}`, w: S, h: S, aa: 2, u: layerUniforms(sp, f, fr, S, i, 0.86) }); return done[k]; };
const cells = [...Object.entries(EYES).map(([k, v]) => ({ eye: v })), { eye: LIDS }, ...Object.entries(NECKWEAR).map(([, v]) => ({ neck: v })), ...Object.entries(HEADWEAR).map(([, v]) => ({ head: v })), ...Object.values(BODY_MARKS).map((v) => ({ mark: v })), ...Object.values(FACE_MARKS).map((v) => ({ face: v }))];
for (const [c, w] of cells.entries()) {
    const at = async (k, i, t) => { const r = await draw(k, i); if (r) list.push({ key: k, x: (c % COLS) * S + r.x, y: Math.floor(c / COLS) * S + r.y, tint: t }); };
    const part = async (k, b) => { await at(k, { uShow: b }, tint); const m = b === 256 ? w.face || w.mark : w.mark; if (m) { const r = await draw(`${k}m${m}`, { uShow: b, uMark: m }); if (r) list.push({ key: `${k}m${m}`, x: (c % COLS) * S + r.x, y: Math.floor(c / COLS) * S + r.y, tint: ['#ff2288', '#ff2288', '#ff2288', '#ff2288'], mask: true }); } };
    for (const [k, b] of [['A', 1], ['w', 2], ['B', 12], ['C', 16], ['D', 96]]) await part(k, b); if (w.neck) await at(`N${w.neck}`, { uHold: 16, uWear: w.neck, emblem: 1 }, key);
    await part('n', 128); await part('E', 256); await at(`Y${w.eye || 41}`, { uHold: 256, uWear: w.eye || 41 }, w.eye === LIDS ? tint : eye); if (w.head) await at(`H${w.head}`, { uHold: 256, uWear: w.head }, w.head >= 23 ? tint : key);
}
writeFileSync(out, await s.proof({ w: S * COLS, h: S * Math.ceil(cells.length / COLS), list })); await s.close(); console.log('ok', cells.length);
