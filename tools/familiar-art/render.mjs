// node tools/familiar-art/render.mjs species[,species] | eggs [forms]: makes the pictures the app paints from, into
// assets/familiars/. One species takes about a minute the first time (the graphics card prepares it) and less after.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openStudio } from './studio.mjs';
import { eggUniforms, frameOf, layerUniforms, PART, ready } from './clay.mjs';
import { BODY_MARKS, EMBLEMS, EYES, FACE_MARKS, HEADWEAR, LIDS, NECKWEAR } from './wardrobe.mjs';
import { MORE_EYES, WINGED, WINGS } from '../../features/familiarArt/shapes.mjs';
import { KIN, kinWear } from './kin.mjs';
import { eggShader } from './egg.mjs';
import { AIR } from '../../features/familiarArt/layout.mjs';
import { fileOf, firstForm, NECK, HEAD } from '../../features/familiarArt/names.mjs';

const OUT = fileURLToPath(new URL('../../assets/familiars/', import.meta.url)); mkdirSync(OUT, { recursive: true });
const SIZE = 520; const FILL = 0.78; const SMALL = 0.32; const WIDE = SIZE + 2 * AIR; const EGG = 420;
const [what = '', forms = '1,2,3,4,5'] = process.argv.slice(2);
const s = await openStudio(); const save = (name, b64) => { const b = Buffer.from(b64, 'base64'); writeFileSync(`${OUT}${name}.webp`, b); return b.length; };
let bytes = 0;

/** Packs layers into one file (and one small one) and notes where everything is. */
async function pack(name, keys, spots, places, width) {
    if (!keys.length) return;
    for (const [suffix, k] of [['', 1], ['-s', SMALL]]) {
        const scales = Object.fromEntries(keys.map((x) => [x, k * (spots[x].scale || 1)]));
        const r = await s.sheet({ keys, width: Math.round(width * (k === 1 ? 1 : 0.42)), scales, quality: k === 1 ? 0.84 : 0.88 }); bytes += save(name + suffix, r.file);
        places[name.split('_').pop() + suffix] = { w: r.w, h: r.h, at: Object.fromEntries(Object.entries(r.at).map(([x, at]) => [x, [...at, ...(spots[x].spot || [])]])) };
    }
}

async function species(n) {
    const sp = (await import(`./species/${n}.mjs`)).default; await ready(s, n, sp); const file = `${OUT}${n}.json`; const book = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
    for (const f of forms.split(',').map(Number)) {
        const fr = await frameOf(s, n, sp, f); const places = {}; await s.forget(); const spots = {};
        const draw = async (key, i, extra = {}) => { const r = await s.draw({ key, program: `${n}.${i.uWear ? 'wear' : i.uMark ? 'mark' : 'skin'}`, w: WIDE, h: WIDE, aa: 3, u: layerUniforms(sp, f, fr, WIDE, i, (FILL * SIZE) / WIDE), ...extra }); if (r) spots[key] = { spot: [r.x - AIR, r.y - AIR] }; return r; };
        /** Coat marks of a layer: three to a picture, half size, exactly over it. */
        const marks = async (key, i, ids) => { const r = spots[key]; if (!r) return []; const box = [r.spot[0] + AIR, r.spot[1] + AIR, r.w, r.h]; const out = []; for (let k = 0; k < ids.length; k += 3) { const got = []; for (const id of ids.slice(k, k + 3)) { const mk = `${key}~${id}`; got.push((await s.draw({ key: mk, program: `${n}.mark`, w: WIDE, h: WIDE, aa: 2, box, u: layerUniforms(sp, f, fr, WIDE, { ...i, uMark: id }, (FILL * SIZE) / WIDE) })) ? mk : null); } const name = `${key}.m${k / 3}`; await s.merge({ key: name, from: got, w: r.w, h: r.h }); spots[name] = { scale: 0.5 }; out.push(name); } return out; };
        const layer = async (key, i, ids) => { const r = await draw(key, i); if (!r) return []; spots[key].w = r.w; spots[key].h = r.h; return [key, ...(ids ? await marks(key, i, ids) : [])]; };
        const coat = Object.values(BODY_MARKS); const face = Object.values(FACE_MARKS); const base = [];
        for (const [k, b] of Object.entries(PART)) { if (['tail', 'body', 'head'].includes(k)) continue; base.push(...await layer(k, { uShow: b }, k.startsWith('leg') ? coat.slice(0, 16) : null)); }
        const more = []; for (const [k, id] of Object.entries(MORE_EYES)) more.push(...await layer(`eyes_${k}`, { uHold: 256, uWear: id }));
        for (const [k, id] of [...Object.entries(EYES), ['lids', LIDS]]) base.push(...await layer(`eyes_${k}`, { uHold: 256, uWear: id }));
        await pack(`${n}-${f}_base`, base, spots, places, 1100); await pack(`${n}-${f}_moreEyes`, more, spots, places, 700);
        if (f >= (WINGED[n] || 9)) for (const v of WINGS.slice(1)) await pack(`${n}-${f}_wings${v}`, [...await layer('wingF', { uShow: PART.wingF, uVar: v }), ...await layer('wingN', { uShow: PART.wingN, uVar: v })], spots, places, 900);
        for (let v = 0; v < 12; v++) for (const [part, ids] of [['head', [...coat.slice(0, 16), ...face]], ['body', coat], ['tail', coat.slice(0, 16)]]) if (v < { head: 12, body: 3, tail: 8 }[part]) await pack(`${n}-${f}_${part}${v}`, await layer(part, { uShow: PART[part], uVar: v }, ids), spots, places, 900);
        const wear = []; for (const k of NECK) { if (f < firstForm(k)) continue; const [a, b] = k.split('_'); wear.push(...await layer(k, { uHold: 16, uWear: b ? NECKWEAR.emblem : NECKWEAR[a], emblem: b ? EMBLEMS.indexOf(b) : 0 })); }
        for (const k of HEAD) if (f >= firstForm(k)) wear.push(...await layer(k, { uHold: 256, uWear: HEADWEAR[k] }));
        if (f >= 4) for (const k of ['legFF', 'legFB', 'legNB', 'legNF']) wear.push(...await layer(`bands_${k}`, { uHold: PART[k], uWear: NECKWEAR.bands, uCast: 0 }));
        const worn = async (keys, width) => { for (const file of new Set(keys.map(fileOf))) await pack(`${n}-${f}_${file}`, keys.filter((k) => fileOf(k) === file), spots, places, width); }; await worn(wear, 800);
        const kin = []; for (const d of KIN) if (d !== n) { kin.push(...await layer(`crown_${d}`, { uHold: 256, uWear: kinWear(d, 'crown') }), ...await layer(`wingN_${d}`, { uWear: kinWear(d, 'wings'), uCast: 0 }), ...await layer(`wingF_${d}`, { uWear: kinWear(d, 'wingsFar'), uCast: 0 }), ...await layer(`tail_${d}`, { uWear: kinWear(d, 'tail'), uCast: 0 })); }
        await worn(kin, 1100);
        const px = (x, y) => [Math.round(SIZE / 2 + ((x - fr[0]) * SIZE * FILL) / fr[2]), Math.round(SIZE / 2 - ((y - fr[1]) * SIZE * FILL) / fr[2])]; const pins = await s.pins({ program: `${n}.wear`, u: layerUniforms(sp, f, fr, SIZE, {}, FILL) });
        book[f] = { size: SIZE, floor: px(0, 0)[1], pins: Object.fromEntries(Object.entries(pins).map(([k, [x, y]]) => [k, px(x, y)])), files: places }; console.log(n, f, `${Math.round(bytes / 1024)} KB so far`);
    }
    if (existsSync(file)) book.egg = JSON.parse(readFileSync(file, 'utf8')).egg;
    writeFileSync(file, JSON.stringify(book));
}

