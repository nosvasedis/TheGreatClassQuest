// ui/modals/greenhouseArt.mjs
// The painted parts of the Class Greenhouse: seven potted plants (one for each way a child can be
// growing, see PROFILES in features/classGreenhouseCore.mjs) and the glass house behind them.
// Every shape is light and shade. The plants are drawn once in a hidden sheet and only pointed at
// (<use>), so a class of thirty costs thirty small references, not thirty drawings.

const G = {
    leaf: ['#d3f58f', '#6cc04a', '#2c7f3d'],
    deep: ['#8fdc9a', '#2f9a5c', '#125a44'],
    dry: ['#f6e7a0', '#cdb450', '#8a7a2c'],
    fresh: ['#efffb8', '#a3db55', '#4c9a3a'],
    clay: ['#ffc79d', '#dd7b48', '#9a4522'],
    rim: ['#ffd9b8', '#ec9160', '#b65a30'],
    pink: ['#ffe3ef', '#ff93bd', '#d6487f'],
    gold: ['#fff6c4', '#ffd050', '#dd8d12']
};

const leaf = (x, y, len, w, rot, g = 'leaf') => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0C${w} ${-len * 0.28} ${w * 0.85} ${-len * 0.78} 0 ${-len}C${-w * 0.85} ${-len * 0.78} ${-w} ${-len * 0.28} 0 0z" fill="url(#cgp-${g})"/><path d="M0 -2Q${w * 0.12} ${-len * 0.5} 0 ${-len * 0.88}" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".42"/></g>`;
const stem = (d, w = 3, c = '#4d9a45') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const flower = (x, y, s, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-8.5" rx="6.6" ry="8.5" transform="rotate(${a})" fill="url(#cgp-pink)"/>`).join('')}<circle r="5" fill="url(#cgp-gold)"/><circle cx="-1.5" cy="-1.8" r="1.6" fill="#fff" opacity=".8"/></g>`;

const PLANT = {
    bloom: stem('M50 82C49 62 50 46 50 30') + stem('M50 74C42 62 34 54 28 44') + stem('M50 72C59 62 66 54 73 46')
        + leaf(48, 78, 36, 10, -78, 'deep') + leaf(52, 78, 36, 10, 78, 'deep') + leaf(49, 70, 32, 10, -48) + leaf(51, 70, 32, 10, 50) + leaf(50, 58, 25, 8, -30) + leaf(50, 56, 25, 8, 34)
        + flower(27, 41, 0.92, -14) + flower(74, 43, 0.88, 20) + flower(50, 24, 1.22),
    reaching: stem('M50 82C48 60 54 38 69 21', 3.2) + leaf(50, 72, 25, 7, -66) + leaf(50, 66, 25, 7, 74) + leaf(52, 54, 22, 6.5, -46, 'fresh') + leaf(56, 44, 21, 6.5, 84, 'fresh') + leaf(60, 34, 17, 5, -34, 'fresh')
        + `<g transform="translate(69 22) rotate(30)"><path d="M0 2C9 -3 8 -15 0 -20C-8 -15 -9 -3 0 2z" fill="url(#cgp-pink)"/><path d="M0 3C6 1 7 -5 6 -8C3 -5 1 -3 0 -8C-1 -3 -3 -5 -6 -8C-7 -5 -6 1 0 3z" fill="url(#cgp-leaf)"/></g>`,
    roots: leaf(46, 82, 41, 12, -74, 'deep') + leaf(54, 82, 41, 12, 74, 'deep') + leaf(47, 80, 40, 12, -44, 'deep') + leaf(53, 80, 40, 12, 44, 'deep') + leaf(49, 80, 38, 11, -16, 'deep') + leaf(52, 80, 36, 11, 18, 'leaf')
        + `<path d="M50 79C58 74 57 62 50 56C43 62 42 74 50 79z" fill="url(#cgp-gold)"/><path d="M47 73C45 68 47 63 49.5 60" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>`,
    wild: stem('M49 82C40 60 24 46 12 54', 2.6) + stem('M51 82C60 56 78 42 90 54', 2.6) + stem('M50 82C48 56 40 34 30 16', 2.6) + stem('M51 82C54 58 60 36 76 20', 2.6) + stem('M48 82C36 74 22 76 15 92', 2.6) + stem('M52 82C66 72 80 76 86 94', 2.6)
        + leaf(13, 54, 18, 6, -130) + leaf(24, 49, 18, 6, -20, 'fresh') + leaf(36, 58, 20, 6, -60) + leaf(89, 54, 18, 6, 130) + leaf(76, 47, 18, 6, 22, 'fresh') + leaf(64, 57, 20, 6, 62)
        + leaf(30, 18, 19, 6, -32, 'fresh') + leaf(38, 34, 19, 6, 40) + leaf(44, 50, 19, 6, -52, 'deep') + leaf(76, 21, 19, 6, 40, 'fresh') + leaf(64, 34, 19, 6, -28) + leaf(56, 52, 19, 6, 48, 'deep')
        + leaf(16, 90, 16, 5.5, -168) + leaf(27, 78, 17, 5.5, -40, 'deep') + leaf(85, 92, 16, 5.5, 170) + leaf(74, 77, 17, 5.5, 40, 'deep') + leaf(50, 60, 26, 7, 2),
    tending: stem('M50 82C49 62 46 44 34 40C26 38 22 46 20 53', 3, '#9a9a48') + stem('M51 82C53 66 60 56 70 58', 2.6, '#9a9a48') + leaf(20, 52, 24, 7, 190, 'dry') + leaf(32, 41, 24, 7, 214, 'dry') + leaf(44, 50, 23, 7, 146, 'leaf') + leaf(70, 58, 23, 7, 162, 'dry') + leaf(60, 60, 22, 6.5, 196, 'leaf') + leaf(49, 70, 23, 7, -104, 'dry'),
    steady: stem('M50 82C50 62 50 44 50 26') + leaf(49, 80, 36, 10, -72, 'deep') + leaf(51, 80, 36, 10, 72, 'deep') + leaf(49, 70, 34, 10, -54) + leaf(51, 70, 34, 10, 54) + leaf(50, 57, 30, 9, -40) + leaf(50, 57, 30, 9, 40) + leaf(50, 43, 25, 8, -28, 'fresh') + leaf(50, 43, 25, 8, 28, 'fresh') + leaf(50, 32, 23, 7, 0, 'fresh'),
    planted: stem('M50 82C49 72 51 66 50 58', 3.4) + leaf(50, 60, 27, 9, -56, 'fresh') + leaf(50, 60, 27, 9, 52, 'fresh') + leaf(50, 61, 12, 4, 0, 'leaf')
};

const POT = `<ellipse cx="50" cy="122" rx="29" ry="4.5" fill="#4a2a10" opacity=".3"/><path d="M22 88h56l-6.5 30a6 6 0 0 1-6 4.500h-31a6 6 0 0 1-6-4.500z" fill="url(#cgp-clay)"/><path d="M66 90h9l-5.5 27a5 5 0 0 1-5 4h-5c4-8 6-20 6.5-31z" fill="#7c2f12" opacity=".2"/><path d="M27 97l3.5 18" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".42"/><rect x="18" y="79" width="64" height="12" rx="5" fill="url(#cgp-rim)"/><path d="M23 82h36" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".55"/><path d="M23 91h54v2.500H23.600z" fill="#7c2f12" opacity=".28"/>`;

const num = (html) => html.replace(/(\.\d)00\b/g, '$1');

/** The hidden sheet with every plant, put into the page once. */
export function ensurePlants(doc = document) {
    if (!doc.body || doc.getElementById('cg-plant-sheet')) return;
    const grads = Object.entries(G).map(([id, [a, b, c]]) => `<linearGradient id="cgp-${id}" x1=".1" y1="0" x2=".85" y2="1"><stop stop-color="${a}"/><stop offset=".48" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('');
    const plants = Object.entries(PLANT).map(([id, art]) => `<symbol id="cg-plant-${id}" viewBox="0 0 100 128">${art}${POT}</symbol>`).join('');
    doc.body.insertAdjacentHTML('beforeend', num(`<svg id="cg-plant-sheet" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${grads}</defs>${plants}</svg>`));
}

export const plantArt = (profile = 'steady', extra = '') => `<svg class="cg-plant-art${extra ? ` ${extra}` : ''}" viewBox="0 0 100 128" aria-hidden="true" focusable="false"><use href="#cg-plant-${PLANT[profile] ? profile : 'steady'}"/></svg>`;

/** Behind the shelves: morning sky, soft hills and the white ribs of the glass house. */
export const glassHouse = () => `<svg class="cg-glass" viewBox="0 0 900 460" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
    <defs>
        <linearGradient id="cgg-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#9fd8f5"/><stop offset=".5" stop-color="#d8f1f4"/><stop offset="1" stop-color="#f6fbe4"/></linearGradient>
        <radialGradient id="cgg-sun" cx=".8" cy=".04" r=".7"><stop stop-color="#fff6c8"/><stop offset=".25" stop-color="#fff0b0" stop-opacity=".75"/><stop offset="1" stop-color="#fff0b0" stop-opacity="0"/></radialGradient>
        <linearGradient id="cgg-hill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#b9e3a4"/><stop offset="1" stop-color="#7fc48f"/></linearGradient>
        <linearGradient id="cgg-hill2" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a3dcc4"/><stop offset="1" stop-color="#cfeed4"/></linearGradient>
        <linearGradient id="cgg-rib" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff"/><stop offset=".55" stop-color="#f3faf3"/><stop offset="1" stop-color="#b7d3c4"/></linearGradient>
        <linearGradient id="cgg-pane" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
    </defs>
    <rect width="900" height="460" fill="url(#cgg-sky)"/>
    <path d="M0 250Q160 150 330 232T640 214T900 236V460H0z" fill="url(#cgg-hill2)"/>
    <path d="M0 320Q190 236 420 308T900 290V460H0z" fill="url(#cgg-hill)" opacity=".75"/>
    <rect width="900" height="460" fill="url(#cgg-sun)"/>
    ${[0, 180, 360, 540, 720].map((x) => `<path d="M${x + 12} 90L${x + 118} 90L${x + 12} 330z" fill="url(#cgg-pane)"/>`).join('')}
    ${[0, 176, 356, 536, 716, 892].map((x) => `<rect x="${x}" y="0" width="8" height="460" fill="url(#cgg-rib)"/>`).join('')}
    <path d="M0 84Q450 -52 900 84" fill="none" stroke="#9cc0ae" stroke-width="11" opacity=".45" transform="translate(0 4)"/><path d="M0 84Q450 -52 900 84" fill="none" stroke="#fff" stroke-width="10"/>
    <path d="M560 0L330 460H470L680 0z" fill="#fffbe0" opacity=".28"/><path d="M760 0L560 460H620L820 0z" fill="#fffbe0" opacity=".24"/>
</svg>`;
