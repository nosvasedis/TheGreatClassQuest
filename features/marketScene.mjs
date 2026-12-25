// features/marketScene.mjs: the inside of the Mystic Market. The lamplit room itself is a painting
// (assets/market/room.avif, laid by styles/mystic_market.css); everything that changes is drawn here
// in the same soft light: the arched window onto the month the Team Quest map is dressed for
// (questWorld/monthLook.mjs), the cat asleep on the counter, the carved board, the quiet pictures.
// Pure markup, no app state. Shapes come from light and shade, never from an outline.
//
//   marketRoomHtml({ date })      the wall behind the counter: painting, window, lamplight, cat
//   marketSceneSvg({ date })      only the month's window, on the painting's own 1920 x 560 grid
//   marketBoardSvg()              the carved board behind the Market's name
//   emptyShelfSvg(), closedStallSvg({ summer })   small pictures for quiet moments

import { lookOf, monthLookFor } from './questWorld/monthLook.mjs';

function skyOf(look) {
    if (look.base === 'winter') return ['#5a78c4', '#c9d8f5'];
    if (look.base === 'autumn') return ['#f2a65a', '#ffe3b0'];
    if (look.base === 'spring') return ['#7cc4ee', '#e2f5ff'];
    return ['#46b2ee', '#d5f3ff'];
}

const mix = (hex, other, t) => {
    const at = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
    return `#${[0, 1, 2].map((i) => Math.round(at(hex, i) * (1 - t) + at(other, i) * t).toString(16).padStart(2, '0')).join('')}`;
};
const lit = (hex, t = 0.35) => mix(hex, '#fff3cf', t);
const shaded = (hex, t = 0.35) => mix(hex, '#2b2358', t);

/** One tree on the hills: a lit side, a shaded side, a soft shadow on the grass. */
function tree(look, x, y, s, i) {
    const p = (dx, dy) => `${(x + dx * s).toFixed(1)} ${(y + dy * s).toFixed(1)}`;
    const shadow = `<ellipse cx="${x + 5 * s}" cy="${y}" rx="${(15 * s).toFixed(1)}" ry="${(3 * s).toFixed(1)}" fill="#1d1a3f" opacity=".2"/>`;
    if (i % 2 || look.base === 'winter') {
        const c = look.fir[i % look.fir.length];
        const tiers = [[-44, -26, 10], [-34, -13, 14], [-23, 0, 18]];
        return shadow + tiers.map(([top, base, w]) => `<path d="M${p(0, top)}L${p(w, base)}Q${p(0, base + 5)} ${p(-w, base)}Z" fill="${c}"/><path d="M${p(0, top)}L${p(-w, base)}Q${p(-w * 0.4, base + 3)} ${p(-2, base + 2)}Z" fill="${lit(c, 0.28)}"/>`).join('')
            + (look.snow > 0.3 ? tiers.map(([top, , w]) => `<path d="M${p(0, top)}L${p(w * 0.5, top + 10)}Q${p(0, top + 7)} ${p(-w * 0.55, top + 11)}Z" fill="#fff"/>`).join('') : '');
    }
    const c = look.leafy[i % look.leafy.length];
    return `${shadow}<path d="M${p(-2.5, 0)}L${p(-1.6, -16)}H${(x + 1.6 * s).toFixed(1)}L${p(2.5, 0)}Z" fill="#6d4630"/>
        <g fill="${shaded(c, 0.22)}"><circle cx="${x + 6 * s}" cy="${y - 21 * s}" r="${10 * s}"/><circle cx="${x - 5 * s}" cy="${y - 20 * s}" r="${10 * s}"/></g>
        <circle cx="${x}" cy="${y - 27 * s}" r="${11 * s}" fill="${c}"/><circle cx="${x - 7 * s}" cy="${y - 22 * s}" r="${7.5 * s}" fill="${c}"/><circle cx="${x - 4 * s}" cy="${y - 31 * s}" r="${6 * s}" fill="${lit(c)}"/>`;
}

