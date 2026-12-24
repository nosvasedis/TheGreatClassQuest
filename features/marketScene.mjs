// features/marketScene.mjs — the inside of the Mystic Market, drawn in code: the plank wall,
// two crowded shelves, hanging herbs, the cat on the counter and a window onto the same month
// the Team Quest map is dressed for (questWorld/monthLook.mjs). Pure markup, no app state.
//
//   marketSceneSvg({ date })      the wall behind the counter
//   marketBoardSvg()              the carved board behind the Market's name
//   emptyShelfSvg(), closedStallSvg({ summer })   small pictures for quiet moments

import { lookOf, monthLookFor } from './questWorld/monthLook.mjs';

const INK = '#2a160b';

/** A small steady random row: the shelves look hand-filled, and the same on every computer. */
function row(seed) {
    let s = seed;
    return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

const POTIONS = ['#8b5cf6', '#14b8a6', '#f472b6', '#38bdf8', '#f59e0b', '#84cc16', '#ef4444'];
const SPINES = ['#7c2d4a', '#1f5f6b', '#8a5a1c', '#3f3a78', '#4d6b35', '#a4483a'];

// Every thing stands on y = 0 and grows upwards; `w` is the room it takes on the shelf.
const THINGS = {
    flask(r) {
        const c = POTIONS[Math.floor(r() * POTIONS.length)];
        return { w: 34, art: `<path d="M12 0Q2-2 4-14 6-22 13-27V-38H21V-27Q28-22 30-14 32-2 22 0Z" fill="#efe6d8" fill-opacity=".5"/><path d="M12 0Q2-2 4-13 11-17 17-13T30-14Q32-2 22 0Z" fill="${c}"/><path d="M9-10Q9-18 14-22" stroke="#fff" stroke-opacity=".75" stroke-width="2.4" fill="none"/><path d="M12 0Q2-2 4-14 6-22 13-27V-38H21V-27Q28-22 30-14 32-2 22 0Z" fill="none"/><rect x="11" y="-44" width="12" height="7" rx="2" fill="#b98148"/>` };
    },
    bottle(r) {
        const c = POTIONS[Math.floor(r() * POTIONS.length)];
        return { w: 22, art: `<path d="M3 0V-26Q3-33 8-36V-46H14V-36Q19-33 19-26V0Z" fill="${c}"/><path d="M6-4V-25" stroke="#fff" stroke-opacity=".6" stroke-width="2.4"/><rect x="4" y="-20" width="14" height="11" fill="#f8ecd0" stroke-width="1.2"/><rect x="7" y="-51" width="8" height="6" rx="1.5" fill="#b98148"/>` };
    },
    books(r) {
        let x = 0; let art = '';
        const n = 3 + Math.floor(r() * 3);
        for (let i = 0; i < n; i += 1) {
            const w = 9 + Math.floor(r() * 6); const h = 34 + Math.floor(r() * 15); const c = SPINES[Math.floor(r() * SPINES.length)];
            art += `<g><rect x="${x}" y="${-h}" width="${w}" height="${h}" rx="1.5" fill="${c}"/><path d="M${x + 1.5} ${-h + 8}H${x + w - 1.5}M${x + 1.5}-8H${x + w - 1.5}" stroke="#f2c55c" stroke-width="2"/></g>`;
            x += w;
        }
        return { w: x + 3, art };
    },
    jar(r) {
        const c = ['#d9a84e', '#a7c957', '#e07a5f', '#c8b6ff'][Math.floor(r() * 4)];
        return { w: 34, art: `<rect x="3" y="-34" width="27" height="34" rx="5" fill="#f3ead9" fill-opacity=".45"/><path d="M4-20Q16-25 29-20V-4Q29-1 26-1H7Q4-1 4-4Z" fill="${c}"/><rect x="3" y="-34" width="27" height="34" rx="5" fill="none"/><rect x="1" y="-41" width="31" height="8" rx="3" fill="#c79a5b"/>` };
    },
    orb() {
        return { w: 38, art: '<path d="M8 0Q10-8 18-8T29 0Z" fill="#d9a84e"/><circle cx="18.500" cy="-22" r="16" fill="#8f7bea"/><circle cx="18.500" cy="-22" r="16" fill="url(#mms-orb)" stroke="none"/><path d="M9-28Q12-35 19-35" stroke="#fff" stroke-width="2.600" fill="none"/>' };
    },
    scrolls() {
        return { w: 44, art: '<g fill="#f3dfb4"><rect x="1" y="-11" width="40" height="11" rx="5.500"/><rect x="5" y="-21" width="34" height="11" rx="5.500"/><path d="M17-11V0M23-11V0M20-21V-11" stroke="#b3263f" stroke-width="3.200"/></g>' };
    },
    plant() {
        return { w: 36, art: '<path d="M17-18Q2-22 3-40 15-38 18-24 17-42 27-48 33-36 21-22 32-32 37-22 28-15 18-17Z" fill="#5f9e52"/><path d="M8-17H28L25 0H11Z" fill="#c8703f"/><path d="M6-20H30V-14H6Z" fill="#dc8651"/>' };
    },
    candle() {
        return { w: 26, art: '<path d="M3-4H23V0H3Z" fill="#d9a84e"/><path d="M7-4V-24Q9-27 13-25T19-22V-4Z" fill="#fff3d6"/><g class="mms-flame"><circle cx="13" cy="-34" r="19" fill="url(#mms-glow)" stroke="none"/><path d="M13-27Q7-31 13-42 19-31 13-27Z" fill="#ffc94a" stroke="#c96a12" stroke-width="1.400"/></g>' };
    },
    hourglass() {
        return { w: 28, art: '<path d="M4-40H22M4-1H22" stroke="#c99343" stroke-width="5"/><path d="M6-38Q6-26 12-20 6-14 6-3H20Q20-14 14-20 20-26 20-38Z" fill="#fbf3e2" fill-opacity=".8"/><path d="M8-3Q8-9 13-12 18-9 18-3ZM8.500-30H17.500L13-22Z" fill="#f0b63e" stroke="none"/>' };
    },
    box() {
        return { w: 42, art: '<rect x="2" y="-24" width="36" height="24" rx="3" fill="#a5562f"/><path d="M2-18Q2-32 20-32T38-18Z" fill="#c0693a"/><path d="M2-17H38M20-32V0" stroke="#f2c55c" stroke-width="3"/><rect x="15" y="-20" width="10" height="9" rx="2" fill="#f2c55c"/>' };
    }
};

function shelf(x0, x1, y, seed) {
    const r = row(seed);
    const kinds = Object.keys(THINGS);
    let x = x0 + 14; let art = ''; const recent = [];
    while (x < x1 - 30) {
        let kind = kinds[Math.floor(r() * kinds.length)];
        while (recent.includes(kind)) kind = kinds[(kinds.indexOf(kind) + 3) % kinds.length];
        recent.push(kind);
        if (recent.length > 4) recent.shift();
        const thing = THINGS[kind](r);
        if (x + thing.w > x1 - 8) break;
        art += `<g transform="translate(${x.toFixed(1)} ${y})">${thing.art}</g>`;
        x += thing.w + 6 + r() * 12;
    }
    const w = x1 - x0;
    return `<path d="M${x0 + 22} ${y + 10}L${x0 + 22} ${y + 27} ${x0 + 40} ${y + 10}ZM${x1 - 22} ${y + 10}L${x1 - 22} ${y + 27} ${x1 - 40} ${y + 10}Z" fill="#7a3d16"/>
        <rect x="${x0}" y="${y + 10}" width="${w}" height="16" fill="url(#mms-shade)" stroke="none"/>
        <g stroke="${INK}" stroke-width="1.8">${art}</g>
        <rect x="${x0}" y="${y}" width="${w}" height="11" rx="3" fill="#a5663a"/><path d="M${x0 + 3} ${y + 3}H${x1 - 3}" stroke="#d99a5e" stroke-width="2.4"/>`;
}

function skyOf(look) {
    if (look.base === 'winter') return ['#5a78c4', '#c9d8f5'];
    if (look.base === 'autumn') return ['#f2a65a', '#ffe3b0'];
    if (look.base === 'spring') return ['#7cc4ee', '#e2f5ff'];
    return ['#46b2ee', '#d5f3ff'];
}

const DRIFT = {
    winter: (i) => `<circle r="${2 + (i % 3)}" fill="#fff"/>`,
    autumn: (i, look) => `<path d="M0-6Q7 0 0 7-7 0 0-6Z" fill="${look.accent[i % 2]}"/>`,
    spring: () => '<path d="M0-4Q5 0 0 5-5 0 0-4Z" fill="#ffc4da"/>'
};

/** The round-topped window: hills and trees in the month's own colours. */
function windowView(look) {
    const [sky, low] = skyOf(look);
    const white = look.snow > 0.3;
    const tree = (x, y, s, i) => (i % 2 || look.base === 'winter'
        ? `<path d="M${x} ${y - 34 * s}L${x + 13 * s} ${y - 9 * s}H${x - 13 * s}Z M${x} ${y - 22 * s}L${x + 16 * s} ${y}H${x - 16 * s}Z" fill="${look.fir[i % look.fir.length]}"/>${white ? `<path d="M${x} ${y - 34 * s}L${x + 6 * s} ${y - 23 * s}Q${x} ${y - 19 * s} ${x - 6 * s} ${y - 23 * s}Z" fill="#fff"/>` : ''}`
        : `<path d="M${x - 2 * s} ${y}V${y - 14 * s}H${x + 2 * s}V${y}Z" fill="#7a4a28"/><circle cx="${x}" cy="${y - 21 * s}" r="${12 * s}" fill="${look.leafy[i % look.leafy.length]}"/>`);
    const drift = DRIFT[look.base];
    const bits = drift ? Array.from({ length: 9 }, (_, i) => `<g transform="translate(${1006 + ((i * 53) % 140)} ${16 + ((i * 29) % 64)})"><g class="mms-drift" style="--d:${(i * -1.3).toFixed(1)}s">${drift(i, look)}</g></g>`).join('') : '';
    return `<g clip-path="url(#mms-pane)">
            <rect x="990" y="10" width="172" height="160" fill="${sky}"/><rect x="990" y="60" width="172" height="110" fill="url(#mms-low)"/>
            <circle cx="1122" cy="52" r="15" fill="${look.base === 'winter' ? '#fffbe8' : '#ffe27a'}"/><circle cx="1122" cy="52" r="24" fill="#fff" fill-opacity=".22"/>
            <path d="M980 118Q1030 78 1078 108T1180 92V180H980Z" fill="${look.grass[1]}"/>
            ${tree(1018, 112, 1, 0)}${tree(1044, 112, 0.8, 1)}${tree(1136, 116, 1.05, 2)}
            <path d="M980 134Q1050 106 1096 130T1180 124V180H980Z" fill="${look.grass[0]}"/>
            ${tree(1004, 146, 1.1, 1)}${tree(1108, 148, 1.15, 0)}
            ${bits}
        </g>
        <path d="M996 164V74Q996 18 1076 18T1156 74V164Z" fill="none" stroke="${INK}" stroke-width="15"/>
        <path d="M996 164V74Q996 18 1076 18T1156 74V164Z" fill="none" stroke="#9a5a2c" stroke-width="10"/>
        <path d="M1076 20V162M996 92H1156" stroke="${INK}" stroke-width="8"/><path d="M1076 20V162M996 92H1156" stroke="#9a5a2c" stroke-width="4.500"/>
        <rect x="978" y="160" width="196" height="13" rx="4" fill="#a5663a" stroke="${INK}" stroke-width="2"/>
        ${white ? '<path d="M986 161Q1000 150 1024 156T1070 158 1120 154T1168 161Z" fill="#fff"/>' : ''}`;
}

const CAT = `<g class="mms-cat" transform="translate(862 230)" stroke="${INK}" stroke-width="2">
    <path class="mms-cat__tail" d="M66-5Q92-3 92-20 91-31 82-29" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path class="mms-cat__tail" d="M66-5Q92-3 92-20 91-31 82-29" fill="none" stroke="#5b4a86" stroke-width="8" stroke-linecap="round"/>
    <path class="mms-cat__back" d="M2 0Q-4-30 24-36 58-42 72-16 77-5 70 0Z" fill="#5b4a86"/>
    <path d="M-10-3Q-20-10-16-24L-15-37-5-29Q1-31 7-29L17-37 18-24Q22-10 12-3 1 2-10-3Z" fill="#6a589a"/>
    <path d="M-11-17Q-8-14-5-17M7-17Q10-14 13-17" fill="none" stroke-linecap="round"/><path d="M-1-13H3L1-10.500Z" fill="#f7a8b8" stroke-width="1"/>
</g>`;

const herbs = (x, len, colour) => `<g class="mms-herb" style="transform-origin:${x}px 14px"><path d="M${x} 14V${14 + len}" stroke="#c9a86a" stroke-width="2"/><path d="M${x} ${14 + len}Q${x - 18} ${30 + len} ${x - 12} ${52 + len} ${x} ${44 + len} ${x + 12} ${52 + len} ${x + 18} ${30 + len} ${x} ${14 + len}Z" fill="${colour}" stroke="${INK}" stroke-width="1.8"/><path d="M${x - 6} ${17 + len}H${x + 6}" stroke="#b3263f" stroke-width="4"/></g>`;

/** The wall behind the counter. The Keeper stands in front of its left end, the cat sleeps on the counter. */
export function marketSceneSvg({ date = new Date() } = {}) {
    const look = lookOf(monthLookFor(date));
    const planks = Array.from({ length: 21 }, (_, i) => `M${i * 60 + 14} 0V230`).join('');
    return `<svg class="mm-scene" viewBox="0 0 1240 230" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="mms-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2712"/><stop offset=".55" stop-color="#7b4825"/><stop offset="1" stop-color="#5d3318"/></linearGradient>
            <linearGradient id="mms-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f0f06" stop-opacity=".5"/><stop offset="1" stop-color="#1f0f06" stop-opacity="0"/></linearGradient>
            <linearGradient id="mms-low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skyOf(look)[1]}" stop-opacity="0"/><stop offset=".6" stop-color="${skyOf(look)[1]}"/></linearGradient>
            <radialGradient id="mms-glow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".85"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>
            <radialGradient id="mms-orb" cx=".35" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>
            <radialGradient id="mms-warm"><stop offset="0" stop-color="#ffd27a" stop-opacity=".5"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>
            <clipPath id="mms-pane"><path d="M996 166V74Q996 18 1076 18T1156 74V166Z"/></clipPath>
        </defs>
        <rect width="1240" height="230" fill="url(#mms-wall)"/>
        <path d="${planks}" stroke="#33190a" stroke-opacity=".5" stroke-width="2.500"/><path d="${planks}" stroke="#a5663a" stroke-opacity=".35" stroke-width="1.500" transform="translate(3 0)"/>
        <ellipse cx="560" cy="60" rx="420" ry="170" fill="url(#mms-warm)"/><ellipse cx="1076" cy="110" rx="190" ry="150" fill="url(#mms-warm)"/>
        ${windowView(look)}
        ${shelf(300, 944, 96, 41)}
        ${shelf(262, 848, 180, 97)}
        <rect width="1240" height="15" fill="#6b3a18" stroke="${INK}" stroke-width="2"/>
        ${herbs(238, 6, '#7f9f45')}${herbs(964, 0, '#a98bd0')}${herbs(1196, 10, '#c98a3a')}
        ${CAT}
    </svg>`;
}

// The board shares its outline with the race header (ui/tabs/questHeader.mjs): one family of signs.
const BOARD = 'M16 20H318C344 20 340 3 366 3H634C660 3 656 20 682 20H984Q985 29 997 31V75Q985 77 984 86H682C656 86 660 97 634 97H366C340 97 344 86 318 86H16Q15 77 3 75V31Q15 29 16 20Z';

export function marketBoardSvg() {
    return `<svg class="qh__board" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs><linearGradient id="qh-face-market" x1="0" y1="0" x2="0" y2="1"><stop class="qh__stop-a" offset="0"/><stop class="qh__stop-b" offset="1"/></linearGradient></defs>
        <path class="qh__edge" d="${BOARD}"/><path class="qh__face" d="${BOARD}" style="fill:url(#qh-face-market)"/><path class="qh__grain" d="M22 36Q150 30 330 38T662 30T978 38M24 62Q220 70 380 58T700 66T976 58M370 14Q500 20 632 12M364 86Q490 78 640 88M30 75Q170 78 320 74M690 78Q830 72 972 77"/><path class="qh__rim" d="${BOARD}"/>
    </svg>`;
}

/** Bare shelves with a cobweb and one lonely moth: nothing to sell yet, nothing wrong. */
export function emptyShelfSvg() {
    return `<svg class="mm-quiet__art" viewBox="0 0 240 150" aria-hidden="true" focusable="false">
        <g stroke="${INK}" stroke-width="3" stroke-linejoin="round">
            <path d="M28 12H212V140H28Z" fill="#7b4825"/><path d="M40 24H200V128H40Z" fill="#56301a"/>
            <path d="M34 70H206V80H34ZM34 126H206V138H34Z" fill="#a5663a"/>
        </g>
        <path d="M40 24L78 30M40 24L70 48M40 24L48 62M62 27.500Q63 40 44 47M72 29Q68 50 46 57" fill="none" stroke="#e8d9bd" stroke-width="1.500" stroke-opacity=".75"/>
        <g stroke="${INK}" stroke-width="2.200"><path d="M112 126V104Q112 98 118 98H142Q148 98 148 104V126Z" fill="#f3dfb4"/><path d="M112 109H148" stroke="#b3263f" stroke-width="4"/><path d="M130 98V126" stroke="#b3263f" stroke-width="4"/></g>
        <g class="mm-quiet__moth"><path d="M160 48Q150 36 146 46T160 54Q174 56 174 46T160 48Z" fill="#fbe7a8" stroke="${INK}" stroke-width="1.800"/></g>
    </svg>`;
}

/** The shut stall: a drawn shutter, a crescent moon (between lessons) or a parasol sun (summer). */
export function closedStallSvg({ summer = false } = {}) {
    return `<svg class="mm-quiet__art" viewBox="0 0 260 170" aria-hidden="true" focusable="false">
        <circle cx="130" cy="86" r="80" fill="${summer ? '#ffe9a8' : '#3d3470'}"/>
        ${summer
        ? '<circle cx="182" cy="46" r="18" fill="#ffc53d"/><g stroke="#ffc53d" stroke-width="5" stroke-linecap="round"><path d="M182 16V21M212 46H207M203 25L199 29M161 25L165 29"/></g><path d="M54 132Q92 116 130 130T206 130Q196 166 130 166T54 132Z" fill="#5cc0dc"/>'
        : '<path d="M184 26A24 24 0 1 0 206 58 20 20 0 0 1 184 26Z" fill="#ffe9a8"/><g fill="#fff6d8"><circle cx="76" cy="52" r="2.500"/><circle cx="100" cy="28" r="2"/><circle cx="146" cy="22" r="2.500"/><circle cx="62" cy="86" r="2"/></g>'}
        <g stroke="${INK}" stroke-width="3" stroke-linejoin="round">
            <path d="M74 72H186V148H74Z" fill="#8b5128"/>
            <path d="M86 84H174V126H86Z" fill="#c08a4e"/><path d="M86 94H174M86 105H174M86 116H174" stroke-width="2.200"/>
            <path d="M64 128H196V140H64Z" fill="#b8743c"/>
            <path d="M62 72L76 44H184L198 72Z" fill="#fbf3e2"/><path d="M84 72L93 44H111L106 72ZM128 72V44H146L150 72ZM172 72L166 44H184L198 72Z" fill="${summer ? '#ef7b45' : '#7c4bd0'}"/>
            <path d="M62 72Q73 86 84 72 95 86 106 72 117 86 128 72 139 86 150 72 161 86 172 72 185 86 198 72Z" fill="#fff8e8"/>
        </g>
        <g transform="rotate(-5 130 106)"><path d="M130 86L108 98M130 86L152 98" stroke="#5a3a1c" stroke-width="2"/><rect x="100" y="97" width="60" height="21" rx="4" fill="#fff4d6" stroke="${INK}" stroke-width="2.200"/><path d="${summer ? 'M110 108Q115 102 120 108T130 108 140 108 150 108' : 'M112 103H124L112 112H124M132 104H141L132 111H141'}" fill="none" stroke="#a8432f" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></g>
    </svg>`;
}
