// features/homeHouse/cuts.js: the children cut into their moving parts (campHeroes.js), kept on this computer. Cutting one
// takes about a fifth of a second; a class that has been cut once is there at once, today and next week.
import { ART } from '../heroArt/element.js';
import { cutCampHero } from '../questWorld/travel/campHeroes.js';

const STORE = 'gcq-house-heroes'; const MOST = 260; const near = new Map(); const known = new Set(); let count = 0;
const addressOf = (raw, cell) => `https://house.invalid/${ART}/${cell.join('x')}/${encodeURIComponent(JSON.stringify(raw))}`;
const store = async () => { try { return await caches.open(STORE); } catch { return null; } };

async function save(at, made) {
    const box = await store(); if (!box) return; const blob = await new Promise((r) => { made.canvas.toBlob(r, 'image/webp', 0.92); }); if (!blob) return;
    try { await box.put(at, new Response(blob, { headers: { 'x-cut': JSON.stringify({ spots: made.spots, top: made.top }) } })); known.add(at); count += 1; if (count % 12 === 1) { const all = await box.keys(); for (const old of all.slice(0, Math.max(0, all.length - MOST))) await box.delete(old); } } catch { /* full or private: it is cut again next time */ }
}
/** Keeping takes the picture back from the graphics card, which stops everything for a moment: it waits its turn, long after the camera has landed. */
const waiting = []; let keeping = 0;
function later(at, made) {
    waiting.push([at, made]); if (keeping) return; const next = () => { const one = waiting.shift(); if (!one) { keeping = 0; return; } const go = () => void save(...one).finally(() => { keeping = setTimeout(next, 700); }); if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 4000 }); else go(); }; keeping = setTimeout(next, 7000);
}
/** { canvas (a picture), spots, top } of one child. */
export function cutOf(raw, cell) {
    const at = addressOf(raw, cell); const got = near.get(at); if (got) { near.delete(at); near.set(at, got); return got; }
    const job = (async () => {
        const hit = await (await store())?.match(at).catch(() => null);
        if (hit) { try { const { spots, top } = JSON.parse(hit.headers.get('x-cut')); known.add(at); return { spots, top, canvas: await createImageBitmap(await hit.blob(), { premultiplyAlpha: 'premultiply' }) }; } catch { /* damaged: cut anew */ } }
        const made = await cutCampHero(raw, cell); later(at, made); return made;
    })();
    near.set(at, job); job.catch(() => near.delete(at)); if (near.size > 40) near.delete(near.keys().next().value); return job;
}
/** Only seen to be on the computer, for a class that may be opened later. True when there was something to cut. */
export async function keepCut(raw, cell) {
    const at = addressOf(raw, cell); if (known.has(at)) return false; const box = await store(); if (!box) return false; if (await box.match(at).catch(() => null)) { known.add(at); return false; }
    await save(at, await cutCampHero(raw, cell)); return true;
}