/** The month outside, in the room's arched window. */
export function marketSceneSvg({ date = new Date() } = {}) {
    const look = lookOf(monthLookFor(date));
    const [sky, low] = skyOf(look);
    const [near, far] = look.grass;
    const snowy = look.snow > 0.3;
    const pane = 'M1224 362V202A84 84 0 0 1 1392 202V362Z';
    return `<svg class="mm-scene" viewBox="0 0 1920 560" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="mms-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset=".7" stop-color="${low}"/></linearGradient>
            <linearGradient id="mms-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lit(far, 0.42)}"/><stop offset="1" stop-color="${far}"/></linearGradient>
            <linearGradient id="mms-near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lit(near, 0.3)}"/><stop offset="1" stop-color="${shaded(near, 0.3)}"/></linearGradient>
            <linearGradient id="mms-wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b9764a"/><stop offset=".45" stop-color="#8a5238"/><stop offset="1" stop-color="#5b3340"/></linearGradient>
            <linearGradient id="mms-sill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d1905a"/><stop offset=".3" stop-color="#98593a"/><stop offset="1" stop-color="#5b3038"/></linearGradient>
            <radialGradient id="mms-sun"><stop offset="0" stop-color="#fffbe6"/><stop offset=".3" stop-color="#ffeeb0" stop-opacity=".85"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>
            <radialGradient id="mms-day"><stop offset=".35" stop-color="${low}" stop-opacity=".42"/><stop offset="1" stop-color="${low}" stop-opacity="0"/></radialGradient>
            <linearGradient id="mms-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>
            <clipPath id="mms-pane"><path d="${pane}"/></clipPath>
        </defs>
        <ellipse cx="1308" cy="245" rx="215" ry="225" fill="url(#mms-day)"/>
        <path d="M1212 380V202A96 96 0 0 1 1404 202V380Z" fill="#1b1230" opacity=".34" transform="translate(5 7)"/>
        <path d="M1210 374V202A98 98 0 0 1 1406 202V374Z" fill="url(#mms-wood)"/>
        <path d="M1213 372V202A95 95 0 0 1 1330 109.5" fill="none" stroke="#f3bb84" stroke-opacity=".75" stroke-width="2.5"/>
        <g clip-path="url(#mms-pane)">
            <path d="${pane}" fill="url(#mms-sky)"/>
            <circle cx="1352" cy="176" r="62" fill="url(#mms-sun)"/>
            <g fill="#fff" opacity=".8"><ellipse cx="1262" cy="176" rx="24" ry="6"/><ellipse cx="1272" cy="170" rx="13" ry="7"/><ellipse cx="1330" cy="208" rx="20" ry="4.5"/></g>
            <path d="M1215 268Q1262 226 1312 254T1400 236V365H1215Z" fill="url(#mms-far)"/>
            ${tree(look, 1252, 262, 0.75, 0)}${tree(look, 1284, 258, 0.6, 1)}${tree(look, 1366, 256, 0.75, 2)}
            <path d="M1215 306Q1270 276 1322 300T1400 292V365H1215Z" fill="url(#mms-near)"/>
            <path d="M1306 365Q1330 338 1312 322T1330 299Q1322 312 1334 324T1342 365Z" fill="${snowy ? '#eef4ff' : '#ffe9bd'}" opacity=".75"/>
            ${tree(look, 1240, 326, 1.15, 1)}${tree(look, 1376, 330, 1.2, 0)}
            <path d="${pane}" fill="url(#mms-glass)"/>
            <path d="M1224 362V202A84 84 0 0 1 1392 202" fill="none" stroke="#2a1838" stroke-opacity=".38" stroke-width="9"/>
        </g>
        <path d="M1305 120V362H1311.500V120ZM1224 232H1392V238.500H1224Z" fill="#8f573c"/><path d="M1305 120V362M1224 232.500H1392" stroke="#dba172" stroke-width="1.6" fill="none"/>
        <rect x="1196" y="362" width="224" height="17" rx="6" fill="url(#mms-sill)"/><path d="M1202 364.500H1414" stroke="#ffd7a3" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>
        ${snowy ? '<path d="M1224 362Q1240 350 1262 356T1310 352 1356 355 1392 362Z" fill="#fff"/>' : ''}
    </svg>`;
}

const DRIFT = {
    winter: () => '<circle cx="8" cy="8" r="4" fill="#fff"/>',
    autumn: (i, look) => `<path d="M8 1Q16 8 8 15 0 8 8 1Z" fill="${look.accent[i % 2]}"/>`,
    spring: () => '<path d="M8 3Q14 8 8 13 2 8 8 3Z" fill="#ffc4da"/>'
};

