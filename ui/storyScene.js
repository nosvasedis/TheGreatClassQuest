// ui/storyScene.js — the painted valley as the sign-in book, the gate and the loading screens show
// it. One place decides which of Home's pictures fits this month, hour and weather, and the sky's
// colours are Home's own (styles/sky_weather.css), so all of them are the same place.
import { SNOWY, villagePicture } from '../features/homeVillagePicture.mjs';
import { villageSrc } from '../features/homeVillageArt.js';
import { resolveSkyScene } from '../features/skyWeather.mjs';
import { loadingSkyPlan } from '../features/skyMemory.mjs';

const bookSrc = (name) => new URL(`../assets/storybook/${name}.avif`, import.meta.url).href;

/** Where the castle stands in each picture (shares of its width and height). */
export const CASTLE = { wide: [0.655, 0.24], tall: [0.695, 0.3] };

/** How near to the castle the loading screens begin, and where Lumi waits in them (shares of the screen). */
export const VALLEY_NEAR = { wide: 1.16, tall: 1.3 };
export const LUMI_SPOT = { wide: [0.42, 0.37], tall: [0.3, 0.36] };

export const storyView = () => (window.matchMedia?.('(min-width: 1024px)').matches === false ? 'tall' : 'wide');

/**
 * The sky's words for right now, written on <html> where the palette reads them. Once the app's
 * own sky runs (features/skyWeatherStage.js) its words are the ones used here.
 */
export function storySky(force) {
    const d = document.documentElement.dataset;
    if (force || !d.wxLight) {
        const now = Date.now();
        const plan = loadingSkyPlan(now);
        const scene = force || resolveSkyScene(plan.weather || {}, { now, ...plan.sun });
        d.wxLight = scene.light;
        d.wxTone = scene.tone;
        d.wxNight = scene.isNight ? '1' : '0';
    }
    return { light: d.wxLight, tone: d.wxTone || 'fair' };
}

/** The addresses of every picture the scene is made of, for this month, hour and weather. */
export function storyPictures(view = storyView()) {
    const { light, tone } = storySky();
    const village = villagePicture(new Date().getMonth(), light, tone);
    const [look, lit] = village.split('-');
    return {
        village,
        land: villageSrc(view, village),
        glade: villageSrc('glade', village),
        realm: villageSrc('realm', village),
        ...Object.fromEntries(['cottage', 'hall', 'castle'].map((house) => [house, bookSrc(`house-${house}-${SNOWY.has(look) ? 'snow' : 'green'}`)])),
        gate: bookSrc(`gate-${SNOWY.has(look) ? 'snow' : 'green'}-${lit}`),
        door: bookSrc(`doors-${lit}`),
        table: bookSrc(`table-${lit}`)
    };
}

const pic = (part, cls) => `<img class="${cls}" data-story="${part}" alt="" draggable="false" decoding="async">`;
const CLOUDS = [0, 1, 2].map((i) => villageSrc('cloud', String(i)));

/** `heavens`: the sun, moon and stars, behind the clouds (ui/heavens.js). */
export const storySkyHtml = (heavens = '') => `<div class="story-sky"></div>${heavens}<div class="story-clouds">${CLOUDS.map((src, i) => `<img class="story-cloud story-cloud--${i}" data-story-src="${src}" alt="" draggable="false" decoding="async">`).join('')}</div>`;
export const storyGateHtml = () => `<div class="story-gate"><div class="story-gate__light"></div><div class="story-gate__leaf story-gate__leaf--left">${pic('door', 'story-gate__pic')}</div><div class="story-gate__leaf story-gate__leaf--right">${pic('door', 'story-gate__pic')}</div>${pic('gate', 'story-gate__pic')}</div>`;
export const storyLandHtml = (cls = '') => pic('land', `story-land${cls ? ` ${cls}` : ''}`);
export const storyGladeHtml = () => pic('glade', 'story-glade');

/** Gives every picture inside `root` its address (nothing is fetched before a screen is needed). */
export function dressStoryScene(root) {
    if (!root) return;
    const src = storyPictures();
    root.querySelectorAll('[data-story]').forEach((img) => {
        const next = src[img.dataset.story];
        if (next && img.getAttribute('src') !== next) img.src = next;
    });
    root.querySelectorAll('[data-story-src]').forEach((img) => { if (!img.src) img.src = img.dataset.storySrc; });
    root.dataset.storyLight = src.village.split('-')[1];
}
