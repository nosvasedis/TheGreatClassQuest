/**
 * Quest World painter: gets the pictures of the land and keeps them.
 *
 * The land is drawn in code (land/*): a small 3D model of the realm, lit for the
 * season, the hour and the kind of sky, painted once in a background worker and
 * kept on the device (Cache Storage), so later visits show it at once and
 * nothing is downloaded. Rain, snow and fog add a light wash here
 * (worldGeometry.mjs#landGrade).
 */

import { ART_VERSION } from './worldArt.mjs';
import { seaClouds } from './crystalSky.mjs';
import { SKY_LIGHTS, skyLayers, skyLightFor } from './skyScape.mjs';

const CACHE_NAME = 'gcq-quest-world';
const KEY_ROOT = `/__quest-world/v${ART_VERSION}/`;
const keyFor = (name) => `${KEY_ROOT}${name}.webp`;

/** The islets wear the month; every other piece is the same all year. */
const pieceName = (prop, season) => (prop.startsWith('islet-') ? `${prop}-${season}` : prop);

// ── The device's own copies ───────────────────────────────────────────────
async function openCache() {
    try {
        return typeof caches === 'undefined' ? null : await caches.open(CACHE_NAME);
    } catch { return null; }
}

async function readCopy(name) {
    try {
        const hit = await (await openCache())?.match(keyFor(name));
        return hit ? await hit.blob() : null;
    } catch { return null; }
}

/** How many lands a device keeps: the lights of a day, fair and grey, at one size, and the closed months of the League Archive. */
const MAX_LANDS = 24;
async function keepCopy(name, blob) {
    try {
        const cache = await openCache();
        if (!cache || !blob) return;
        await cache.put(keyFor(name), new Response(blob, { headers: { 'Content-Type': 'image/webp' } }));
        const keys = await cache.keys();
        const old = keys.filter((request) => !new URL(request.url).pathname.startsWith(KEY_ROOT));
        const lands = keys.filter((request) => new URL(request.url).pathname.startsWith(`${KEY_ROOT}land-`));
        await Promise.all([...old, ...lands.slice(0, Math.max(0, lands.length - MAX_LANDS))].map((request) => cache.delete(request)));
    } catch { /* a full or private store: the picture is simply painted again next time */ }
}

// ── The painter at work ───────────────────────────────────────────────────
const WORKER_REST_MS = 25000;
let worker = null;
let workerRest = 0;
let workerBroken = false;
let jobId = 0;
const jobs = new Map();
// One picture at a time: the land first, then the pen drawing, its small pieces, and the Crystal Sky last.
const rankOf = (kind) => (kind === 'land' ? 0 : kind === 'ink' ? 1 : kind.startsWith('sky-') ? 3 : 2);
const waiting = [];
let busy = false;
// The painter and the screen share one graphics card, and a picture in the making can hold the
// screen still. While something moves the painter rests between two pictures.
const REST_BETWEEN_MS = 700;
let gentle = false;
let restUntil = 0;
let restTimer = 0;
/** Works with pauses (`true`, while a show plays or the pictures are only painted ahead) or at full speed. */
export function easePainter(on) {
    if (gentle === Boolean(on)) return;
    gentle = Boolean(on);
    if (!gentle) restUntil = 0;
    nextJob();
}
function nextJob() {
    if (busy || !worker || !waiting.length) return;
    clearTimeout(restTimer);
    const rest = restUntil - performance.now();
    if (rest > 0) { restTimer = setTimeout(nextJob, rest); return; }
    waiting.sort((a, b) => rankOf(a.kind) - rankOf(b.kind) || a.id - b.id);
    const { id, kind, options } = waiting.shift();
    busy = true;
    worker.postMessage({ id, kind, options });
}

function restWorker() {
    clearTimeout(workerRest);
    // Lets go of the graphics memory once the painting is done.
    workerRest = setTimeout(() => {
        if (jobs.size) { restWorker(); return; }
        worker?.terminate();
        worker = null;
    }, WORKER_REST_MS);
}

