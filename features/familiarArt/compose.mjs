// features/familiarArt/compose.mjs — builds a whole creature or egg from its recipe: fetches the pictures it
// needs, paints them in the child's colours and hands back finished parts (or one flat little picture).

import { linear, paintLayer, partsOf, sheetsFor } from './paint.mjs';
import { AIR, eggLayout, isHeadPart, layoutOf, SMALL_PX, SMALL_SCALE } from './layout.mjs';
import { WEAR_FILES } from './names.mjs';
import { paintBehind, paintSigil } from './glow.mjs';

const canvas = (w, h) => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
const blobOf = (cv) => (cv.convertToBlob ? cv.convertToBlob({ type: 'image/webp', quality: 0.92 }) : new Promise((ok) => cv.toBlob(ok, 'image/webp', 0.92)));

/** `where` gives the addresses of the files by name (files.js); the page sends them along with every request. */
export function createComposer() {
    const known = {}; const address = (name) => known[name];
    const books = new Map(); const sheets = new Map(); let held = 0;
    const book = (name) => { if (!books.has(name)) books.set(name, fetch(address(name)).then((r) => { if (!r.ok) throw new Error(`familiar art ${name}: ${r.status}`); return r.json(); }).catch((e) => { books.delete(name); throw e; })); return books.get(name); };
    /** A decoded sheet; the last few stay in memory (about 60 MB at most). */
    function sheet(name) {
        const kept = sheets.get(name); if (kept) { sheets.delete(name); sheets.set(name, kept); return kept.ready; }
        const entry = { size: 0 }; sheets.set(name, entry);
        entry.ready = fetch(address(name)).then((r) => { if (!r.ok) throw new Error(`familiar art ${name}: ${r.status}`); return r.blob(); }).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then((bmp) => {
            const cv = canvas(bmp.width, bmp.height); const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0); const { data } = g.getImageData(0, 0, bmp.width, bmp.height); const out = { data, w: bmp.width }; bmp.close?.();
            entry.size = data.length; held += data.length; for (const [k, s] of sheets) { if (held < 60e6 || k === name) break; if (!s.size) continue; held -= s.size; sheets.delete(k); } return out;
        }).catch((e) => { sheets.delete(name); throw e; });
        return entry.ready;
    }
    const lay = (px, w, h) => { const cv = canvas(w, h); cv.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0); return cv; };

    /** One painted layer as a canvas, with its place in the picture (full-size pixels). */
    async function layer(prefix, page, suffix, k, [file, name, colours, marks], shiny) {
        const places = page.files[file + suffix]; const at = places?.at[name]; if (!at) return null;
        const src = await sheet(`${prefix}_${file}${suffix}`); const on = [];
        for (const [id, colour] of marks || []) { const slot = MARK_SLOT(name, id); const m = slot && places.at[slot[0]]; if (m) on.push({ data: src.data, w: src.w, at: m, ch: slot[1], k: m[2] / at[2], colour: linear(colour) }); }
        const own = !WEAR_FILES.includes(file) && !name.startsWith('eyes');
        return { cv: lay(paintLayer(src, places.h, at, colours.map(linear), on, shiny && own), at[2], at[3]), x: at[4], y: at[5], w: at[2] / k, h: at[3] / k };
    }
    /** Layers of one moving part laid on each other. */
    async function part(prefix, page, suffix, k, list, shiny) {
        const got = (await Promise.all(list.map((x) => layer(prefix, page, suffix, k, x, shiny)))).filter(Boolean); if (!got.length) return null; if (got.length === 1) return got[0];
        const x = Math.min(...got.map((l) => l.x)); const y = Math.min(...got.map((l) => l.y)); const w = Math.max(...got.map((l) => l.x + l.w)) - x; const h = Math.max(...got.map((l) => l.y + l.h)) - y;
        const cv = canvas(Math.ceil(w * k), Math.ceil(h * k)); const g = cv.getContext('2d'); for (const l of got) g.drawImage(l.cv, (l.x - x) * k, (l.y - y) * k); return { cv, x, y, w, h };
    }

    async function creature(recipe, small) {
        const page = (await book(recipe.species))[recipe.form]; const prefix = `${recipe.species}-${recipe.form}`; const suffix = small ? '-s' : ''; const k = small ? SMALL_SCALE : 1;
        await Promise.all(sheetsFor(recipe, small).map(sheet));
        const parts = []; for (const [name, list] of partsOf(recipe)) { const p = await part(prefix, page, suffix, k, list, recipe.shiny); if (p) parts.push({ name, ...p }); }
        return { page, parts, k };
    }
    async function egg(recipe, small) {
        const page = (await book(recipe.species)).egg; const suffix = small ? '-s' : ''; const k = small ? SMALL_SCALE : 1; const file = `egg${recipe.design}`;
        const paint = patternPaint(recipe); const make = (piece) => part(`${recipe.species}-egg`, page, suffix, k, [[file, `${piece}_${recipe.design}`, recipe.tints, [[recipe.pattern, paint]]]], recipe.shiny);
        const parts = [{ name: 'egg', ...(await make(`egg${recipe.crack}`)) }]; if (!small && recipe.crack === 3) for (const piece of ['cup', 'lid']) parts.push({ name: piece, ...(await make(piece)) });
        return { page, parts, k };
    }

    /** @returns the parts as pictures, for a creature that moves */
    async function full(recipe, marks, where) {
        Object.assign(known, where);
        const { page, parts } = await (recipe.egg ? egg(recipe, false) : creature(recipe, false)); const S = page.size; const out = [];
        if (!recipe.egg) { const l = recipe.light;
            if (l.sigil) { const cv = canvas(360, 120); paintSigil(cv.getContext('2d'), 360, 120, l, marks); parts.unshift({ name: 'sigil', cv, x: S / 2 - S * 0.42, y: page.floor - S * 0.14, w: S * 0.84, h: S * 0.28 }); }
            if (recipe.form >= 4) { const cv = canvas(440, 440); paintBehind(cv.getContext('2d'), 440, l); parts.unshift({ name: 'behind', cv, x: S * 0.04, y: S * 0.02, w: S * 0.92, h: S * 0.92 }); } }
        for (const p of parts) out.push({ name: p.name, blob: await blobOf(p.cv), x: p.x, y: p.y, w: p.w, h: p.h });
        return { size: S, floor: page.floor, pins: page.pins || null, parts: out };
    }

    /** @returns one flat picture, for the little places */
    async function flat(recipe, px, where) {
        Object.assign(known, where); const small = px <= SMALL_PX; const { page, parts } = await (recipe.egg ? egg(recipe, small) : creature(recipe, small)); const S = page.size; const wide = recipe.egg ? px : Math.round((px / 0.88) * (1 + (2 * AIR) / S)); const cv = canvas(wide, wide); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
        const zoom = px / (S * 0.88); const off = (recipe.egg ? -S * 0.06 : AIR) * zoom; const L = recipe.egg ? null : layoutOf(recipe.shape, page.pins, page.floor); const one = recipe.egg ? eggLayout(recipe.shape, S, page.floor) : null;
        const move = (t) => { g.translate(t.at[0] + t.dx, t.at[1] + t.dy); g.rotate((t.turn * Math.PI) / 180); g.scale(t.sx, t.sy); g.translate(-t.at[0], -t.at[1]); };
        for (const p of parts) { if (['lids', 'cup', 'lid'].includes(p.name)) continue; g.setTransform(zoom, 0, 0, zoom, off, off); move(one || (isHeadPart(p.name) ? L.head : L[p.name])); if (p.name === 'eyes') move(L.eyes); g.drawImage(p.cv, p.x, p.y, p.w, p.h); }
        return { blob: await blobOf(recipe.egg ? cv : fitted(cv, wide, px)) };
    }
    return { full, flat };
}

