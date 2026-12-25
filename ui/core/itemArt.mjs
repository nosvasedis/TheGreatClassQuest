// ui/core/itemArt.mjs — the item window's own drawings: what stands in for an item that has no
// picture (an open chest with the gem of its rarity), the keepsakes of the campfire, the stone the
// drawn things float over, and the window's small signs. Same light as Home's charms: gradients,
// a bright upper-left edge, a soft shade below, never outlines. Pure: no state, no DOM.
import { charmSrc, draw, glint, star } from '../../features/homeCharms.mjs';
import { satchelIcon } from '../modals/satchelArt.mjs';

const twinkle = (x, y, r, o = 1) => `<path d="M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z" fill="#fff8d8" opacity="${o}"/>`;
const dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="#cfe4ff" opacity=".28"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fff8dc"/>`;

const BODIES = {
    // the lid, open, seen from the front: the light inside it
    chestBack: `<path d="M7 36V25C7 11 18 6 32 6S57 11 57 25V36Z" fill="{gold}"/><path d="M9.500 36V25.500C9.500 13.500 20 9 32 9S54.500 13.500 54.500 25.500V36Z" fill="{wood}"/><path d="M12.500 36V26.500C12.500 16 22 12 32 12S51.500 16 51.500 26.500V36Z" fill="#40200f"/><path d="M12.500 36V26.500C12.500 16 22 12 32 12S51.500 16 51.500 26.500V36Z" fill="{ember}" opacity=".5"/><path d="M8.500 22C10 11.500 20 7.500 32 7.500" fill="none" stroke="#fffbe2" stroke-width="1" stroke-linecap="round" opacity=".8"/>`,
    chestFront: `<path d="M7.500 36H56.500L54.500 56C54.300 58.500 53 60 50.500 60H13.500C11 60 9.700 58.500 9.500 56Z" fill="{wood}"/><path d="M8.300 44C24 46.500 40 46.500 55.700 44L55.300 48C40 50.500 24 50.500 8.700 48Z" fill="#3d1d0c" opacity=".2"/><path d="M9 52C24 54 40 54 55 52L54.500 56C54.300 58.500 53 60 50.500 60H13.500C11 60 9.700 58.500 9.500 56Z" fill="#3d1d0c" opacity=".26"/><path d="M14 37H19.500L20.500 60H15.500ZM44.500 37H50L48.500 60H43.500Z" fill="{gold}"/><path d="M5.500 35C5.500 33.300 6.500 32.500 8 32.500H56C57.500 32.500 58.500 33.300 58.500 35V37C58.500 38.700 57.500 39.500 56 39.500H8C6.500 39.500 5.500 38.700 5.500 37Z" fill="{gold}"/><path d="M8 33.700H50" stroke="#fffbe2" stroke-width="1.100" stroke-linecap="round" opacity=".85"/><circle cx="32" cy="42" r="6.500" fill="{gold*}"/><path d="M32 38.700A2 2 0 0 1 33.200 42.300L34 46H30L30.800 42.300A2 2 0 0 1 32 38.700Z" fill="#6b3a0c" opacity=".8"/>${glint(29.500, 38.800, 1.900, 0.900)}`,
    // a promise kept: a star of amber glass with its flame inside
    ember: `<circle cx="32" cy="32" r="31" fill="{glow*}"/>${star(32, 33.500, 23, '{ember*}')}<path d="M32 10.500L38.600 25.300L32 33.500ZM54 26.500L42.700 37L32 33.500ZM45.600 52.200L32 44.500V33.500ZM18.400 52.200L21.300 37L32 33.500ZM10 26.500L25.400 25.300L32 33.500Z" fill="#a8400b" opacity=".2"/><path d="M32 20C33.500 26.500 41 30 40.500 37.500C40 43.500 36.500 46.500 32 46.500S24 43.500 23.500 37.500C23.200 33 26 31 26.800 28C28.500 29 29.200 30 29.700 31.500C31.500 28.500 32.500 24.500 32 20Z" fill="#fff3bf" opacity=".95"/><path d="M32.500 31C33 35 36.500 36.500 36 40.500C35.700 43.500 34 45 32 45S28 43.500 28 40.500C28 38 30.500 37 30.500 34.500C31.500 34 32.200 32.500 32.500 31Z" fill="#ffb23e"/>${glint(24.500, 24.500, 5, 1.900, -38, 0.75)}${twinkle(52, 12, 4.500)}${twinkle(11, 47, 3.500, 0.9)}${twinkle(13, 14, 2.500, 0.8)}`,
    // three promises: their own constellation under glass
    charm: `<path d="M32 1.500A5 5 0 1 1 31.900 1.500ZM32 4.300A2.200 2.200 0 1 0 32.100 4.300Z" fill="{gold}" fill-rule="evenodd"/><circle cx="32" cy="35" r="25" fill="{gold}"/><path d="M12 27C15 17.500 23 12 32 11.800" fill="none" stroke="#fffbe2" stroke-width="1.300" stroke-linecap="round" opacity=".85"/><circle cx="32" cy="35" r="20.800" fill="#7a4a10" opacity=".45"/><circle cx="32" cy="35.400" r="20" fill="{ink*}"/><circle cx="32" cy="35.400" r="20" fill="#150c38" opacity=".35"/><path d="M20 43L28 29.500L38.500 33.500L45 25M38.500 33.500L42 46" fill="none" stroke="#cfe4ff" stroke-width=".9" stroke-linecap="round" opacity=".75"/>${dot(20, 43, 1.500)}${dot(28, 29.500, 2)}${dot(38.500, 33.500, 1.500)}${dot(42, 46, 1.300)}${twinkle(45, 25, 4.500)}<path d="M15.500 30C18 22.500 24 18.500 31 18.500C25 22 21 27 19.500 33.500C17.500 34 15.500 33 15.500 30Z" fill="#fff" opacity=".2"/>`,
    // eight promises: a map drawn by their own guiding star
    map: `<path d="M6 16L23 10V50L6 56Z" fill="{paper}"/><path d="M23 10L41 16V56L23 50Z" fill="{paper}"/><path d="M23 10L41 16V56L23 50Z" fill="#8a5a22" opacity=".2"/><path d="M41 16L58 10V50L41 56Z" fill="{paper}"/><path d="M23 10L26 11V51L23 50ZM41 16L44 15V55L41 56Z" fill="#fff" opacity=".45"/><path d="M8 48C14 41 20 47 27 43S44 45 56 38V48.500L41 53.500L23 47.500L8 53Z" fill="{teal}" opacity=".4"/><path d="M13 44L21 34L33 38L45 26" fill="none" stroke="#5b4aa8" stroke-width="1.700" stroke-dasharray=".1 3.200" stroke-linecap="round"/><circle cx="13" cy="44" r="2.300" fill="{amethyst*}"/><circle cx="21" cy="34" r="1.900" fill="{amethyst*}"/><circle cx="33" cy="38" r="1.900" fill="{amethyst*}"/><circle cx="48" cy="22" r="11" fill="{glow*}"/>${star(48, 22.500, 7, '{gold}')}${glint(45.800, 20, 1.700, 0.700, -40, 0.9)}`,
    // twelve promises: the sky itself, measured in gold
    astrolabe: `<path d="M32 1A5.500 5.500 0 1 1 31.900 1ZM32 4A2.500 2.500 0 1 0 32.100 4Z" fill="{gold}" fill-rule="evenodd"/><path d="M32 9A26 26 0 1 1 31.900 9ZM32 14.500A20.500 20.500 0 1 0 32.100 14.500Z" fill="{gold}" fill-rule="evenodd"/><circle cx="32" cy="35" r="20.700" fill="{sapphire*}"/><circle cx="32" cy="35" r="20.700" fill="#1a1450" opacity=".6"/><g transform="rotate(-24 32 35)"><path d="M12.500 35A19.500 8.500 0 1 1 51.500 35A19.500 8.500 0 1 1 12.500 35ZM14.800 35A17.200 6.500 0 1 0 49.200 35A17.200 6.500 0 1 0 14.800 35Z" fill="{gold}" fill-rule="evenodd"/></g><path d="M30.800 14.500H33.200V55.500H30.800ZM11.500 33.800H52.500V36.200H11.500Z" fill="{gold}" opacity=".7"/>${star(32, 35, 10, '{gold*}')}${glint(28.600, 30.600, 2.500, 1, -40, 0.9)}<path d="M9.500 28C12.500 17.500 21 11 31 10.500" fill="none" stroke="#fffbe2" stroke-width="1.300" stroke-linecap="round" opacity=".85"/>${twinkle(20, 24, 2.500, 0.9)}${twinkle(45, 46, 2, 0.8)}`,
    // small signs
    use: `${star(26, 38, 20, '{gold}')}${glint(20, 31, 4.500, 1.800, -40, 0.9)}${twinkle(51, 15, 10)}${twinkle(55, 40, 5, 0.9)}`,
    wait: `<circle cx="32" cy="32" r="27" fill="{mist*}"/><path d="M37 13C26 14 19 22 19 32S27 50 38 51C32 47 29 40 29 32S32 17 37 13Z" fill="{paper}"/>${twinkle(43, 27, 5.500, 0.95)}`,
};

