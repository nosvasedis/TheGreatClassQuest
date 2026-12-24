/**
 * Projector Mode's place, drawn in code: the realm on the horizon and the clock tower that
 * looks out over it. Pure strings: no state, no DOM, no picture files.
 *
 *   realmHorizonHtml()              far hills, village + castle, near hill
 *   TOWER_TOP, TOWER_SHAFT, gearSvg  the roof with its sky window, the wall, the clockwork
 *   HOURGLASS                       the class hourglass (its sand follows --left, 1 to 0)
 *
 * Colours that follow the hour, the month or the weather are classes and custom properties
 * in styles/wallpaper_tower.css; the rest is paint. The cards' art is ui/wallpaperArt.mjs.
 */

export const WALL_INK = '#23123f';
const S = `stroke="${WALL_INK}" stroke-linejoin="round" stroke-linecap="round"`;
const GOLD = '#ffcf4d';
const GOLD_LOW = '#e39a1c';

const n = (v) => Math.round(v * 10) / 10;

// ─── The realm ──────────────────────────────────────────────────────────────

const cypress = (x, y, s) => `<path class="wh-leaf-deep" d="M${x} ${y}c${n(-6 * s)} ${n(-9 * s)} ${n(-6 * s)} ${n(-30 * s)} 0 ${n(-46 * s)}c${n(6 * s)} ${n(16 * s)} ${n(6 * s)} ${n(37 * s)} 0 ${n(46 * s)}z"/>`;
const roundTree = (x, y, s, tone = 'a') => `<path class="wh-trunk" d="M${n(x - 2 * s)} ${y}v${n(-14 * s)}h${n(4 * s)}v${n(14 * s)}z"/><path class="wh-leaf-${tone}" d="M${n(x - 15 * s)} ${n(y - 12 * s)}c${n(-9 * s)} ${n(-9 * s)} ${n(-1 * s)} ${n(-20 * s)} ${n(6 * s)} ${n(-18 * s)}c${n(3 * s)} ${n(-12 * s)} ${n(17 * s)} ${n(-12 * s)} ${n(20 * s)} ${n(-1 * s)}c${n(11 * s)} ${n(0)} ${n(12 * s)} ${n(16 * s)} ${n(3 * s)} ${n(19 * s)}z"/><path class="wh-shine" d="M${n(x - 9 * s)} ${n(y - 25 * s)}c${n(3 * s)} ${n(-7 * s)} ${n(9 * s)} ${n(-8 * s)} ${n(13 * s)} ${n(-5 * s)}"/>`;
const cottage = (x, y, s, roof = 'a') => `<g transform="translate(${x} ${y}) scale(${s})"><path class="wh-stone" d="M13-31v-13h7v18z"/><path class="wh-wall" d="M-21 2v-21H21V2z"/><path class="wh-roof-${roof}" d="M-27-17-13-38h26l14 21z"/><path class="wh-snow" d="M-21-26-13-38h26l8 12-8 3-6-4-7 5-7-4-7 4z"/><path class="wh-door" d="M-5 2v-12c0-6 10-6 10 0V2z"/><path class="wh-window" d="M-16-13h7v7h-7zM10-13h7v7h-7z"/></g>`;

/** A round tower with a cone roof; `f` puts a flag on it. */
function turret(x, y, w, h, roofH, f = '') {
    const half = w / 2;
    return `<path class="wh-stone" d="M${x - half} ${y}v${-h}h${w}v${h}z"/><path class="wh-stone-lit" d="M${x - half} ${y}v${-h}h${n(w * 0.34)}v${h}z"/>`
        + `<path class="wh-stone" d="M${x - half - 3} ${y - h + 5}v-9h${w + 6}v9z"/>`
        + (f ? `<path class="wh-pole" d="M${x} ${y - h - roofH - 2}v-20"/><path class="wall-horizon__flag" style="transform-origin:${x}px ${y - h - roofH - 16}px" d="M${x} ${y - h - roofH - 22}l22 6-22 7z"/>` : '')
        + `<path class="wh-roof-castle" d="M${x - half - 6} ${y - h - 4}Q${n(x - half * 0.5)} ${n(y - h - roofH * 0.55)} ${x} ${y - h - roofH}Q${n(x + half * 0.5)} ${n(y - h - roofH * 0.55)} ${x + half + 6} ${y - h - 4}z"/>`
        + `<path class="wh-snow" d="M${n(x - half * 0.62)} ${n(y - h - roofH * 0.46)}Q${x - 1} ${n(y - h - roofH * 0.8)} ${x} ${y - h - roofH}Q${x + 1} ${n(y - h - roofH * 0.8)} ${n(x + half * 0.62)} ${n(y - h - roofH * 0.46)}l${n(-half * 0.4)} 4-${n(half * 0.3)}-3-${n(half * 0.3)} 4z"/>`
        + `<path class="wh-window" d="M${x - 3.5} ${y - h + 22}v-8c0-5 7-5 7 0v8z"/>`;
}
const battlement = (x, y, w, h) => {
    const teeth = Math.max(2, Math.round(w / 14));
    const step = w / (teeth * 2 - 1);
    let d = `M${x} ${y}v${-h}`;
    for (let i = 0; i < teeth * 2 - 1; i++) d += i % 2 === 0 ? `v-7h${n(step)}v7` : `h${n(step)}`;
    return `<path class="wh-stone" d="${d}v${h}z"/>`;
};

