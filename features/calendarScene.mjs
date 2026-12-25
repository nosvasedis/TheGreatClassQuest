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

/** The almanac's dial on the header: half day, half night. */
export const ALMANAC_CREST = `<svg viewBox="0 0 64 64" focusable="false"><circle cx="32" cy="32" r="29" fill="#c98e2c" stroke="#7d4f10" stroke-opacity=".6" stroke-width="1.5"/><circle cx="32" cy="32" r="26.5" fill="#f3c158"/><path d="M12 18a24 24 0 0 1 40 0" fill="none" stroke="#fff6cf" stroke-opacity=".75" stroke-width="1.6" stroke-linecap="round"/><circle cx="32" cy="32" r="23.5" fill="#9e6a1c" opacity=".38"/><path d="M32 10a22 22 0 0 0 0 44z" fill="#ffe47d"/><path d="M32 10a22 22 0 0 0-16 7 22 22 0 0 1 16 37z" fill="#f5bd42" opacity=".35"/><path d="M32 10a22 22 0 0 1 0 44z" fill="#2a3f9c"/><path d="M32 10a22 22 0 0 1 22 22 22 22 0 0 0-22-18z" fill="#526cd6" opacity=".4"/><circle cx="22" cy="32" r="7" fill="#ffcf54" opacity=".5"/><circle cx="22" cy="32" r="5" fill="#f58a1f"/><circle cx="20.5" cy="30.5" r="1.8" fill="#ffe89e" opacity=".8"/><path d="M22 20v4M22 40v4M12.5 32h3M15 25l2.5 2.5M15 39l2.5-2.5" stroke="#f58a1f" stroke-width="2.4" stroke-linecap="round"/><path d="M45 25a8 8 0 1 0 3 12 8 8 0 0 1-3-12z" fill="#fff3c4"/><circle cx="46" cy="20" r="1.3" fill="#fff6d0"/><circle cx="41" cy="44" r="1.1" fill="#fff6d0"/><circle cx="48" cy="41" r=".9" fill="#d8e4ff"/><path d="M32 10v44" stroke="#f3c158" stroke-width="1.3" opacity=".85"/></svg>`;