const CAT = `<svg class="mms-cat" viewBox="0 0 150 72" aria-hidden="true" focusable="false">
    <defs>
        <radialGradient id="mms-fur" cx=".38" cy=".18" r=".95"><stop offset="0" stop-color="#cdbdf0"/><stop offset=".45" stop-color="#8d79c4"/><stop offset="1" stop-color="#4b3a78"/></radialGradient>
        <radialGradient id="mms-face" cx=".4" cy=".25" r=".9"><stop offset="0" stop-color="#ddd0f7"/><stop offset=".55" stop-color="#9d8ad0"/><stop offset="1" stop-color="#5f4c92"/></radialGradient>
        <radialGradient id="mms-under"><stop offset="0" stop-color="#1a0d1c" stop-opacity=".6"/><stop offset="1" stop-color="#1a0d1c" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="78" cy="66" rx="70" ry="6" fill="url(#mms-under)"/>
    <path class="mms-cat__back" d="M30 66C22 34 52 14 84 17c34 3 54 28 46 49Z" fill="url(#mms-fur)"/>
    <path d="M58 24q5 7 3 14M72 19q6 8 4 17M88 18q6 9 4 18M103 23q5 8 3 16" stroke="#54418a" stroke-opacity=".45" stroke-width="4.5" stroke-linecap="round" fill="none"/>
    <path d="M128 54c12 8 0 14-20 14H62c-8 0-8-9 0-9h42c12 0 16-10 24-5Z" fill="#7a67b4"/><path d="M62 59h42c12 0 16-10 24-5-8-1-12 9-26 9H60c-3 0-2-4 2-4Z" fill="#b9a8e4"/>
    <path d="M14 46 13 24 27 32ZM50 46 54 25 39 32Z" fill="#7a67b4"/><path d="M17 38 16.5 29 24 33.500ZM48 38 51 30 43 33.500Z" fill="#f0b3c8"/>
    <ellipse cx="33" cy="48" rx="22" ry="17.5" fill="url(#mms-face)"/>
    <path d="M20 47q4.5 4.5 9 0M38 47q4.5 4.5 9 0" stroke="#3d2d66" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <path d="M31.5 52.500h5l-2.5 3Z" fill="#f08fb0"/><path d="M34 55.500q-2.5 3.5-5.5 1.500M34 55.500q2.5 3.5 5.5 1.5" stroke="#3d2d66" stroke-width="1.5" stroke-linecap="round" fill="none"/>
    <ellipse cx="44" cy="64" rx="11" ry="4.5" fill="#cdbdf0"/><ellipse cx="22" cy="64" rx="10" ry="4.5" fill="#b9a8e4"/>
</svg>`;

/** Where the painting's four lamps hang, as a share of the picture: left, top, size. */
const LAMPS = [[27.6, 22, 17], [36.3, 12, 11], [63.7, 13, 11], [75.9, 25, 17]];
/** Dust in the lamplight: left, top, delay, seconds. */
const MOTES = [[24, 52, 0, 9], [31, 34, -3, 11], [43, 40, -6, 10], [52, 30, -1.5, 12], [58, 55, -8, 9], [72, 44, -4, 11], [79, 38, -7, 10], [86, 50, -2, 12]];

/**
 * The wall behind the counter. Whatever moves is its own small layer (opacity or transform), so
 * neither the painting nor the window is ever drawn again. The Keeper stands in front of it.
 */
export function marketRoomHtml({ date = new Date() } = {}) {
    const look = lookOf(monthLookFor(date));
    const drift = DRIFT[look.base];
    const bits = drift ? Array.from({ length: 6 }, (_, i) => `<svg class="mms-drift" viewBox="0 0 16 16" style="left:${8 + ((i * 37) % 84)}%;--d:${(i * -1.7).toFixed(1)}s">${drift(i, look)}</svg>`).join('') : '';
    return `<div class="mms-room">
        ${marketSceneSvg({ date })}
        ${bits ? `<div class="mms-pane">${bits}</div>` : ''}
        ${LAMPS.map(([x, y, w], i) => `<i class="mms-lamp" style="left:${x}%;top:${y}%;width:${w}%;--d:${(i * -1.3).toFixed(1)}s"></i>`).join('')}
        ${MOTES.map(([x, y, d, t]) => `<i class="mms-mote" style="left:${x}%;top:${y}%;--d:${d}s;--t:${t}s"></i>`).join('')}
    </div>
    ${CAT}`;
}

// The board shares its outline with the race header (ui/tabs/questHeader.mjs): one family of signs.
const BOARD = 'M16 20H318C344 20 340 3 366 3H634C660 3 656 20 682 20H984Q985 29 997 31V75Q985 77 984 86H682C656 86 660 97 634 97H366C340 97 344 86 318 86H16Q15 77 3 75V31Q15 29 16 20Z';

