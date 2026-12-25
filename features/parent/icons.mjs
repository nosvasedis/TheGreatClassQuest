// features/parent/icons.mjs: the Family Portal's own drawings. Charms are small painted things
// (Home's set, features/homeCharms.mjs, plus the family's own); glyphs are plain marks for
// buttons and lines of text, in the colour of the words around them. Pure strings.
import { draw, star, glint, shade, charmSrc } from '../homeCharms.mjs';

const OWN = {
    // A letter with a wax seal.
    envelope: `${shade(32, 56, 24)}<path d="M7 17C7 14 9 12 12 12H52C55 12 57 14 57 17V49C57 52 55 54 52 54H12C9 54 7 52 7 49Z" fill="{paper}"/><path d="M8 51L27 32H37L56 51C55 53 54 54 52 54H12C10 54 9 53 8 51Z" fill="#c99d58" opacity=".35"/><path d="M8 15C9 13 10 12 12 12H52C54 12 55 13 56 15L36 35C34 37 30 37 28 35Z" fill="{paper}"/><path d="M8 15L28 35C30 37 34 37 36 35L56 15L36 38C34 40 30 40 28 38Z" fill="#a8783a" opacity=".35"/><circle cx="32" cy="37" r="8.500" fill="{ruby*}"/>${star(32, 37.3, 4.4, '#ffe2df')}`,
    // A sprout in its pot: progress.
    sprout: `${shade(32, 59, 17)}<path d="M31 40C31 30 31 24 33 17" fill="none" stroke="#3f8f4e" stroke-width="4" stroke-linecap="round"/><path d="M32 27C20 28 11 22 9 10C22 8 31 14 32 27Z" fill="{emerald}"/><path d="M33 21C33 9 42 2 55 4C56 16 47 23 33 21Z" fill="{emerald}"/><path d="M12 12C20 15 27 20 31 27M52 7C45 9 38 14 34 21" fill="none" stroke="#eafff0" stroke-width="1.600" stroke-linecap="round" opacity=".7"/><path d="M16 40H48L44 56C43.500 58 42 59 40 59H24C22 59 20.500 58 20 56Z" fill="{honey}"/><path d="M36 40H48L44 56C43.500 58 42 59 40 59H32C38 54 38 46 36 40Z" fill="#7c3f0c" opacity=".25"/><rect x="13" y="35" width="38" height="8" rx="3.500" fill="{honey}"/>`,
    // Lumi, the guiding star.
    lumi: `<circle cx="32" cy="32" r="31" fill="{glow*}" opacity=".8"/><path d="M29 6.500Q32 1 35 6.500L39.500 15Q41.500 19 46 20L56 21.500Q62 22.500 57.500 27L51 34Q48 37 48.500 41L50 50.500Q51 57 45 54L36 49.500Q32 47.500 28 49.500L19 54Q13 57 14 50.500L15.500 41Q16 37 13 34L6.500 27Q2 22.500 8 21.500L18 20Q22.500 19 24.500 15Z" fill="{gold}"/>${glint(24, 21, 6, 3, -32, 0.75)}<ellipse cx="26.500" cy="33" rx="2.700" ry="3.600" fill="#43265c"/><ellipse cx="37.500" cy="33" rx="2.700" ry="3.600" fill="#43265c"/><circle cx="27.400" cy="31.600" r="1.100" fill="#fff"/><circle cx="38.400" cy="31.600" r="1.100" fill="#fff"/><ellipse cx="21.500" cy="38" rx="3" ry="1.900" fill="#ff8d8d" opacity=".7"/><ellipse cx="42.500" cy="38" rx="3" ry="1.900" fill="#ff8d8d" opacity=".7"/><path d="M28.500 38.500Q32 42 35.500 38.500" fill="none" stroke="#8a3a2a" stroke-width="1.800" stroke-linecap="round"/>`,
    // An open door, light coming out: leaving.
    door: `${shade(32, 60, 20)}<path d="M13 58V22C13 11 21 5 32 5S51 11 51 22V58Z" fill="{stone}"/><path d="M18 58V23C18 14 24 10 32 10S46 14 46 23V58Z" fill="{ember}"/><path d="M18 58V23C18 15 23 10.500 30 10V53Z" fill="{wood}"/><path d="M21.500 25C21.500 20 23.500 17.500 27 16V30L21.500 32ZM21.500 37L27 35V48L21.500 51Z" fill="#fff2d8" opacity=".25"/><circle cx="27" cy="33" r="2" fill="{gold*}"/><path d="M46 58H30V53Z" fill="#a85a12" opacity=".3"/>`,
    globe: `${shade(32, 60, 14, 2.400)}<path d="M50 14C60 27 56 45 41 52" fill="none" stroke="#d99a2e" stroke-width="4" stroke-linecap="round"/><circle cx="29" cy="28" r="21" fill="{sapphire*}"/><path d="M14 20C20 11 28 15 26 21C24 26 17 24 16 30C14 34 9 32 9 28C9 25 11 23 14 20ZM31 27C38 22 47 26 46 33C43 41 35 46 31 40C28 36 26 31 31 27ZM36 10C41 11 45 15 47 19C42 20 36 16 36 10Z" fill="{emerald}"/>${glint(21, 17, 6, 3, -35, 0.6)}<path d="M27 52H36V57H27Z" fill="{gold}"/><rect x="19" y="55" width="25" height="5" rx="2.500" fill="{gold}"/>`,
    // A bed with a patchwork cover: staying home today.
    bed: `${shade(32, 57, 26)}<path d="M6 20C6 16 12 16 12 20V56H6ZM52 32C52 28 58 28 58 32V56H52Z" fill="{wood}"/><rect x="9" y="42" width="46" height="9" rx="2" fill="{wood}"/><path d="M12 32C12 27 24 27 25 32V42H12Z" fill="{paper}"/><path d="M22 36C27 29 50 29 54 35V46H22Z" fill="{sapphire}"/><path d="M22 36C27 29 50 29 54 35V38C49 33 28 33 22 40Z" fill="{paper}"/>${star(33, 41, 3, '#ffe9a3')}${star(44, 40.5, 3, '#ffe9a3')}<path d="M40 6A8 8 0 1 0 51 15A9 9 0 0 1 40 6Z" fill="{gold}"/>`,
    talk: `${shade(30, 59, 18)}<path d="M26 8H52C57 8 60 11 60 16V28C60 33 57 36 52 36V44L43 36H26C21 36 18 33 18 28V16C18 11 21 8 26 8Z" fill="{sapphire}"/><path d="M12 22H38C43 22 46 25 46 30V42C46 47 43 50 38 50H23L13 58V50C7 50 4 47 4 42V30C4 25 7 22 12 22Z" fill="{paper}"/><circle cx="15" cy="36.500" r="3" fill="{ruby*}"/><circle cx="25" cy="36.500" r="3" fill="{gold*}"/><circle cx="35" cy="36.500" r="3" fill="{emerald*}"/>`,
    horn: `${shade(32, 58, 18)}<path d="M52 8C57 8 60 17 60 27S57 46 52 46Z" fill="{honey}"/><path d="M10 20H26C38 20 46 15 52 8V46C46 39 38 34 26 34H10C6 34 4 31 4 27S6 20 10 20Z" fill="{gold}"/><path d="M4 27H52V46C46 39 38 34 26 34H10C6 34 4 31 4 27Z" fill="#a85f0a" opacity=".22"/><path d="M14 34H25L29 53C29.500 56 28 57 26 57H21C19 57 18 56 17.500 54Z" fill="{ruby}"/><ellipse cx="53" cy="27" rx="3.500" ry="12" fill="#8a4a08" opacity=".45"/>`,
    pencil: `${shade(32, 59, 17)}<g transform="rotate(40 32 32)"><path d="M25 14H39V46L32 60L25 46Z" fill="{paper}"/><path d="M25 12H39V46C36.500 44 34.500 44 32 46C29.500 44 27.500 44 25 46Z" fill="{gold}"/><path d="M34.500 12H39V46C37.500 45 36 44.500 34.500 45Z" fill="#9a5208" opacity=".35"/><path d="M29.500 55H34.500L32 60Z" fill="#54408f"/><rect x="24" y="9" width="16" height="6" fill="{silver}"/><path d="M25 9C25 1 39 1 39 9Z" fill="{rose}"/></g>`,
    clock: `${shade(32, 60, 15, 2.400)}<circle cx="32" cy="32" r="26" fill="{gold*}"/><circle cx="32" cy="32" r="20.500" fill="{paper*}"/><path d="M32 19V33L41 38" fill="none" stroke="#54408f" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="33" r="2.600" fill="{ruby*}"/>${glint(21, 20, 5, 2.4, -42)}`,
    bell: `${shade(32, 60, 14, 2.400)}<path d="M32 5C35 5 37 7 37 10C46 12 49 20 49 30C49 41 52 44 55 48C56 50 55 51.500 53 51.500H11C9 51.500 8 50 9 48C12 44 15 41 15 30C15 20 18 12 27 10C27 7 29 5 32 5Z" fill="{gold}"/><path d="M37 10C46 12 49 20 49 30C49 41 52 44 55 48C56 50 55 51.500 53 51.500H36C44 42 45 22 37 10Z" fill="#a85f0a" opacity=".25"/><circle cx="32" cy="54.500" r="4.600" fill="{honey*}"/>${glint(24, 22, 3, 7, 16, 0.6)}`,
    note: `${shade(32, 59, 16)}<path d="M25 13L52 7V42" fill="none" stroke="#7a57cc" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M25 13V49" stroke="#7a57cc" stroke-width="5" stroke-linecap="round"/><path d="M25 13L52 7V16L25 22Z" fill="{amethyst}"/><ellipse cx="18" cy="50" rx="9" ry="7" fill="{rose*}"/><ellipse cx="45" cy="44" rx="9" ry="7" fill="{sapphire*}"/>`,
    letters: `${shade(32, 58, 22)}<rect x="6" y="26" width="28" height="29" rx="5" fill="{ruby}"/><rect x="32" y="26" width="26" height="29" rx="5" fill="{sapphire}"/><rect x="18" y="6" width="27" height="25" rx="5" fill="{gold}"/><g fill="#fffbe9"><path d="M29.300 12H33.700L39 26H34.800L33.900 23.200H29L28.200 26H24ZM30 20H33L31.500 15.300Z"/><path d="M14 32H22C26 32 26.500 38 23.500 39.500C27.500 41 27 49 22 49H14ZM18 35.500V38.500H21C22.500 38.500 22.500 35.500 21 35.500ZM18 42V45.500H21.500C23.500 45.500 23.500 42 21.500 42Z"/><path d="M52 44.500C49 51 39 50 39 40.500S49 30 52 36.500L48.300 38C46.500 34.500 43 35.500 43 40.500S46.500 46.500 48.300 43Z"/></g>`,
    screen: `${shade(32, 60, 16, 2.400)}<rect x="14" y="4" width="36" height="55" rx="7" fill="{ink}"/><rect x="18" y="10" width="28" height="40" rx="3" fill="{sapphire}"/><path d="M18 40C25 32 34 36 46 30V47C46 49 45 50 43 50H21C19 50 18 49 18 47Z" fill="{emerald}"/><circle cx="37" cy="19" r="4.500" fill="{gold*}"/><circle cx="32" cy="54.500" r="2" fill="#d9ccff"/><path d="M21 11H29L21 27Z" fill="#fff" opacity=".35"/>`,
    satchel: `${shade(32, 59, 23)}<path d="M22 14C22 3 42 3 42 14" fill="none" stroke="#7a4a24" stroke-width="4.500" stroke-linecap="round"/><rect x="9" y="14" width="46" height="44" rx="11" fill="{wood}"/><path d="M38 14H44C50 14 55 19 55 25V47C55 53 50 58 44 58H34C44 48 46 28 38 14Z" fill="#4d2a10" opacity=".25"/><path d="M9 25C9 18 14 14 20 14H44C50 14 55 18 55 25V34C48 40 16 40 9 34Z" fill="{honey}"/><rect x="26.500" y="32" width="11" height="13" rx="3" fill="{gold}"/><circle cx="32" cy="38" r="2" fill="#6b3f1f"/>`,
    cloud: `<path d="M17 50C8 50 4 44 5 38C6 32 11 30 15 30C15 20 23 14 31 15C38 15 43 20 45 26C54 25 60 31 60 38C60 45 55 50 48 50Z" fill="{paper}"/><path d="M17 50C8 50 4 44 5 38C12 45 44 46 60 38C60 45 55 50 48 50Z" fill="#8fb4e6" opacity=".4"/>`,
    cake: `${shade(32, 59, 21)}<path d="M10 38C10 33 14 30 20 30H44C50 30 54 33 54 38V54C54 56 52 58 50 58H14C12 58 10 56 10 54Z" fill="{rose}"/><path d="M10 38C10 33 14 30 20 30H44C50 30 54 33 54 38C54 43 48 44 46 40C43 46 36 45 34 40C31 46 24 45 22 40C19 45 10 44 10 38Z" fill="{paper}"/><rect x="30" y="17" width="4.500" height="14" rx="2" fill="{sapphire}"/><path d="M32 4C37 10 36 15 32 16C28 15 27 10 32 4Z" fill="{ember}"/>`,
    phone: `${shade(32, 61, 13, 2.200)}<rect x="17" y="3" width="30" height="57" rx="7" fill="{ink}"/><rect x="20.500" y="9" width="23" height="42" rx="2.500" fill="{paper}"/><path d="M32 17L41.500 26H38.500V37H25.500V26H22.500Z" fill="{rose}"/><rect x="29.500" y="29" width="5" height="8" rx="1" fill="#8e2f56"/><circle cx="32" cy="55.500" r="2" fill="#d9ccff"/>`
};

