// features/familiarArt/element.js — <familiar-art>: one child's familiar or egg on the page. Write it into any
// HTML (markup.mjs); it paints itself in a worker and shows the pictures. Its insides live in a
// shadow root, so page styles and list refreshes never touch them. Set el.mood to move it.

import { quietly } from '../../utils/runtimeMetrics.js';
import { describeFamiliar, eggTints } from '../familiarForge.mjs';
import { creatureRecipe, eggRecipe } from './recipe.mjs';
import { cssOf, eggLayout, FILL, layoutOf, SMALL_PX, STATURE } from './layout.mjs';
import { sheetsFor } from './paint.mjs';
import { addressesFor } from './files.js';
import css from './element.css?inline';

/** Goes up when the pictures or the painting change, so kept little pictures are made again. */
const ART = 1;
const FLAT_PX = SMALL_PX;
const FLOATS = new Set(['veilshade-1']);

// ─── Asking the worker ───────────────────────────────────────────────────────
const waiting = new Map(); let worker = null; let composer = null; let asked = 0;
async function here(message) {
    composer ||= import('./compose.mjs').then((m) => m.createComposer());
    const c = await composer; return message.px ? c.flat(message.recipe, message.px, message.where) : c.full(message.recipe, message.marks, message.where);
}
function start() {
    if (worker !== null) return;
    try {
        if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') throw new Error('no canvas in workers');
        worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }) => { const w = waiting.get(data.id); waiting.delete(data.id); if (data.error) w?.no(new Error(data.error)); else w?.ok(data.ok); };
        worker.onerror = () => { worker = false; const left = [...waiting.values()]; waiting.clear(); left.forEach((w) => here(w.message).then(w.ok, w.no)); };
    } catch { worker = false; }
}
async function ask(request) {
    const { recipe, px } = request; const message = { ...request, where: await addressesFor(recipe.species, sheetsFor(recipe, px > 0 && px <= SMALL_PX)) };
    start(); if (!worker) return here(message);
    return new Promise((ok, no) => { const id = ++asked; waiting.set(id, { ok, no, message }); worker.postMessage({ id, ...message }); });
}

// ─── Finished pictures, kept while they are used ─────────────────────────────
const flats = new Map(); const fulls = new Map();
function keep(map, key, most, make) {
    const hit = map.get(key); if (hit) { map.delete(key); map.set(key, hit); return hit; }
    const entry = { value: null, urls: [] };
    entry.promise = make(entry).then((value) => { entry.value = value; return value; }).catch((e) => { map.delete(key); throw e; }); map.set(key, entry);
    if (map.size > most) { const [oldest, gone] = map.entries().next().value; map.delete(oldest); setTimeout(() => gone.urls.forEach((u) => URL.revokeObjectURL(u)), 4000); }
    return entry;
}
const link = (entry, blob) => { const url = URL.createObjectURL(blob); entry.urls.push(url); return url; };
const flatPicture = (recipe) => { const key = `${ART}|${FLAT_PX}|${JSON.stringify(recipe)}`; return keep(flats, key, 220, (entry) => ask({ recipe, px: FLAT_PX, key }).then(({ blob }) => link(entry, blob))); };
const fullPicture = (recipe, marks) => keep(fulls, `${marks}|${JSON.stringify(recipe)}`, 12, (entry) => ask({ recipe, marks }).then((made) => ({ ...made, parts: made.parts.map(({ blob, ...p }) => ({ ...p, url: link(entry, blob) })) })));

function recipeOf(look, form, egg) {
    const [typeId, preset, seed] = String(look || '').split('|'); const genome = describeFamiliar(typeId, { v: 1, preset, seed: Number(seed) }); if (!genome) return null;
    return egg === null ? creatureRecipe(genome, form) : eggRecipe(genome, egg, eggTints(genome));
}

