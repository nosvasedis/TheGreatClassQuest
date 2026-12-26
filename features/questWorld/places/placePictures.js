/** The painted places: got from this device or painted once (travelPainting.js), kept small for the postcards. */
import { getSolarTimes } from '../../../utils.js';
import { currentLightSpan, moonPhase } from '../../../utils/dayCycle.mjs';
import { computeSkyScene, getLastSkyReading, getSkyScene } from '../../skyWeatherStage.js';
import { monthLookFor } from '../monthLook.mjs';
import { lookFor } from '../travel/travelLook.mjs';
import { getCampPainting } from '../travel/travelPainting.js';

const small = new Map(); const coming = new Map(); let line = Promise.resolve();
const keyOf = (id, air) => `${air.season}|${air.light}|${air.soft ? 1 : 0}|${id}`;
/** The month and the hour outside, for a window that has no map behind it. */
export function airNow() {
    const sun = { now: Date.now(), ...getSolarTimes() };
    return { season: monthLookFor(Date.now()), ...lookFor(getSkyScene() || computeSkyScene(getLastSkyReading(), sun), currentLightSpan(sun.now, sun.sunrise, sun.sunset), moonPhase(sun.now)) };
}
/** One painting at a time: { back, front }, or a rejection where nothing can be painted. The caller closes them. What is no longer `wanted` is not painted. */
export function placePainting(id, air, { lite = false, wanted = () => true } = {}) {
    const job = { season: air.season, place: id, light: air.light, soft: Boolean(air.soft), width: lite ? 1100 : 1600 };
    const mine = line.then(() => { if (!wanted()) throw new Error('turned on'); return getCampPainting(job); }); line = mine.catch(() => {}); return mine.then((pic) => { keepSmall(id, air, pic); return pic; });
}
function keepSmall(id, air, { back, front }) {
    const key = keyOf(id, air); if (small.has(key)) return;
    const c = document.createElement('canvas'); c.width = 640; c.height = 360; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(back, 0, 0, 640, 360); x.drawImage(front, 0, 0, 640, 360);
    small.set(key, c); if (small.size > 24) small.delete(small.keys().next().value);
}
/** The small picture if it is there already. */
export const placeSmall = (id, air) => small.get(keyOf(id, air)) || null;
/** Brings the small picture (used while the map lies open and quiet). */
export function warmPlace(id, air, options) {
    const key = keyOf(id, air); if (small.has(key)) return Promise.resolve(small.get(key));
    if (!coming.has(key)) coming.set(key, placePainting(id, air, options).then((pic) => { pic.back.close?.(); pic.front.close?.(); return small.get(key); }).finally(() => coming.delete(key)));
    return coming.get(key);
}
/** Hangs a place in a small frame: its sky at once, its picture as soon as it is painted (never on a weak machine that has none yet). */
export function hangPlace(box, id, air, { up = false, lite = false } = {}) {
    const hang = (pic) => { const c = document.createElement('canvas'); c.width = pic.width; c.height = pic.height; c.getContext('2d').drawImage(pic, 0, 0); box.prepend(c); };
    box.style.background = skyOf(air, up); const ready = placeSmall(id, air);
    if (ready) hang(ready); else if (!lite) warmPlace(id, air).then((pic) => { if (pic && box.isConnected && !box.querySelector('canvas')) hang(pic); }).catch(() => { /* the sky stays */ });
}
const rgb = (c) => `rgb(${c.map((v) => Math.round(Math.min(1, v) * 255)).join(' ')})`;
/** The sky behind a place, as a CSS background. The Crystal Sky has its own. */
export const skyOf = (air, up) => {
    const night = air.night > 0.5; const pair = up ? (night ? ['#1d1650', '#6d58b8'] : air.light === 'golden' || air.light === 'dawn' ? ['#7d7fe0', '#ffd3dc'] : ['#6f8df0', '#e6dcff']) : [rgb(air.top), rgb(air.low)];
    return `linear-gradient(180deg, ${pair[0]}, ${pair[1]} 72%)`;
};
