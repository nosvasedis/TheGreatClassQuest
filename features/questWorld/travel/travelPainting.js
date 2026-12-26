/**
 * The paintings of the travelling view: kept on this device, or painted now by a worker away from the page.
 * One worker, one job at a time; it goes home when there is nothing left to paint.
 */
import { quietly } from '../../../utils/runtimeMetrics.js';
import { ART_VERSION } from '../worldArt.mjs';
import { PAINTED } from './travelCamera.mjs';

const STORE = 'gcq-quest-travel'; const VERSION = `v${ART_VERSION}-f`;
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
        worker.postMessage({ season, light, soft, window: PAINTED, width, columns: Math.ceil(width / 2048), detail: width < 3000 ? 1 : lite ? 1.2 : 1.35, shadow: width < 4000 ? 2048 : 4096, reliefWidth: RELIEF_WIDTH });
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
export const getPainting = async (job) => (await keptPainting(job)) || paint(job);
/** How wide the land is painted for this window. */
export const widthFor = ({ lite, pixels }) => (lite ? 3072 : pixels > 1700 ? 6144 : 4096);