export function marketBoardSvg() {
    return `<svg class="qh__board mm-board" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="mmb-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5170"/><stop offset=".22" stop-color="#6d3d63"/><stop offset=".72" stop-color="#4b2852"/><stop offset="1" stop-color="#3a1e45"/></linearGradient>
            <linearGradient id="mmb-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0be"/><stop offset=".35" stop-color="#f0c165"/><stop offset=".75" stop-color="#bf7f34"/><stop offset="1" stop-color="#e9b45c"/></linearGradient>
            <radialGradient id="mmb-glow" cx=".5" cy="0" r=".75"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".42"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient>
        </defs>
        <path class="mm-board__under" d="${BOARD}"/><path class="mm-board__face" d="${BOARD}"/>
        <path class="mm-board__grain" d="M22 36Q150 30 330 38T662 30T978 38M24 62Q220 70 380 58T700 66T976 58M364 86Q490 78 640 88M30 75Q170 78 320 74M690 78Q830 72 972 77"/>
        <path class="mm-board__glow" d="${BOARD}"/><path class="mm-board__gold" d="${BOARD}"/><path class="mm-board__shine" d="${BOARD}"/>
    </svg>`;
}

/** Bare shelves with a cobweb and one lonely moth: nothing to sell yet, nothing wrong. */
export function emptyShelfSvg() {
    return `<svg class="mm-quiet__art" viewBox="0 0 240 150" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="mme-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b9764a"/><stop offset=".5" stop-color="#8d5540"/><stop offset="1" stop-color="#5d3444"/></linearGradient>
            <linearGradient id="mme-back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c1c3f"/><stop offset="1" stop-color="#4d3050"/></linearGradient>
            <linearGradient id="mme-board" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2a469"/><stop offset=".25" stop-color="#a8683f"/><stop offset="1" stop-color="#6f3f38"/></linearGradient>
            <linearGradient id="mme-paper" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff5da"/><stop offset="1" stop-color="#d9b983"/></linearGradient>
            <radialGradient id="mme-lamp"><stop offset="0" stop-color="#ffe3a0" stop-opacity=".6"/><stop offset="1" stop-color="#ffc870" stop-opacity="0"/></radialGradient>
            <radialGradient id="mme-floor"><stop offset="0" stop-color="#160a1c" stop-opacity=".5"/><stop offset="1" stop-color="#160a1c" stop-opacity="0"/></radialGradient>
        </defs>
        <ellipse cx="120" cy="142" rx="112" ry="8" fill="url(#mme-floor)"/>
        <rect x="26" y="10" width="188" height="130" rx="8" fill="url(#mme-side)"/><rect x="37" y="21" width="166" height="108" rx="4" fill="url(#mme-back)"/>
        <ellipse cx="128" cy="70" rx="92" ry="56" fill="url(#mme-lamp)"/>
        <path d="M37 80H203V90H37Z" fill="#170c20" opacity=".4"/><rect x="32" y="70" width="176" height="10" rx="3" fill="url(#mme-board)"/><rect x="32" y="127" width="176" height="12" rx="3" fill="url(#mme-board)"/>
        <path d="M37 21L76 28M37 21L68 46M37 21L45 60M60 25Q61 38 41.5 45M70 27Q66 48 43.5 55" fill="none" stroke="#efe2f7" stroke-width="1.2" stroke-opacity=".6"/>
        <ellipse cx="132" cy="126" rx="30" ry="3.5" fill="#120818" opacity=".45"/><rect x="106" y="103" width="50" height="22" rx="11" fill="url(#mme-paper)"/><ellipse cx="150" cy="114" rx="5.5" ry="11" fill="#c39a5f"/><ellipse cx="150" cy="114" rx="2.5" ry="5.5" fill="#7d5636"/><path d="M125 103h7v22h-7Z" fill="#b43a5a"/><path d="M125 103h3v22h-3Z" fill="#e2708b"/>
        <g class="mm-quiet__moth"><path d="M160 50Q148 34 144 46T160 55Z" fill="#ffeab8"/><path d="M160 50Q172 34 176 46T160 55Z" fill="#dcbf86"/><ellipse cx="160" cy="52" rx="2" ry="5.5" fill="#8a6a46"/></g>
    </svg>`;
}