const drawn = new Map();
const src = (name) => {
    if (!drawn.has(name)) drawn.set(name, BODIES[name] ? draw(BODIES[name]) : charmSrc(name));
    return drawn.get(name);
};

/** One of the window's small signs: its own, else one of the Satchel's or Home's. */
export function itemSign(name, cls = '') {
    return BODIES[name] ? `<img class="sat-icon${cls ? ` ${cls}` : ''}" src="${src(name)}" alt="" draggable="false">` : satchelIcon(name, cls);
}

/** Which of our keepsake drawings an item has ('' for none). By id, so every copy ever kept gets it. */
export function keepsakeDrawing(id = '') {
    const key = String(id);
    if (key.startsWith('ember_')) return 'ember';
    const step = /^starpath_(\d+)_/.exec(key)?.[1];
    return { 3: 'charm', 8: 'map', 12: 'astrolabe' }[step] || '';
}

export function keepsakeArt(name) {
    return `<img class="itw-drawing" src="${src(name)}" alt="" draggable="false">`;
}

/** An item with no picture: an open chest, with the gem of its rarity rising from it. */
export function chestArt(tier = '') {
    return `<span class="itw-chest"><img src="${src('chestBack')}" alt="" draggable="false">${satchelIcon(tier || 'star', 'itw-chest__gem')}<img src="${src('chestFront')}" alt="" draggable="false"></span>`;
}

