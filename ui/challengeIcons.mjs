// ui/challengeIcons.mjs: every small icon of the Hero's Challenge tab. Most are Home's charms
// (features/homeCharms.mjs); the few it does not hold are drawn below in the same way: 64 x 64, shaped by
// light, no outlines. An icon is one short tag (<i class="hci hci--crown">) and its picture is a style rule
// added once, so a class of thirty heroes carries no drawing twice.
import { charmSrc, draw, glint, shade, star } from '../features/homeCharms.mjs';

const ring = (cx, cy, r, w, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${fill}" stroke-width="${w}"/><path d="M${cx - r * 0.86} ${cy - r * 0.5}A${r} ${r} 0 0 1 ${cx + r * 0.1} ${cy - r}" fill="none" stroke="#fff" stroke-width="${w * 0.3}" stroke-linecap="round" opacity=".75"/>`;
const arrow = (fill, lit) => `<path d="M32 6L55 31C56.5 33 55.5 35 53 35H43V54C43 56.5 41.5 58 39 58H25C22.5 58 21 56.5 21 54V35H11C8.5 35 7.5 33 9 31Z" fill="${fill}"/><path d="M32 6L55 31C56.5 33 55.5 35 53 35H43V54C43 56.5 41.5 58 39 58H32Z" fill="#170a35" opacity=".16"/><path d="M31 12L15 30H25V52" fill="none" stroke="${lit}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`;
const lids = 'M4 34C13 18 23 12 32 12S51 18 60 34C51 48 41 53 32 53S13 48 4 34Z';

const OWN = {
    /** Up and down the board. */
    climb: `${shade(32, 60, 14)}${arrow('{emerald}', '#fff')}`,
    fall: `<g transform="rotate(180 32 32)">${arrow('{mist}', '#fff')}</g>`,
    /** Stars to catch the hero above: a small golden arrow. */
    chase: `${shade(32, 60, 14)}${arrow('{gold}', '#fff')}`,
    /** A shared place: two rings, linked. */
    rings: `${shade(32, 56, 22)}${ring(23, 32, 14, 7, '{gold}')}${ring(41, 32, 14, 7, '{silver}')}<path d="M30.5 20.300A14 14 0 0 1 36.700 28.5" fill="none" stroke="{gold}" stroke-width="7"/>`,
    /** Equal stars, split by the tie-break. */
    scales: `${shade(32, 60, 17)}<path d="M29.5 12H34.500V54H29.500Z" fill="{gold}"/><path d="M18 57C18 52 24 51 32 51S46 52 46 57V59H18Z" fill="{honey}"/><path d="M9 20C18 13 24 18 32 14S46 13 55 12" fill="none" stroke="{gold}" stroke-width="4.5" stroke-linecap="round"/><circle cx="32" cy="10" r="5" fill="{ruby*}"/><path d="M10 21L3 40M10 21L17 40M54 13L47 32M54 13L61 32" stroke="#c99a4a" stroke-width="1.800"/><path d="M0.5 39H19.500C19 46 15 49 10 49S1 46 .5 39Z" fill="{amethyst}"/><path d="M44.5 31H63.500C63 38 59 41 54 41S45 38 44.5 31Z" fill="{sapphire}"/>`,
    /** The herald's trumpet, with the class banner hanging from it. */
    horn: `<g transform="rotate(-24 32 32)"><path d="M17 33H37V52L32 47.5L27 53L22 47.5L17 52Z" fill="{amethyst}"/><path d="M27 33H37V52L32 47.5L27 53Z" fill="#2c1766" opacity=".2"/><path d="M17 33H37V36H17Z" fill="#2c1766" opacity=".28"/>${star(27, 41.5, 4.6, '#ffe08a')}<path d="M5 28.500H38C47 28.500 53 24 58 15C60.500 21 61.500 26 61.500 31S60.500 41 58 47C53 38 47 33.500 38 33.500H5Z" fill="{gold}"/><path d="M5 31.500H38C48 31.500 55 36 58 47C53 38 47 33.500 38 33.500H5Z" fill="#8a4a08" opacity=".35"/><path d="M8 29.700H38C46 29.700 52 26 56.500 19" fill="none" stroke="#fff" stroke-width="1.300" stroke-linecap="round" opacity=".85"/><ellipse cx="58.500" cy="31" rx="3.600" ry="16" fill="{honey}"/><ellipse cx="59" cy="31" rx="2" ry="12.500" fill="#7a3f0a" opacity=".75"/><rect x="1.500" y="26.500" width="5" height="9" rx="2.200" fill="{honey}"/><rect x="13" y="26.800" width="3.400" height="8.400" rx="1.500" fill="{honey}"/><rect x="37.500" y="26.800" width="3.400" height="8.400" rx="1.500" fill="{honey}"/></g>`,
    /** The teacher's peek, open and closed. */
    eye: `<path d="${lids}" fill="{paper}"/><path d="M4 34C13 18 23 12 32 12S51 18 60 34C51 24 42 20 32 20S13 24 4 34Z" fill="#7a5a9c" opacity=".35"/><circle cx="32" cy="33" r="13.5" fill="{amethyst*}"/><circle cx="32" cy="33" r="6.5" fill="#1d0f45"/>${glint(27, 27.5, 4, 3, -30, 0.95)}`,
    eyeShut: `<path d="M4 28C13 42 23 47 32 47S51 42 60 28C51 34 42 37 32 37S13 34 4 28Z" fill="{amethyst}"/><path d="M12 41L7 48M23 46.500L20 54.500M41 46.500L44 54.500M52 41L57 48" stroke="{honey}" stroke-width="4" stroke-linecap="round"/><path d="M8 31C16 37 24 39.5 32 39.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>`,
    /** Perfect lessons in a row: a spark struck from gold. */
    spark: `<circle cx="32" cy="32" r="30" fill="{glow*}" opacity=".8"/><path d="M38 3L13 35C12 36.5 12.700 38 14.5 38H27L22 60C21.600 62 23.5 62.700 24.800 61L51 28C52 26.5 51.300 25 49.5 25H37L41 5C41.300 3 39.400 1.5 38 3Z" fill="{gold}"/><path d="M38 3L13 35C12 36.5 12.700 38 14.5 38H20L41 5C41.300 3 39.400 1.5 38 3Z" fill="#fff" opacity=".42"/>`,
    /** The Torn Map and the Pathfinder's map. */
    map: `${shade(32, 58, 24)}<path d="M5 15L22 9L42 15L59 9V49L42 55L22 49L5 55Z" fill="{paper}"/><path d="M22 9L42 15V55L22 49Z" fill="#b88a4a" opacity=".22"/><path d="M12 42C18 32 26 40 32 32S44 24 49 26" fill="none" stroke="#c2553a" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 6"/><path d="M45 18L53 26M53 18L45 26" stroke="{ruby}" stroke-width="4" stroke-linecap="round"/><path d="M12 20C15 17 18 18 20 21" fill="none" stroke="#6fae7c" stroke-width="3" stroke-linecap="round"/>`,
    /** The Round Table: five seats, one table. */
    council: `${shade(32, 58, 24)}${[[32, 10], [54, 25], [46, 50], [18, 50], [10, 25]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="7.5" fill="{${['ruby', 'sapphire', 'emerald', 'amethyst', 'teal'][i]}*}"/>`).join('')}<ellipse cx="32" cy="33" rx="19" ry="17" fill="{wood}"/><ellipse cx="32" cy="31" rx="18" ry="15.5" fill="#d9a066"/>${star(32, 31, 9, '{gold}')}`,
    /** Welcome back: an open door with light behind it. */
    door: `${shade(32, 60, 22)}<path d="M12 58V26C12 13 21 5 32 5S52 13 52 26V58Z" fill="{wood}"/><path d="M17 58V27C17 16 24 10 32 10S47 16 47 27V58Z" fill="{ember*}"/><path d="M17 58V27C17 18 21.5 12.5 27 10.800V58Z" fill="{amethyst}"/><circle cx="24" cy="36" r="1.900" fill="#ffd968"/>${star(37.5, 33, 7, '#fff')}`,
    /** A pennant where the podium starts. */
    pennant: `${shade(24, 60, 13)}<path d="M18 5H23V59H18Z" fill="{wood}"/><circle cx="20.5" cy="5" r="4" fill="{gold*}"/><path d="M23 9L58 21L23 34Z" fill="{ruby}"/><path d="M23 21.500L58 21L23 34Z" fill="#5c0f24" opacity=".28"/><path d="M27 14L45 20" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>`
};

/** The same picture under the name this tab uses for it. */
const FROM = { lock: 'padlock', heroes: 'faces', league: 'flags', classes: 'banner', home: 'cottage', rising: 'skyComet', champion: 'helm', top: 'medal', lit: 'sun', scholar_s_bonus: 'scroll', story_weaver: 'quill', vanishing_hoard: 'jewels', teacher_boon: 'gift' };
const SAME = { torn_map: 'map', pathfinder_map: 'map', round_table: 'council', welcome_back: 'door' };

let sheet = null;
const ready = new Set();

/** The picture's address, or '' when nothing is drawn under that name. */
export function challengeIconSrc(name) {
    const key = SAME[name] || name;
    return Object.hasOwn(OWN, key) ? draw(OWN[key]) : charmSrc(FROM[key] || key);
}

/** Adds a picture's rule to the page once (`.name { background-image }`). Nothing to do outside a browser. */
export function pictureRule(className, src) {
    if (ready.has(className) || !src || typeof CSSStyleSheet === 'undefined' || typeof document === 'undefined') return;
    if (!sheet) { sheet = new CSSStyleSheet(); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]; }
    sheet.insertRule(`.${className}{background-image:url("${src}")}`, sheet.cssRules.length);
    ready.add(className);
}

/** One icon, as tall as its text unless a class sizes it (styles: hero_board.css .hci). */
export function challengeIcon(name, cls = '') {
    const key = String(name || '').replace(/[^\w]/g, '');
    const src = ready.has(`hci--${key}`) ? 'here' : challengeIconSrc(key);
    if (!src) return challengeIcon('star', cls);
    if (src !== 'here') pictureRule(`hci--${key}`, src);
    return `<i class="hci hci--${key}${cls ? ` ${cls}` : ''}" aria-hidden="true"></i>`;
}

export const CHALLENGE_ICON_NAMES = [...Object.keys(OWN), ...Object.keys(FROM), ...Object.keys(SAME)];