const CASTLE = `<g class="wh-castle" transform="translate(1160 178)">
    ${turret(118, -26, 40, 78, 46, 'f')}
    ${battlement(24, 0, 190, 54)}
    ${turret(66, -20, 28, 58, 34)}${turret(172, -20, 28, 54, 32)}
    ${turret(24, 4, 34, 72, 40, 'f')}${turret(214, 4, 34, 66, 38, 'f')}
    <path class="wh-gate-ring" d="M98 4v-22c0-27 42-27 42 0V4z"/><path class="wh-door" d="M104 4v-21c0-19 30-19 30 0V4z"/>
    <path class="wh-line" d="M112 4v-32M119 4v-34M126 4v-32M104-12h30"/>
    <path class="wh-window" d="M52-24v-8c0-5 8-5 8 0v8zM178-24v-8c0-5 8-5 8 0v8z"/>
    <path class="wh-line" d="M44-12h14M150-14h12M80-40h12M188-38h14M160-34h9M46-40h10"/>
</g>`;

const VILLAGE = `<g class="wh-village">
    ${cottage(352, 170, 0.92, 'b')}${cottage(414, 172, 1.05, 'a')}${cottage(472, 168, 0.86, 'c')}
    <g transform="translate(262 168)"><path class="wh-wall" d="M-17 4-10-46h20L17 4z"/><path class="wh-roof-b" d="M-14-44Q0-68 14-44z"/><path class="wh-door" d="M-5 4v-12c0-6 10-6 10 0V4z"/><path class="wh-window" d="M-3.500-24h7v7h-7z"/><g transform="translate(0 -44)"><g class="wh-sails"><path class="wh-sail" d="M-3-4h-9v-38h9zM4-3v-9h38v9zM3 4h9v38H3zM-4 3v9h-38V3z"/><path class="wh-line" d="M0-44V44M-44 0H44"/></g><circle class="wh-gold" r="4.500"/></g></g>
</g>`;

/**
 * The land behind the tower. Every layer shares one frame (1600 x 260, kept to the bottom), so
 * what stands on a hill stays on it on every screen. `.wall-horizon__ridge` is the outline the
 * opening journey carries on to the left (ui/wallpaperPortal.js).
 */
export function realmHorizonHtml() {
    const svg = (layer, body) => `<svg viewBox="0 0 1600 260" preserveAspectRatio="xMidYMax slice" class="wall-horizon__${layer}" focusable="false">${body}</svg>`;
    return svg('far', `
            <path class="wh-peak" d="M60 150 170 52l34 30 52-52 80 78 44-30 96 92zM1010 140l92-84 40 32 62-66 88 82 50-36 104 90z"/><path class="wh-peak-snow" d="m170 52-31 28 17 6 14-10 14 11 20-5zM256 30l-33 33 17 8 15-12 17 14 17-12zM1102 56l-30 27 17 6 13-9 14 10 17-3zM1204 22l-31 33 16 8 15-13 17 14 17-13z"/>
            <path class="wall-horizon__ridge" d="M0 150 C 140 95 260 120 380 108 C 520 94 600 60 760 78 C 900 94 980 130 1120 112 C 1260 94 1380 70 1600 98 L1600 260 L0 260 Z"/>
            ${[[120, 122, 0.55], [138, 119, 0.45], [420, 104, 0.5], [1010, 118, 0.5], [1500, 88, 0.5], [1518, 90, 0.6], [1534, 92, 0.45]].map((t) => cypress(...t)).join('')}`)
        + svg('castle', `
            <path class="wh-midhill" d="M0 186C120 160 240 158 380 164C560 170 700 158 860 168C1000 176 1080 172 1200 168C1360 162 1480 158 1600 170V260H0z"/>
            ${[[180, 168, 0.8], [204, 166, 1], [520, 168, 0.75], [1098, 174, 0.9], [1120, 173, 0.7], [1420, 166, 1], [1444, 164, 0.8]].map((t) => cypress(...t)).join('')}
            ${roundTree(320, 166, 0.9, 'a')}${roundTree(556, 170, 1, 'b')}${roundTree(1466, 166, 1.1, 'a')}
            ${VILLAGE}${CASTLE}`)
        + svg('near', `
            <path class="wall-horizon__ridge" d="M0 190 C 180 150 320 176 470 168 C 640 158 760 128 930 150 C 1100 172 1220 188 1380 164 C 1480 150 1540 150 1600 158 L1600 260 L0 260 Z"/>
            <path class="wh-road" d="M1278 181c-14 16-88 14-150 26s-60 40-116 60h150c18-30 40-42 84-54s64-18 50-32z"/>
            <path class="wh-shade" d="M0 226c160-26 320-6 470-10s260-34 420-16 260 34 420 14 220-20 290-14v60H0z"/>
            ${roundTree(44, 184, 1.5, 'b')}${roundTree(98, 176, 1.15, 'a')}${cypress(136, 174, 1.1)}
            ${roundTree(1512, 158, 1.5, 'a')}${roundTree(1562, 160, 1.15, 'b')}${cypress(1478, 158, 1.05)}
            <g class="wh-flowers">${[[210, 192], [236, 186], [300, 200], [366, 190], [590, 176], [1030, 186], [1404, 186], [1440, 178], [1330, 200]].map(([x, y], i) => `<circle class="wh-bloom-${i % 3}" cx="${x}" cy="${y}" r="3.600"/>`).join('')}</g>`);
}