// ─── The element ─────────────────────────────────────────────────────────────
let sheet = null;
const pct = (v, of) => `${((v / of) * 100).toFixed(2)}%`;
const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
class FamiliarArt extends Base {
    static observedAttributes = ['look', 'form', 'egg', 'marks'];
    connectedCallback() {
        if (!this.shadowRoot) { const root = this.attachShadow({ mode: 'open' }); if (!sheet) { sheet = new CSSStyleSheet(); sheet.replaceSync(css); } root.adoptedStyleSheets = [sheet]; }
        this.paint();
    }
    attributeChangedCallback() { if (this.isConnected && this.shadowRoot) this.paint(); }
    /** 'idle', 'walk', 'eat', 'sleep', 'happy', 'listen', 'look' */
    set mood(value) { if (this.dataset.mood !== value) this.dataset.mood = value; }
    get mood() { return this.dataset.mood || 'idle'; }
    paint() {
        const egg = this.hasAttribute('egg') ? Number(this.getAttribute('egg')) || 0 : null; const form = Number(this.getAttribute('form')) || 1; const marks = Number(this.getAttribute('marks')) || 0; const chip = this.hasAttribute('chip');
        const recipe = recipeOf(this.getAttribute('look'), form, egg); if (!recipe) return;
        const turn = (this.turn = (this.turn || 0) + 1); const entry = chip ? flatPicture(recipe) : fullPicture(recipe, marks);
        const show = (made) => { if (turn === this.turn) { this.shadowRoot.innerHTML = chip ? `<img class="flat" alt="" src="${made}">` : this.build(recipe, made) } };
        if (entry.value) { show(entry.value); this.ready = Promise.resolve(); return; }
        if (!this.shadowRoot.firstChild) this.shadowRoot.innerHTML = '<i class="soon"></i>';
        // Every picture is decoded before it is shown, so nothing pops in piece by piece.
        this.ready = entry.promise.then(async (made) => { await Promise.all((chip ? [made] : made.parts.map((p) => p.url)).map((url) => { const im = new Image(); im.src = url; return im.decode().catch(() => {}); })); show(made); }).catch(quietly('familiar picture'));
    }
    build(recipe, { size, floor, pins, parts }) {
        const img = (p) => `<img alt="" src="${p.url}" style="left:${pct(p.x, size)};top:${pct(p.y, size)};width:${pct(p.w, size)};height:${pct(p.h, size)}">`;
        const scale = recipe.egg ? 0.94 : STATURE.full[recipe.form - 1] * (STATURE.own[recipe.species]?.[recipe.form - 1] || 1); const frame = `--floor:${pct(floor, size)};--stature:${scale}`; const wide = `style="${frame};inset:${(-(1 / FILL - 1) * 50).toFixed(2)}%"`;
        const hold = (name, t, inside) => { const c = cssOf(t, size); return `<div class="p" style="transform-origin:${c.origin};transform:${c.transform}"><div class="m m-${name}" style="transform-origin:${c.origin}">${inside}</div></div>`; };
        if (recipe.egg) { const t = eggLayout(recipe.shape, size, floor); return `<div class="stage" ${wide}><i class="shade"></i>${parts.map((p) => hold(p.name, t, img(p))).join('')}</div>`; }
        const L = layoutOf(recipe.shape, pins, floor); const by = Object.fromEntries(parts.map((p) => [p.name, p])); const bit = (name) => (by[name] ? hold(name, L[name], img(by[name])) : '');
        const eyes = cssOf(L.eyes, size); const headIn = [by.head && img(by.head), by.eyes && `<div class="p" style="transform-origin:${eyes.origin};transform:${eyes.transform}">${img(by.eyes)}</div>`, by.lids && `<div class="p m-lids" style="transform-origin:${eyes.origin};transform:${eyes.transform}">${img(by.lids)}</div>`, by.hat && img(by.hat)].filter(Boolean).join('');
        const ground = `<i class="shade"></i>${by.sigil ? `<div class="p m-sigil">${img(by.sigil)}</div>` : ''}`; const behind = by.behind ? `<div class="p m-behind">${img(by.behind)}</div>` : '';
        const glints = recipe.shiny || recipe.form === 5 ? `<div class="glints">${[[22, 30], [74, 20], [64, 58], [34, 66], [50, 12]].map(([x, y], i) => `<i style="left:${x}%;top:${y}%;--i:${i}"></i>`).join('')}</div>` : '';
        const float = FLOATS.has(`${recipe.species}-${recipe.form}`) ? ' floats' : '';
        return `<div class="stage s-${recipe.species}${float}" ${wide}>${ground}<div class="rig">${behind}<div class="up">${bit('tail')}${bit('wingF')}</div>${bit('legFF')}${bit('legFB')}<div class="up">${bit('body')}</div>${bit('legNB')}${bit('legNF')}<div class="up">${bit('cloth')}${bit('wingN')}${by.head ? hold('head', L.head, headIn) : ''}</div></div>${glints}</div>`;
    }
}
if (typeof customElements !== 'undefined' && !customElements.get('familiar-art')) customElements.define('familiar-art', FamiliarArt);

/** A finished flat picture as a data address, for things that are printed or saved (certificates). */
export async function familiarPictureData(genome, level, px = 480) {
    const { blob } = await ask({ recipe: creatureRecipe(genome, level), px, key: `${ART}|${px}|print|${JSON.stringify(creatureRecipe(genome, level))}` });
    const bmp = await createImageBitmap(blob); const cv = Object.assign(document.createElement('canvas'), { width: px, height: px }); cv.getContext('2d').drawImage(bmp, 0, 0); return cv.toDataURL('image/png');
}