async function eggs() {
    await s.compile('egg.skin', eggShader()); await s.compile('egg.mark', eggShader().replace('#define EGG', '#define MARK')); const only = process.argv[3]?.split(',') || KIN;
    for (const [r, n] of KIN.entries()) { if (!only.includes(n)) continue; const spots = {}; const keys = []; const places = {}; await s.forget();
        for (const d of [0, 1, 2]) for (const [name, i] of [['egg0', { uShow: 1 }], ['egg1', { uShow: 1, crack: 1 }], ['egg2', { uShow: 1, crack: 2 }], ['egg3', { uShow: 1, crack: 3 }], ['cup', { uShow: 4 }], ['lid', { uShow: 2 }]]) {
            const key = `${name}_${d}`; const u = eggUniforms(r, EGG, i); u.f.uEmblem = d; const at = await s.draw({ key, program: 'egg.skin', w: EGG, h: EGG, aa: 3, u }); spots[key] = { spot: [at.x, at.y] }; keys.push(key);
            for (const p of [1, 4]) { const got = []; for (const id of [p, p + 1, p + 2]) { if (id > 5) { got.push(null); continue; } const um = eggUniforms(r, EGG, i); um.f.uEmblem = d; um.i.uMark = id; const mk = `${key}~${id}`; got.push((await s.draw({ key: mk, program: 'egg.mark', w: EGG, h: EGG, aa: 2, box: [at.x, at.y, at.w, at.h], u: um })) ? mk : null); } const m = `${key}.m${(p - 1) / 3}`; await s.merge({ key: m, from: got, w: at.w, h: at.h }); spots[m] = { scale: 0.5 }; keys.push(m); }
            if (name === 'lid' || name === 'egg3' || name === 'egg2') continue;
        }
        // the three designs in three files, so an egg loads only its own
        for (const d of [0, 1, 2]) await pack(`${n}-egg_egg${d}`, keys.filter((k) => k.split('.')[0].endsWith(`_${d}`)), spots, places, 1000);
        const at = `${OUT}${n}.json`; const book = existsSync(at) ? JSON.parse(readFileSync(at, 'utf8')) : {}; book.egg = { size: EGG, floor: Math.round(EGG / 2 + (0.66 * EGG) / 1.62), files: places }; writeFileSync(at, JSON.stringify(book)); console.log('egg', n, `${Math.round(bytes / 1024)} KB so far`); }
}

const t = Date.now(); if (what === 'eggs') await eggs(); else for (const n of what.split(',').filter(Boolean)) await species(n);
await s.close(); console.log('done', what, Math.round((Date.now() - t) / 1000), 's', Math.round(bytes / 1024), 'KB');
