// ui/modals/rescueIcons.mjs — the small drawn icons of The Great Rescue, shaped by light like Home's charms. Pure.
import { charmSrc, draw, glint, shade, star } from '../../features/homeCharms.mjs';

const OWN = {
    yes: `${shade(32, 60, 17)}<circle cx="32" cy="31" r="26" fill="{emerald*}"/><path d="M19 32L28.500 41.500L46 22" fill="none" stroke="#fff" stroke-width="7.500" stroke-linecap="round" stroke-linejoin="round"/>${glint(21, 16, 7, 3.6)}`,
    again: `${shade(32, 60, 17)}<circle cx="32" cy="31" r="26" fill="{honey*}"/><path d="M45 31A13.500 13.500 0 1 1 39 20.200" fill="none" stroke="#fff" stroke-width="6.500" stroke-linecap="round"/><path d="M35 10L49 19L36 29Z" fill="#fff"/>${glint(20, 16, 6, 3.2)}`,
    swap: `<path d="M8 24C14 9 38 6 48 17L54 11V31H34L41 24C33 17 20 19 17 28Z" fill="{sapphire}"/><path d="M56 40C50 55 26 58 16 47L10 53V33H30L23 40C31 47 44 45 47 36Z" fill="{amethyst}"/>`,
    speak: `${shade(34, 60, 15)}<path d="M10 9H54C58 9 60 12 60 15V39C60 43 58 45 54 45H34L20 58V45H10C6 45 4 43 4 39V15C4 12 6 9 10 9Z" fill="{paper}"/><path d="M10 9H54C58 9 60 12 60 15V22C44 16 20 16 4 22V15C4 12 6 9 10 9Z" fill="#fff" opacity=".6"/><circle cx="19" cy="28" r="4.200" fill="{amethyst}"/><circle cx="32" cy="28" r="4.200" fill="{ruby*}"/><circle cx="45" cy="28" r="4.200" fill="{gold}"/>`,
    look: `<path d="M4 33C13 17 23 11 32 11S51 17 60 33C51 47 42 52 32 52S13 47 4 33Z" fill="{paper}"/><circle cx="32" cy="32" r="14" fill="{sapphire*}"/><circle cx="32" cy="32" r="6.500" fill="#1d1233"/><circle cx="27" cy="26" r="3.600" fill="#fff"/>`,
    shut: `<path d="M4 27C13 42 23 47 32 47S51 42 60 27C51 34 42 37 32 37S13 34 4 27Z" fill="{amethyst}"/><path d="M12 41L7 48M23 46L20 55M41 46L44 55M52 41L57 48" stroke="{honey}" stroke-width="4" stroke-linecap="round"/>`,
    spark: `<circle cx="32" cy="32" r="30" fill="{glow*}"/>${star(32, 33, 15, '{gold}')}${glint(26, 26, 4, 2.2)}`,
    spent: `<circle cx="32" cy="33" r="11" fill="#8d86a8" opacity=".5"/><circle cx="32" cy="33" r="5" fill="#cfc8e4" opacity=".5"/>`,
    flag: `${shade(20, 60, 9)}<path d="M15 6H20V60H15Z" fill="{wood}"/><path d="M20 8C32 2 40 14 56 7L50 20L56 33C40 40 32 28 20 34Z" fill="{ruby}"/><path d="M20 8C32 2 40 14 56 7L54 12C40 18 32 6 20 13Z" fill="#fff" opacity=".35"/>`
};
const cache = {};
export function rescueIconSrc(name) { return cache[name] || (cache[name] = OWN[name] ? draw(OWN[name]) : charmSrc(name)); }
export const rescueIcon = (name, cls = '') => `<img class="grc-icon ${cls}" src="${rescueIconSrc(name)}" alt="" aria-hidden="true" draggable="false">`;
export const RESCUE_ICONS = Object.keys(OWN);
