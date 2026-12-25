// The Team Quest world in the distance of the Home village (features/homeRealm.mjs): its pictures, and its rest while
// nobody sees it. It is scenery only: it never follows the pointer and cannot be pressed.
import '../styles/home_realm.css';
import { villageRealmHtml, farRealmHtml } from './homeRealm.mjs';
import { morphChildNodes } from '../utils/domMorph.mjs';

const artUrls = {
    isle: new URL('../assets/home-village/life-isle.avif', import.meta.url).href,
    palace: new URL('../assets/home-village/life-palace.avif', import.meta.url).href,
    'geese-up': new URL('../assets/home-village/life-geese-up.avif', import.meta.url).href,
    'geese-down': new URL('../assets/home-village/life-geese-down.avif', import.meta.url).href,
    swan: new URL('../assets/home-village/life-swan.avif', import.meta.url).href,
    cloud: new URL('../assets/home-village/cloud-2.avif', import.meta.url).href
};

/** The realm's markup with its pictures. `realm` comes from features/homeFacts.js. */
export const currentRealmHtml = (realm, view = 'wide') => villageRealmHtml(realm, { view, art: (name) => artUrls[name] });

/** The far distance, to stand behind the land in Home's sky. */
export const currentFarRealmHtml = (realm, view = 'wide') => farRealmHtml(realm, { view, art: (name) => artUrls[name] });

/** Home's sky stays through every refresh; only its far distance is brought up to date, when it has
 * changed, and always in place: a picture put there anew would blink. */
export function syncFarRealm(sky, nextSky) {
    const old = sky.querySelector('[data-hr-heavens]'); const next = nextSky.querySelector('[data-hr-heavens]');
    if (!old || !next || old.dataset.hrHeavens === next.dataset.hrHeavens) return;
    Object.assign(old.dataset, next.dataset);
    morphChildNodes(old, next.cloneNode(true));
}

/** Classes this file adds to what Home draws: a live refresh leaves them. */
export const REALM_SCRIPT_CLASSES = ['is-resting'];

let watcher = null;
let watched = null;
/** After every drawing of Home: scrolled away, or with another tab of the app open, everything rests. */
export function wakeRealm(root = document) {
    const panel = root.querySelector('.hv.greeting-panel');
    if (!panel || panel === watched || typeof IntersectionObserver === 'undefined') return;
    watched = panel;
    watcher?.disconnect();
    watcher = new IntersectionObserver(([entry]) => panel.classList.toggle('is-resting', !entry.isIntersecting));
    watcher.observe(panel);
}
