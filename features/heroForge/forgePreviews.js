// features/heroForge/forgePreviews.js: small pictures of the child's own hero with each choice on, for the shelves of
// the Hero Maker. Painted one at a time in the worker, after the big hero; a newer wish always goes first, and a card
// keeps its last picture until the new one is there, so nothing ever flashes.
import { heroPicture } from '../heroArt/element.js';
import { heroKey } from '../heroArt/recipe.mjs';
import { quietly } from '../../utils/runtimeMetrics.js';

const MOST = 220; const SIZE = 184;
/** show(slot, url): puts a finished picture on its card. */
export function createPreviews(show) {
    const made = new Map(); const now = new Map(); let turn = 0; let gone = false;
    const drop = () => { for (const [key, url] of made) { if (made.size <= MOST) break; if ([...now.values()].includes(url)) continue; URL.revokeObjectURL(url); made.delete(key); } };
    return {
        /** The picture a card shows now, or ''. */
        urlOf: (slot) => now.get(slot) || '',
        /** list: [{ slot, hero, frame, bare }], the ones in view first. */
        async want(list) {
            const mine = ++turn;
            for (const w of list) {
                const key = `${w.frame}|${w.bare}|${heroKey(w.hero)}`; let url = made.get(key);
                if (!url) {
                    try { const blob = await heroPicture(w.hero, SIZE, { frame: w.frame, bare: w.bare }); url = URL.createObjectURL(blob); } catch (error) { quietly('hero preview')(error); continue; }
                    if (gone) { URL.revokeObjectURL(url); return; } made.set(key, url);
                }
                if (mine !== turn) return; now.set(w.slot, url); show(w.slot, url);
            }
            drop();
        },
        /** Pictures of the last tab are not kept on the cards of the next. */
        stop() { turn++; },
        end() { gone = true; turn++; made.forEach((url) => URL.revokeObjectURL(url)); made.clear(); now.clear(); }
    };
}