// ─── The clock tower ────────────────────────────────────────────────────────

const towerCone = (x, flip) => `<g>
    <path d="M${x - 25} 158v-54h50v54z" fill="#d9c6ee"/><path d="M${x - 25} 158v-54h16v54z" fill="#f1e6fb" stroke="none"/><path d="M${x - 25} 158v-54h50v54z" fill="none"/>
    <path d="M${x - 7} 142v-16c0-9 14-9 14 0v16z" class="st-window"/>
    <path d="M${x} 38v-24" fill="none"/><path class="st-flag${flip ? ' st-flag--b' : ''}" style="transform-origin:${x}px 20px" d="M${x} 12l27 8-27 9z"/>
    <path d="M${x - 33} 106Q${x - 8} 84 ${x} 36Q${x + 8} 84 ${x + 33} 106z" fill="url(#st-tile)"/><path d="M${x - 21} 94q5 7 10 0 5 7 11 0 6 7 11 0 5 7 10 0M${x - 11} 78q5 6 11 0 6 6 11 0" fill="none" stroke-width="2.500" opacity=".5"/>
    <path d="M${x - 35} 104h70v9h-70z" fill="${GOLD}"/><circle cx="${x}" cy="36" r="5" fill="${GOLD}"/></g>`;

/** The roof: two turrets and an arched window onto today's sky. The ids are driven by ui/wallpaper.js. */
export const TOWER_TOP = `<svg class="sky-tower__top" viewBox="0 0 420 172" focusable="false" aria-hidden="true">
    <defs>
        <linearGradient id="st-tile" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6f8bff"/><stop offset=".45" stop-color="#4059dd"/><stop offset="1" stop-color="#2a3aa8"/></linearGradient>
        <linearGradient id="st-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe89a"/><stop offset=".5" stop-color="${GOLD}"/><stop offset="1" stop-color="${GOLD_LOW}"/></linearGradient>
        <clipPath id="st-arch"><path d="M66 142V132C66 80 130 50 210 50S354 80 354 132V142Z"/></clipPath>
    </defs>
    <g ${S} stroke-width="3.500">
        ${towerCone(38, false)}${towerCone(382, true)}
        <path d="M210 40v-14" fill="none"/><path d="m210 1 5.500 11.500 12.500 1.500-9 8.500 2.500 12.500-11.500-6.300-11.500 6.300 2.500-12.500-9-8.500 12.500-1.500z" fill="${GOLD}"/>
        <path d="M52 150V130C52 70 122 36 210 36S368 70 368 130V150Z" fill="url(#st-gold)"/>
        <path d="M66 142V132C66 80 130 50 210 50S354 80 354 132V142Z" class="st-sky"/>
    </g>
    <g clip-path="url(#st-arch)">
        <g class="st-stars" fill="#fff6d0"><circle cx="112" cy="106" r="1.800"/><circle cx="150" cy="78" r="2.200"/><circle cx="196" cy="94" r="1.600"/><circle cx="238" cy="70" r="2"/><circle cx="284" cy="92" r="2.300"/><circle cx="314" cy="116" r="1.600"/></g>
        <g transform="translate(60 72)">
            <path d="M 20 58 A 130 46 0 0 1 280 58" class="sky-hub__dayarc-path"/>
            <path id="wall-day-done" d="" class="sky-hub__dayarc-done"/>
            <g id="wall-day-marker" class="sky-hub__dayarc-marker" transform="translate(150 12)">
                <circle r="21" class="sky-hub__dayarc-glow"/>
                <g class="st-sun"><path d="M0-18v5M0 13v5M-18 0h5M13 0h5M-12.700-12.700l3.500 3.500M9.200 9.200l3.500 3.500M12.700-12.700l-3.500 3.500M-9.200 9.200l-3.500 3.500" fill="none" stroke="#ff9d2e" stroke-width="3.500" stroke-linecap="round"/><circle r="10.500" class="sky-hub__dayarc-body"/></g>
                <path class="st-moon" d="M4-11A11 11 0 1 0 11 4 9 9 0 0 1 4-11z"/>
            </g>
        </g>
        <path class="st-hill" d="M60 146c30-18 76-22 116-13s72-12 112-9 54 12 70 22z"/>
    </g>
    <path d="M66 142V132C66 80 130 50 210 50S354 80 354 132V142" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" transform="translate(0 3)"/>
    <g ${S} stroke-width="3.500"><path d="M12 142h396v26H12z" fill="#33409f"/><path d="M18 148h384" fill="none" stroke="#8ea2ff" stroke-width="2.500" opacity=".7"/></g>
</svg>`;