function getWorker() {
    if (worker || workerBroken || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return worker;
    try {
        worker = new Worker(new URL('./land/landWorker.js', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }) => {
            const job = jobs.get(data.id);
            if (!job) return;
            if (data.bitmap) job.resolve({ image: data.bitmap, packed: job.packed });
            if (data.blob) { job.pack(data.blob); keepCopy(job.name, data.blob); }
            if (data.error) { job.reject(new Error(data.error)); job.pack(null); }
            if (data.blob || data.error) {
                jobs.delete(data.id);
                busy = false;
                if (gentle) restUntil = performance.now() + REST_BETWEEN_MS;
                nextJob();
            }
            restWorker();
        };
        worker.onerror = () => {
            workerBroken = true;
            worker?.terminate();
            worker = null;
            [...jobs.values()].forEach((job) => { job.reject(new Error('The painting worker stopped.')); job.pack(null); });
            jobs.clear();
            waiting.length = 0;
            busy = false;
        };
    } catch {
        workerBroken = true;
        worker = null;
    }
    return worker;
}

let pagePainter = null;
/** Paints on the page itself, for browsers whose workers cannot draw. */
async function paintOnPage(name, kind, options) {
    pagePainter ||= import('./land/landRenderer.js').then(({ createLandRenderer }) => createLandRenderer());
    const renderer = await pagePainter;
    const picture = kind === 'land' ? renderer.renderLand(options) : kind === 'ink' ? renderer.renderInk(options) : renderer.renderSprite(kind, options);
    const copy = document.createElement('canvas');
    copy.width = picture.width;
    copy.height = picture.height;
    copy.getContext('2d').drawImage(picture, 0, 0);
    const packed = new Promise((resolve) => { copy.toBlob(resolve, 'image/webp', 0.93); });
    packed.then((blob) => keepCopy(name, blob));
    return { image: copy, packed };
}

/** Paints one picture: `{ image, packed }`, `packed` being the promise of its file (null if there is none). */
function paint(name, kind, options) {
    const active = getWorker();
    if (!active) return paintOnPage(name, kind, options);
    return new Promise((resolve, reject) => {
        jobId += 1;
        let pack;
        const packed = new Promise((done) => { pack = done; });
        jobs.set(jobId, { name, resolve, reject, packed, pack });
        waiting.push({ id: jobId, kind, options });
        // Once everything asked for together is in, so the land can go first.
        setTimeout(nextJob);
    }).catch((error) => {
        if (workerBroken) return paintOnPage(name, kind, options);
        // A worker without a graphics card: try once on the page, then give up.
        workerBroken = true;
        return paintOnPage(name, kind, options).catch(() => { throw error; });
    });
}

const pictures = new Map();
/** A picture by name, from memory, the device or the painter: `{ image, packed, width, height, source }`. */
function getPicture(name, kind, options) {
    if (!pictures.has(name)) {
        pictures.set(name, (async () => {
            const copy = await readCopy(name);
            const image = copy ? await createImageBitmap(copy).catch(() => null) : null;
            if (image) return { image, packed: Promise.resolve(copy), width: image.width, height: image.height, source: 'cache' };
            const fresh = await paint(name, kind, options);
            return { ...fresh, width: fresh.image.width, height: fresh.image.height, source: 'fresh' };
        })().catch((error) => { pictures.delete(name); throw error; }));
    }
    return pictures.get(name);
}

/** The land for a season, light and kind of sky at a width. `detail` is how finely it is drawn before shrinking. */
export function paintLand({ season, light, soft = false, width, lite = false }) {
    const name = `land-${season}-${light}${soft ? '-soft' : ''}-${width}`;
    return getPicture(name, 'land', { season, light, soft, width, detail: lite || width > 1600 ? 1.5 : 2, shadow: lite ? 2048 : 4096 });
}

/**
 * Gets the likely land ready while the sealed scroll waits, so choosing a class
 * opens it at once.
 */
export function readyLand(options) {
    return Promise.all([paintLand(options), paintInk(options.season)]).then(() => {}, () => {});
}

/** The small pieces of the land and of the Crystal Sky (land/landSprites.mjs, land/skySprites.mjs). */
export const LAND_PIECES = Object.freeze(['islet-0', 'islet-1', 'dragon-up', 'dragon-down', 'sails', 'balloon', 'kite', 'swan', 'cygnet', 'geese-up', 'geese-down', 'eagle', 'fish', 'lantern', 'cloud-0', 'cloud-1', 'cloud-2', 'cloud-3']);
export const SKY_PIECES = Object.freeze(['sky-aurora', 'sky-whale', 'sky-far', 'sky-west', 'sky-north', 'sky-low', 'sky-east', 'sky-garden', 'sky-shrine', 'sky-shard-violet',
    'sky-shard-cyan', 'sky-shard-rose', 'sky-moon', 'sky-comet', 'sky-bridge', 'sky-stone-lit', 'sky-stone', 'sky-crown', 'sky-palace']);

/**
 * Paints ahead, with pauses, every piece this device does not have yet, so that no race
 * ever shares the graphics card with the painter. Pieces already kept are left alone.
 */
export async function readyPieces(season, light) {
    easePainter(true);
    const kept = await Promise.all([...LAND_PIECES, ...SKY_PIECES].map(async (prop) => [prop, await readCopy(pieceName(prop, season))]));
    await Promise.all(kept.filter(([, copy]) => !copy).map(([prop]) => getPicture(pieceName(prop, season), prop, { season }).catch(() => {})));
    const heavens = skyLightFor(light);
    if (!await readCopy(`sky-realm-${heavens}`)) await paintHeavens(heavens).catch(() => {});
}

/** The same land as a pen drawing, for the paper before the colours arrive. */
const paintInk = (season) => getPicture(`ink-${season}`, 'ink', { season, width: 1600, detail: 1.5 });

/** Lets go of lands no longer shown (each is some megabytes of memory). */
export function forgetLands(keep) {
    [...pictures.keys()].filter((name) => name.startsWith('land-') && !keep(name)).forEach((name) => pictures.delete(name));
}

const urls = new Map();
/** A picture as an address for `<img>` tags. */
function pictureUrl(name, kind, options) {
    if (!urls.has(name)) {
        urls.set(name, getPicture(name, kind, options).then(async ({ image, packed, width, height }) => {
            // The painter packs every picture itself; packing it again here would hold the page still.
            const file = await packed;
            if (file) return URL.createObjectURL(file);
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            canvas.getContext('2d').drawImage(image, 0, 0);
            return URL.createObjectURL(await new Promise((resolve, reject) => {
                canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('empty picture'))), 'image/webp', 0.93);
            }));
        }).catch((error) => { urls.delete(name); throw error; }));
    }
    return urls.get(name);
}