const drawn = new Map();
export function parentCharmSrc(name) {
    if (!OWN[name]) return charmSrc(name);
    if (!drawn.has(name)) drawn.set(name, draw(OWN[name]));
    return drawn.get(name);
}

/** A painted thing as a picture. Its size comes from the sheet (--ico). */
export function charm(name, cls = '') {
    const src = parentCharmSrc(name);
    return src ? `<img class="fp-ico${cls ? ` ${cls}` : ''}" src="${src}" alt="" draggable="false">` : '';
}

const GLYPHS = {
    next: 'M9 5l7 7-7 7',
    back: 'M19 12H5M11 5l-7 7 7 7',
    down: 'M5 9l7 7 7-7',
    up: 'M5 15l7-7 7 7',
    check: 'M4.500 12.500l5 5L19.500 7',
    close: 'M6 6l12 12M18 6L6 18',
    plus: 'M12 5v14M5 12h14',
    minus: 'M5 12h14',
    again: 'M20 11.500A8 8 0 1 0 18 17.500M20.500 5v6.500H14',
    reply: 'M9.500 5L4 10.500l5.500 5.500M4.500 10.500H14a6 6 0 0 1 6 6V19',
    send: 'M20.500 3.500L10 14M20.500 3.500L14 20.500l-4-6.500-6.500-4Z',
    save: 'M12 4v11M7 10.500l5 5 5-5M4.500 19.500h15',
    print: 'M7 9V4h10v5M7 17H4.500V10a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1v7H17M7 14h10v6H7Z',
    file: 'M6 3.500h8l4.500 4.500v12.500H6ZM14 3.500V8h4.500M9 13h6M9 16.500h6',
    share: 'M12 15V4M8 7.500L12 3.500l4 4M7 10.500H5.500v10h13v-10H17',
    lock: 'M7 11V8a5 5 0 0 1 10 0v3M5.500 11h13v9h-13Z',
    crown: 'M4 8l4 4 4-7 4 7 4-4-2 10H6Z',
    grid: 'M4.500 4.500h6v6h-6ZM13.500 4.500h6v6h-6ZM4.500 13.500h6v6h-6ZM13.500 13.500h6v6h-6Z',
    copy: 'M8.500 8.500h11v11h-11ZM15.500 8.500v-4h-11v11h4',
    menu: 'M12 5.500v.01M12 12v.01M12 18.500v.01'
};

/** A plain mark in the words' own colour. */
export function glyph(name, cls = '') {
    return `<svg class="fp-gl${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${GLYPHS[name] || GLYPHS.next}" fill="none" stroke="currentColor" stroke-width="${name === 'menu' ? 4 : 2.6}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