/** The wall runs on past the bottom of the screen: the room looks out from high up the tower. */
export const TOWER_SHAFT = `<svg class="sky-tower__shaft" viewBox="0 0 420 1000" preserveAspectRatio="xMidYMin meet" focusable="false" aria-hidden="true">
    <defs>
        <pattern id="st-brick" width="96" height="64" patternUnits="userSpaceOnUse"><path d="M0 1.500h96M0 33.500h96M28 2v31M76 34v30" fill="none" stroke="#9b80c4" stroke-width="2.500" stroke-linecap="round" opacity=".42"/><path d="M36 8h30M6 41h24" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/></pattern>
        <linearGradient id="st-wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#efe2fb"/><stop offset=".35" stop-color="#dccbf1"/><stop offset="1" stop-color="#b79cdc"/></linearGradient>
    </defs>
    <path d="M26 0H394V1000H26Z" class="st-wall" fill="url(#st-wall)"/><path d="M26 0H394V1000H26Z" fill="url(#st-brick)"/>
    <path d="M26 0H394V16H26Z" fill="${WALL_INK}" opacity=".22"/>
    <path d="M27 0V1000M393 0V1000" stroke="${WALL_INK}" stroke-width="3.500"/>
    <path class="st-dusk" d="M26 0H394V1000H26Z"/>
</svg>`;

/** One wheel of the clockwork beside the dial. */
export function gearSvg(teeth = 10, className = '') {
    let d = '';
    for (let i = 0; i < teeth; i++) {
        const at = (deg, r) => {
            const a = ((i * 360) / teeth + deg) * (Math.PI / 180);
            return `${n(50 + r * Math.cos(a))} ${n(50 + r * Math.sin(a))}`;
        };
        const w = 360 / teeth;
        d += `${i ? 'L' : 'M'}${at(0, 36)}L${at(w * 0.14, 47)}L${at(w * 0.42, 47)}L${at(w * 0.56, 36)}`;
    }
    return `<svg class="sky-gear ${className}" viewBox="0 0 100 100" focusable="false" aria-hidden="true"><g ${S} stroke-width="4"><path d="${d}Z" fill="#e8a52c"/><circle cx="50" cy="50" r="25" fill="#c97d17"/><path d="M50 27v46M27 50h46" stroke="#ffd666" stroke-width="8"/><circle cx="50" cy="50" r="9" fill="${GOLD}"/></g></svg>`;
}

// ─── The hourglass ──────────────────────────────────────────────────────────

export const HOURGLASS = `<svg class="wall-hourglass" viewBox="0 0 64 80" focusable="false" aria-hidden="true">
    <path d="M16 12h32c0 14-10 20-12 28 2 8 12 14 12 28H16c0-14 10-20 12-28-2-8-12-14-12-28z" fill="#e8f6ff"/>
    <g clip-path="inset(0)"><path class="wall-hourglass__top" d="M19 18h26c-2 10-9 15-13 22-4-7-11-12-13-22z" fill="#ffb638"/><path class="wall-hourglass__low" d="M18 67c1-10 9-15 14-19 5 4 13 9 14 19z" fill="#ffb638"/></g>
    <path class="wall-hourglass__thread" d="M32 38v28" stroke="#ffb638" stroke-width="2.500"/>
    <g ${S} stroke-width="3.500"><path d="M16 12h32c0 14-10 20-12 28 2 8 12 14 12 28H16c0-14 10-20 12-28-2-8-12-14-12-28z" fill="none"/><path d="M9 4h46v9H9zM9 67h46v9H9z" fill="#c9772c"/></g>
    <path d="M22 17c1 6 4 9 7 13" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
</svg>`;
