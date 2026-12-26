// Paints Living Heroes away from the page, so no window ever waits for one (see element.js).
import { createComposer } from '../../functions/livingHero/compose.mjs';

const composer = createComposer(); const STORE = 'gcq-hero-pictures-2'; let queue = Promise.resolve(); let newest = {};
async function kept(key, make) {
    let store = null; const at = `https://hero.invalid/${encodeURIComponent(key)}`;
    try { store = await caches.open(STORE); const hit = await store.match(at); if (hit) return { blob: await hit.blob() }; } catch { store = null; }
    const made = await make(); try { await store?.put(at, new Response(made.blob)); const all = await store?.keys(); if (all?.length > 160) await store.delete(all[0]); } catch { /* full or private: fine */ }
    return made;
}
self.onmessage = ({ data }) => {
    const { id, who, hero, where, have, later, px, frame, bare, pose, key } = data; if (who) newest[who] = id;
    queue = queue.then(async () => {
        // A quick teacher presses faster than we paint: only the newest wish of each hero on the page is painted.
        if (who && newest[who] !== id) { self.postMessage({ id, ok: null }); return; }
        try { const ok = px ? (key ? await kept(key, () => composer.flat(hero, px, where, { frame, bare, pose })) : await composer.flat(hero, px, where, { frame, bare, pose })) : await composer.full(hero, where, have, later); self.postMessage({ id, ok }, ok.parts ? ok.parts.map((p) => p.bitmap).filter(Boolean) : []); } catch (error) { self.postMessage({ id, error: String(error?.message || error) }); }
    });
};