/** One row of the Crystal Sky's sea of clouds, laid out of the drawn clouds. */
async function seaUrl(row) {
    const name = `sky-sea-${row}`;
    if (!urls.has(name)) {
        urls.set(name, (async () => {
            const clouds = await Promise.all([0, 1, 2, 3].map((i) => getPicture(`cloud-${i}`, `cloud-${i}`, {})));
            const canvas = document.createElement('canvas');
            canvas.width = 1720;
            canvas.height = 300;
            const ctx = canvas.getContext('2d');
            seaClouds(row).forEach(({ x, y, w, cloud, flip }) => {
                const { image, width, height } = clouds[cloud];
                const h = (w * height) / width;
                ctx.save();
                ctx.translate(x, y);
                ctx.scale(flip ? -1 : 1, 1);
                ctx.drawImage(image, -w / 2, -h, w, h);
                ctx.restore();
            });
            return URL.createObjectURL(await new Promise((resolve, reject) => {
                canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('empty picture'))), 'image/webp', 0.9);
            }));
        })().catch((error) => { urls.delete(name); throw error; }));
    }
    return urls.get(name);
}

/** The heavens for one light: the painted aether with the great clouds and far isles over it, as one picture. */
function paintHeavens(light) {
    const name = `sky-realm-${light}`;
    if (!pictures.has(name)) {
        pictures.set(name, (async () => {
            const copy = await readCopy(name);
            if (copy) return copy;
            const { haze, shade, shadeBy } = SKY_LIGHTS[light];
            const layers = skyLayers();
            const isleNames = [...new Set(layers.flatMap((layer) => layer.isles.map((isle) => isle.name)))];
            const [aether, clouds, isles] = await Promise.all([
                getPicture(`sky-aether-${light}`, `sky-aether-${light}`, {}),
                Promise.all([0, 1, 2, 3].map((i) => getPicture(`cloud-${i}`, `cloud-${i}`, {}))),
                Promise.all(isleNames.map((isle) => getPicture(isle, isle, {})))
            ]);
            const make = () => Object.assign(document.createElement('canvas'), { width: 1600, height: 900 });
            const picture = make();
            const out = picture.getContext('2d');
            out.drawImage(aether.image, 0, 0);
            const sheet = make();
            const ctx = sheet.getContext('2d');
            const wash = (colour, alpha) => { ctx.globalAlpha = alpha; ctx.fillStyle = colour; ctx.fillRect(0, 0, 1600, 900); ctx.globalAlpha = 1; };
            for (const layer of layers) {
                ctx.globalCompositeOperation = 'source-over';
                ctx.clearRect(0, 0, 1600, 900);
                layer.isles.forEach(({ name: isle, x, y, w }) => {
                    const { image, width, height } = isles[isleNames.indexOf(isle)];
                    const h = (w * height) / width;
                    ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
                });
                layer.clouds.forEach(({ x, y, w, cloud, flip }) => {
                    const { image, width, height } = clouds[cloud];
                    const h = (w * height) / width;
                    // Each head a little in the shade of the one before it, so a tower has body.
                    ctx.globalCompositeOperation = 'source-atop';
                    const dim = ctx.createRadialGradient(x, y - h * 0.2, w * 0.1, x, y - h * 0.2, w * 0.55);
                    dim.addColorStop(0, `${shade}8c`);
                    dim.addColorStop(1, `${shade}00`);
                    ctx.fillStyle = dim;
                    ctx.fillRect(x - w, y - h * 1.6, w * 2, h * 2.4);
                    ctx.globalCompositeOperation = 'source-over';
                    ctx.save();
                    ctx.translate(x, y);
                    ctx.scale(flip ? -1 : 1, 1);
                    ctx.drawImage(image, -w / 2, -h, w, h);
                    ctx.restore();
                });
                ctx.globalCompositeOperation = 'source-atop';
                wash(shade, shadeBy * 0.5);
                wash(haze, layer.haze * 0.72);
                out.drawImage(sheet, 0, 0);
                // The painter shares the page: let it breathe between layers.
                await new Promise((resolve) => { setTimeout(resolve); });
            }
            const blob = await new Promise((resolve, reject) => {
                picture.toBlob((b) => (b ? resolve(b) : reject(new Error('empty picture'))), 'image/webp', 0.92);
            });
            keepCopy(name, blob);
            return blob;
        })().catch((error) => { pictures.delete(name); throw error; }));
    }
    return pictures.get(name);
}

