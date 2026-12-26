/**
 * The paintings of the travelling view: kept on this device, or painted now by a worker away from the page.
 * One worker, one job at a time; it goes home when there is nothing left to paint.
 */
import { quietly } from '../../../utils/runtimeMetrics.js';
import { ART_VERSION } from '../worldArt.mjs';
import { PAINTED } from './travelCamera.mjs';

const STORE = 'gcq-quest-travel'; const VERSION = `v${ART_VERSION}-g`;
const RELIEF_WIDTH = 1024;
const nameOf = ({ season, light, soft, width }) => `/__quest-travel/${VERSION}/${season}-${light}${soft ? '-soft' : ''}-${width}`;
const openStore = async () => { try { return await caches.open(STORE); } catch { return null; } };

let queue = Promise.resolve();
/** Paints one picture: resolves with it, and stores it a little later. */
function paint(job) {
    const run = () => new Promise((resolve, reject) => {
        const worker = new Worker(new URL('./travelWorker.js', import.meta.url), { type: 'module' });
        let relief = null;
        const fail = (error) => { worker.terminate(); reject(error); done(); };
        let done = () => {};
        paint.busy = new Promise((free) => { done = free; });
        worker.onerror = (event) => fail(new Error(event.message || 'The land could not be painted'));
        worker.onmessage = async ({ data }) => {
            if (data.error) { fail(new Error(data.error)); return; }
            if (data.bitmap) { relief = data.relief; resolve({ picture: data.bitmap, relief, painted: data.ms }); return; }
            worker.terminate(); done();
            try {
                const store = await openStore(); if (!store || !data.blob) return;
                const name = nameOf(job);
                await store.put(`${name}.relief`, new Response(relief.data.slice())); await store.put(`${name}.webp`, new Response(data.blob));
                // Pictures of other months and older art make room.
                for (const request of await store.keys()) if (!new URL(request.url).pathname.startsWith(`/__quest-travel/${VERSION}/${job.season}-`)) await store.delete(request);
            } catch (error) { quietly('travelPainting store')(error); }
        };
        const { season, light, soft, width, lite } = job;
        worker.postMessage({ season, light, soft, window: PAINTED, width, columns: Math.ceil(width / 1024), rows: Math.ceil(width / 1024), detail: width < 3000 ? 1 : lite ? 1.2 : 1.35, shadow: width < 4000 ? 2048 : 4096, reliefWidth: RELIEF_WIDTH });
    });
    const mine = queue.then(run, run);
    // The next one waits until this one is also folded up for the store: two at once would choke a weak machine.
    queue = mine.then(() => paint.busy, () => {});
    return mine;
}

/** The picture kept on this device, or null. */
export async function keptPainting(job) {
    try {
        const store = await openStore(); const name = nameOf(job);
        const [kept, form] = await Promise.all([store?.match(`${name}.webp`), store?.match(`${name}.relief`)]);
        if (!kept || !form) return null;
        const data = new Uint8Array(await form.arrayBuffer());
        return { picture: await createImageBitmap(await kept.blob()), relief: { data, width: RELIEF_WIDTH, height: data.length / (RELIEF_WIDTH * 4) } };
    } catch { return null; }
}

let inHand = null;
/** Prepared on Home (travelAhead.js): the next map to open takes it without unpacking it first. */
export const holdReady = (kept) => { inHand?.picture.close?.(); inHand = kept; };
/** Any picture of this month's land kept here, the right light and the small ones first: it opens the map at once, and the right one follows. */
export async function keptLike(job) {
    if (inHand) { const mine = inHand; inHand = null; if (mine.job.season === job.season) return mine; mine.picture.close?.(); }
    try {
        const store = await openStore(); if (!store) return null;
        const found = (await store.keys()).map((r) => /\/([a-z]+)-([a-z]+)(-soft)?-(\d+)\.webp$/.exec(new URL(r.url).pathname)).filter((m) => m && m[1] === job.season && m[2] !== 'camp').map(([, season, light, soft, width]) => ({ season, light, soft: Boolean(soft), width: Number(width) }));
        const worth = (one) => (one.light === job.light ? 4 : 0) + (one.light === job.light && one.soft === job.soft ? 2 : 0) + (one.width <= 2048 ? 1 : 0);
        for (const one of found.sort((a, b) => worth(b) - worth(a) || a.width - b.width)) { const kept = await keptPainting(one); if (kept) return { ...kept, job: one }; }
    } catch { /* painted now */ }
    return null;
}

// ── The clearing round a class's campfire ──
const CAMPS_KEPT = 16;
const campName = ({ season, realm, cloth, place, light, soft, width }) => `/__quest-travel/${VERSION}/${season}-${place ? `place-${place}` : `camp-${realm}-${cloth}`}-${light}${soft ? '-soft' : ''}-${width}`;
/** { back, front }: the clearing (or a milestone: `place`, see land/placePlan.mjs) and the leaves before it, kept on this device or painted now. */
export async function getCampPainting(job) {
    const name = campName(job);
    try {
        const store = await openStore(); const [a, b] = await Promise.all([store?.match(`${name}.back.webp`), store?.match(`${name}.front.webp`)]);
        if (a && b) { const [back, front] = await Promise.all([a, b].map(async (one) => createImageBitmap(await one.blob()))); return { back, front }; }
    } catch { /* painted again */ }
    return new Promise((resolve, reject) => {
        const worker = new Worker(new URL('./travelWorker.js', import.meta.url), { type: 'module' });
        const fail = (error) => { worker.terminate(); reject(error); };
        worker.onerror = (event) => fail(new Error(event.message || 'The camp could not be painted'));
        worker.onmessage = async ({ data }) => {
            if (data.error) { fail(new Error(data.error)); return; }
            if (data.camp) { resolve({ back: data.camp[0], front: data.camp[1] }); return; }
            worker.terminate();
            try {
                const store = await openStore(); if (!store || !data.blobs) return;
                await store.put(`${name}.back.webp`, new Response(data.blobs[0])); await store.put(`${name}.front.webp`, new Response(data.blobs[1]));
                const kept = (await store.keys()).filter((r) => r.url.includes(job.place ? '-place-' : '-camp-')); for (const old of kept.slice(0, Math.max(0, kept.length - CAMPS_KEPT * 2))) await store.delete(old);
            } catch (error) { quietly('travelPainting camp store')(error); }
        };
        worker.postMessage({ camp: true, ...job, detail: job.width > 1500 ? 1.5 : 1.1 });
    });
}
export const getPainting = async (job) => (await keptPainting(job)) || paint(job);
/** How wide the land is painted for this window. */
export const widthFor = ({ lite, pixels }) => (lite ? 3072 : pixels > 1700 ? 6144 : 4096);
