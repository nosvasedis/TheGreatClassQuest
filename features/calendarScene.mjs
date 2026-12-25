/**
 * The Quest Calendar's picture: Home's painted land in each month of the year, like the picture on a
 * wall calendar. The land is cut from Home's own art (tools/home-art/almanac.py, assets/almanac); the
 * sky, its sun or moon and the mill's sails are drawn here, so only a small strip has to load.
 * Pure strings: no state, no DOM. Drawn by ui/tabs/calendarAlmanac.js and ui/daySceneHeader.js.
 */
import { MONTH_LOOKS, monthLookFor } from './questWorld/monthLook.mjs';

/** Skies from the zenith to the horizon's haze. */
const SKY = {
    autumn: ['#5fa6dc', '#a8d0ec', '#ffe9c9'],
    winter: ['#5a96dc', '#9cc8f0', '#eef6ff'],
    spring: ['#55b1ec', '#97d6f8', '#f0fbff'],
    summer: ['#259be2', '#74cbf5', '#e6f9ff'],
};
const SKY_OF = {
    october: ['#e08a4c', '#f8bd7e', '#fff0d2'],
    november: ['#7d94b2', '#b4c2d4', '#fbeedd'],
    december: ['#3f6cbc', '#86aee2', '#f4f4ff'],
    february: ['#7da6e6', '#bdd0f4', '#ffeef4'],
};
const NIGHT = ['#111a4a', '#29357c', '#6a6bb0'];

/** Where the month's own strip of land lives. */
export const almanacSrc = (key, night = false) => new URL(`../assets/almanac/${key}-${night ? 'night' : 'day'}.avif`, import.meta.url).href;

/** What drifts through the picture. Drawn as a handful of small HTML bits, never as SVG motion. */
export const SCENE_DRIFT = Object.freeze({
    september: 'leaf', october: 'leaf', november: 'leaf', december: 'snow', january: 'snow', february: 'petal',
    march: '', april: 'petal', may: '', june: '', summer: '',
});

/**
 * The month's landscape. `month` is 0 to 11; `progress` (0 to 1) is how far the month has gone:
 * the sun has travelled that far across the sky. `night` is the same land after dusk (the day log).
 */
export function monthSceneHtml(month, { progress = 0.5, night = false } = {}) {
    const key = monthLookFor(new Date(2026, month, 15));
    const [top, mid, low] = night ? NIGHT : (SKY_OF[key] || SKY[MONTH_LOOKS[key].base]);
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    const x = (14 + p * 56).toFixed(1);
    const y = (30 - Math.sin(p * Math.PI) * 14).toFixed(1);
    return `<div class="qa-scene${night ? ' qa-scene--night' : ''}" data-look="${key}" style="--sky-top:${top};--sky-mid:${mid};--sky-low:${low};--sun-x:${x}%;--sun-y:${y}%" aria-hidden="true"><i class="qa-light"></i><span class="qa-land"><img src="${almanacSrc(key, night)}" alt="" width="1600" height="456" decoding="async" draggable="false"><i class="qa-sails"></i></span></div>`;
}
