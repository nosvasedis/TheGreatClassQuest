// Paints familiars away from the page, so no list or window ever waits for one (see element.js).
import { createComposer } from './compose.mjs';

const composer = createComposer();
const STORE = 'gcq-familiar-pictures';
let queue = Promise.resolve();

/** Small flat pictures are kept by the browser, so tomorrow's lists are there at once. */
async function kept(key, make) {
    let store = null; const at = `https://familiar.invalid/${encodeURIComponent(key)}`;
    try { store = await caches.open(STORE); const hit = await store.match(at); if (hit) return { blob: await hit.blob() }; } catch { store = null; }
    const made = await make(); try { await store?.put(at, new Response(made.blob)); } catch { /* full or private: fine */ }
    return made;
}
self.onmessage = ({ data: { id, recipe, px, marks, key, where } }) => {
    if (id === 'tidy') { caches.keys().then((all) => all.filter((n) => n.startsWith(STORE) && n !== STORE).forEach((n) => caches.delete(n))).catch(() => {}); return; }
    const job = async () => { try { self.postMessage({ id, ok: px ? await kept(key, () => composer.flat(recipe, px, where)) : await composer.full(recipe, marks, where) }); } catch (error) { self.postMessage({ id, error: String(error?.message || error) }); } };
    queue = queue.then(job);
};