/** Hangs the heavens for the map's light behind the Crystal Sky (`<img data-sky-heavens>`). */
export async function dressHeavens(scope, light) {
    const img = scope.querySelector('[data-sky-heavens]');
    const name = skyLightFor(light);
    if (!img || img.dataset.light === name) return;
    img.dataset.light = name;
    try {
        const key = `sky-realm-${name}`;
        if (!urls.has(key)) urls.set(key, paintHeavens(name).then((blob) => URL.createObjectURL(blob)).catch((error) => { urls.delete(key); throw error; }));
        const url = await urls.get(key);
        if (img.dataset.light !== name) return;
        img.src = url;
        await img.decode?.().catch(() => {});
        img.classList.add('is-painted');
    } catch { delete img.dataset.light; }
}

/**
 * Gives every `<img data-qw-prop="cloud-0">` (or SVG `<image>`) inside `scope` its drawn picture.
 * Pieces wait unseen until theirs is there.
 */
export function dressProps(scope, season, wanted = () => true) {
    return Promise.all([...scope.querySelectorAll('[data-qw-prop]:not([src], [href])')].filter(wanted).map(async (img) => {
        const prop = img.dataset.qwProp;
        try {
            const url = prop.startsWith('sky-sea-') ? await seaUrl(Number(prop.slice(8)))
                : prop === 'ink'
                ? await pictureUrl(`ink-${season}`, 'ink', { season, width: 1600, detail: 1.5 })
                : await pictureUrl(pieceName(prop, season), prop, { season });
            if (img.localName === 'image') { img.setAttribute('href', url); return; }
            img.src = url;
            await img.decode?.().catch(() => {});
        } catch { img.dataset.missing = '1'; }
    }));
}

/** The paint width for a map shown `cssWidth` wide: the small picture unless the screen needs more. */
export function bakeWidthFor(cssWidth, { dpr = 1, lite = false } = {}) {
    if (lite) return 1600;
    const wanted = Math.max(1, cssWidth) * Math.min(2, Math.max(1, dpr));
    return wanted > 1760 ? 2560 : 1600;
}

/** Draws the land into `target` (same size), washed with the weather in the air. */
export function gradeInto(target, source, grade) {
    const { width, height } = target;
    const ctx = target.getContext('2d');
    ctx.save();
    ctx.clearRect(0, 0, width, height);
    if (grade.saturate !== 1 || grade.brightness !== 1) ctx.filter = `saturate(${grade.saturate}) brightness(${grade.brightness})`;
    ctx.drawImage(source, 0, 0, width, height);
    ctx.filter = 'none';
    if (grade.weather && grade.weatherAlpha > 0) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.globalAlpha = grade.weatherAlpha;
        ctx.fillStyle = grade.weather;
        ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
    return target;
}