/** An old relic with no drawing of its own: the bottled light of the Satchel's relic pocket. */
export function bottleArt() {
    return satchelIcon('relic', 'itw-drawing');
}

const STONE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 150"><defs>
<linearGradient id="s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8a689"/><stop offset=".24" stop-color="#fffaf0"/><stop offset=".55" stop-color="#e4d5bb"/><stop offset="1" stop-color="#8a745a"/></linearGradient>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b87a22"/><stop offset=".25" stop-color="#fff3bd"/><stop offset=".55" stop-color="#f3bd47"/><stop offset="1" stop-color="#97590f"/></linearGradient>
<radialGradient id="t" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="#fffefa"/><stop offset=".6" stop-color="#f4e9d4"/><stop offset="1" stop-color="#d9c6a4"/></radialGradient>
<radialGradient id="o"><stop offset="0" stop-color="#12061f" stop-opacity=".55"/><stop offset="1" stop-color="#12061f" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="200" cy="124" rx="198" ry="25" fill="url(#o)"/>
<path d="M44 78C44 78 50 118 58 120C100 138 300 138 342 120C350 118 356 78 356 78Z" fill="url(#s)"/>
<path d="M52 104C110 126 290 126 348 104L345 113C290 134 110 134 55 113Z" fill="url(#g)"/>
<path d="M30 52V64C30 88 106 100 200 100S370 88 370 64V52Z" fill="url(#g)"/>
<path d="M30 60C40 84 116 94 200 94S360 84 370 60V64C370 88 294 100 200 100S30 88 30 64Z" fill="#5f3208" opacity=".28"/>
<ellipse cx="200" cy="52" rx="170" ry="35" fill="url(#g)"/><ellipse cx="200" cy="51" rx="161" ry="31" fill="url(#t)"/>
<ellipse cx="200" cy="54" rx="92" ry="17" fill="url(#o)" opacity=".5"/></svg>`;
const STONE_SRC = `data:image/svg+xml,${encodeURIComponent(STONE.replace(/\n/g, ''))}`;

/** The round stone with its gold rim that drawn things float over. */
export function stoneArt() {
    return `<img class="itw-stone" src="${STONE_SRC}" alt="" draggable="false">`;
}

/** The pager's arrows, in the colour of the words around them. */
export function arrowSign(way = 'next') {
    return `<svg class="itw-arrow" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="${way === 'next' ? 'M12 7.500 20.500 16 12 24.500' : 'M20 7.500 11.500 16 20 24.500'}" fill="none" stroke="currentColor" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