/** The shut stall: its shutter down, under a crescent moon (between lessons) or a summer sun. */
export function closedStallSvg({ summer = false } = {}) {
    const cloth = summer ? ['#ffa368', '#d9603a'] : ['#a27bea', '#5b34a8'];
    return `<svg class="mm-quiet__art" viewBox="0 0 260 170" aria-hidden="true" focusable="false">
        <defs>
            <radialGradient id="mmc-sky" cx=".5" cy=".35" r=".65"><stop offset="0" stop-color="${summer ? '#fffbe2' : '#7463c4'}"/><stop offset=".65" stop-color="${summer ? '#ffe9a8' : '#443a86'}"/><stop offset="1" stop-color="${summer ? '#ffd98a' : '#2f2866'}"/></radialGradient>
            <radialGradient id="mmc-light" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fffbe2"/><stop offset="1" stop-color="${summer ? '#ffb937' : '#ffdf95'}"/></radialGradient>
            <linearGradient id="mmc-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cf8d58"/><stop offset=".5" stop-color="#97593f"/><stop offset="1" stop-color="#5f3546"/></linearGradient>
            <linearGradient id="mmc-slat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0c08a"/><stop offset="1" stop-color="#a06844"/></linearGradient>
            <linearGradient id="mmc-cloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cloth[0]}"/><stop offset="1" stop-color="${cloth[1]}"/></linearGradient>
            <linearGradient id="mmc-cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf4"/><stop offset="1" stop-color="#e3cfb4"/></linearGradient>
            <radialGradient id="mmc-floor"><stop offset="0" stop-color="#120a26" stop-opacity=".5"/><stop offset="1" stop-color="#120a26" stop-opacity="0"/></radialGradient>
        </defs>
        <circle cx="130" cy="84" r="80" fill="url(#mmc-sky)"/>
        ${summer
        ? '<circle cx="184" cy="42" r="17" fill="url(#mmc-light)"/><path d="M53 126Q92 114 130 126T207 126Q194 164 130 164T53 126Z" fill="#6fcbe4"/><path d="M58 135Q92 126 130 135T202 135" fill="none" stroke="#d6f5fb" stroke-width="2.5" stroke-linecap="round"/>'
        : '<path d="M184 24A24 24 0 1 0 206 56 20 20 0 0 1 184 24Z" fill="url(#mmc-light)"/><g fill="#fff6d8"><circle cx="76" cy="50" r="2.2"/><circle cx="100" cy="26" r="1.7"/><circle cx="146" cy="19" r="2.2"/><circle cx="60" cy="84" r="1.7"/></g>'}
        <ellipse cx="130" cy="150" rx="80" ry="8" fill="url(#mmc-floor)"/>
        <rect x="72" y="66" width="116" height="84" rx="4" fill="url(#mmc-wood)"/>
        <g fill="url(#mmc-slat)"><rect x="84" y="82" width="92" height="9" rx="2"/><rect x="84" y="92.5" width="92" height="9" rx="2"/><rect x="84" y="103" width="92" height="9" rx="2"/><rect x="84" y="113.5" width="92" height="9" rx="2"/></g>
        <path d="M84 76H176V92H84Z" fill="#1b0f2c" opacity=".3"/>
        <rect x="63" y="124" width="134" height="13" rx="5" fill="url(#mmc-slat)"/><path d="M67 126.500H193" stroke="#ffe9c4" stroke-opacity=".8" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M76 40H184L200 70H60Z" fill="url(#mmc-cream)"/><path d="M76 40H94L82 70H60ZM112 40H130V70H105ZM148 40H166L178 70H153Z" fill="url(#mmc-cloth)"/>
        <g fill="url(#mmc-cream)"><path d="M82 69.500H105A11.5 10 0 0 1 82 69.500ZM130 69.500H153A11.5 10 0 0 1 130 69.500ZM178 69.500H200A11 10 0 0 1 178 69.500Z"/></g><g fill="${cloth[1]}"><path d="M60 69.500H82A11 10 0 0 1 60 69.500ZM105 69.500H130A12.5 10 0 0 1 105 69.500ZM153 69.500H178A12.5 10 0 0 1 153 69.500Z"/></g>
        <path d="M77 41.500H183" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>
        <g transform="rotate(-5 130 106)"><path d="M130 84L108 97M130 84L152 97" stroke="#7b5236" stroke-width="1.5"/><rect x="101" y="99" width="60" height="21" rx="5" fill="#1b0f2c" opacity=".28"/><rect x="100" y="96" width="60" height="21" rx="5" fill="url(#mmc-cream)"/><path d="${summer ? 'M110 107Q115 101 120 107T130 107 140 107 150 107' : 'M112 102H124L112 111H124M132 103H141L132 110H141'}" fill="none" stroke="#a8486a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>
    </svg>`;
}
