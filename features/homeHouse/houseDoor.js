// features/homeHouse/houseDoor.js: Home's way to the class's house. Small, part of the first load; everything else
// (features/homeHouse/house.js) comes when a class is in view, or while Home rests.
import { homeOpening } from '../homeTurn.js';
import { quietly } from '../../utils/runtimeMetrics.js';

let asked = null; let house = null;
/** The class then stands on the green, as medallions (features/homePartyCard.mjs). */
const without = (page) => (error) => { page?.classList.add('is-hh-none'); quietly('home house')(error); };
const load = () => (asked ||= import('./house.js').then((m) => { house = m; return m; }).catch((error) => { asked = null; throw error; }));

/** Before the page turns. `next` = the new page. { off, near }: the camera sets off (the house is ready), and it is nearly there. */
export function houseSetsOff(page, next) {
    const to = next.querySelector('.hh'); if (!to || !used(page) || (!house && !to.dataset.hhClass)) return { off: Promise.resolve(), near: Promise.resolve() };
    let gone; const away = new Promise((r) => { gone = r; }); const going = Promise.resolve(house ? house.setOff(page, to.dataset, gone) : load().then((m) => m.setOff(page, to.dataset, gone))).catch(without(page)).finally(gone); const atMost = (ms) => new Promise((r) => { setTimeout(r, ms); });
    return { off: Promise.race([away, atMost(1300)]), near: Promise.race([going, atMost(4200)]) };
}
let resting = false;
const warm = () => { const go = () => { void load().then((m) => m.warmHouses()).catch(quietly('home house')); }; if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 2500 }); else go(); };
// The hand on its way to the class picker is the first sign that a class is wanted.
if (typeof document !== 'undefined') document.addEventListener('pointerover', (e) => { if (!house && e.target.closest?.('#header-class-selector-btn, .csky-tile')) void load().catch(quietly('home house')); }, { passive: true });
/** The computer's Home and the phone's may both be in the page. There is one house, and it stands in the one that is used. */
const used = (page) => Boolean(page) && page.classList.contains('hv-page--phone') === document.body.classList.contains('gcq-mobile');
let waits = false;
/** After every drawing of Home. While the loading screen opens it, the camera waits in the village until Lumi has settled. */
export function wakeHouse(root) {
    const place = root?.querySelector('.hh'); if (!place || !used(place.closest('.hv-page'))) return;
    if (!place.dataset.hhClass && !house) { if (!asked && !resting) { resting = true; if (homeOpening()) window.addEventListener('gcq:home-open', () => setTimeout(warm, 900), { once: true }); else setTimeout(warm, 900); } return; }
    if (homeOpening() === 'dark') { if (!waits) { waits = true; void load().then((m) => m.prepare(root)).catch(quietly('home house')); window.addEventListener('gcq:lumi-home', () => { waits = false; wakeHouse(root); }, { once: true }); } return; }
    if (house) house.arrive(root); else void load().then((m) => m.arrive(root)).catch(without(place.closest('.hv-page')));
}