/** Little places are little: a small creature is brought closer, so a baby in a 40-pixel nest can still be seen, and long ears or wide wings are never cut. */
function fitted(cv, wide, px) {
    const { data } = cv.getContext('2d').getImageData(0, 0, wide, wide); let x0 = wide; let y0 = wide; let x1 = 0; let y1 = 0;
    for (let y = 0; y < wide; y += 1) for (let x = 0; x < wide; x += 1) if (data[(y * wide + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const near = Math.min(1.5, (px * 0.95) / Math.max(1, x1 - x0, y1 - y0));
    const out = canvas(px, px); const g = out.getContext('2d'); g.imageSmoothingQuality = 'high'; const foot = Math.min(px * 0.97, y1 - (wide - px) / 2 + (wide * 0.5 - (y0 + y1) / 2) * 0.6 + ((y1 - y0) / 2) * (near - 1));
    g.drawImage(cv, px / 2 - ((x0 + x1) / 2) * near, foot - y1 * near, wide * near, wide * near); return out;
}
const mix = (a, b, t) => { const n = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return `#${[0, 1, 2].map((i) => Math.round(n(a, i) * (1 - t) + n(b, i) * t).toString(16).padStart(2, '0')).join('')}`; };
const apart = (a, b) => [0, 1, 2].reduce((sum, i) => sum + Math.abs(parseInt(a.slice(1 + i * 2, 3 + i * 2), 16) - parseInt(b.slice(1 + i * 2, 3 + i * 2), 16)), 0);
/** The colour of an egg's own pattern: the one it rolled, or the next that can be seen on its shell; a little softened. */
function patternPaint({ tints: [shell, mark, belly, accent], patternPaint: rolled }) {
    const all = { accent, belly, light: '#fffaf0', dark: '#4a3c5c', mark }; const seen = [all[rolled], accent, mark, '#8f7bb0'].find((c) => apart(c, shell) > 130);
    return mix(seen || all.dark, shell, 0.15);
}
/** Which picture and colour channel holds a mark of a layer (three marks to a picture). */
function MARK_SLOT(name, id) {
    const spot = name.startsWith('egg') || name.startsWith('cup') || name.startsWith('lid') ? id - 1 : id >= 20 ? 16 + (id - 20) : id - 1;
    if (id === 17 && name !== 'body') return null;
    return [`${name}.m${Math.floor(spot / 3)}`, spot % 3];
}
