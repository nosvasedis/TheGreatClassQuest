/**
 * The League Archive's own signs, drawn here in light and shade (no outlines): the atlas, the
 * leagues, the months' sprigs and the small marks beside a class's numbers. They live once in the
 * page as one sheet of symbols (`archiveIconSheet`) and every use only points at it, so a long
 * list of classes costs almost nothing to draw. Plain arrows and crosses take the colour of
 * their words. Decoration only: whatever a sign means is also written. Pure.
 */
const GRADIENTS = {
    gold: ['#fff0b0', '#f8c33c', '#c97a10'],
    amber: ['#ffd9a0', '#f28d2c', '#b04a0c'],
    red: ['#ffa79a', '#e2473f', '#96182a'],
    rose: ['#ffe0ec', '#f78fb6', '#c44a80'],
    violet: ['#dcc8ff', '#8e62ea', '#4a2599'],
    blue: ['#bfe3ff', '#4a93e6', '#1d4c9f'],
    teal: ['#b7f3e4', '#2fb39b', '#0d6660'],
    green: ['#cdf09a', '#62b04a', '#256a35'],
    cream: ['#ffffff', '#fdf0d2', '#dcbd83'],
    wood: ['#d9a26b', '#9a6234', '#5c3416'],
    steel: ['#ffffff', '#cdd9ea', '#7f92b3'],
    night: ['#7f8fe0', '#3f449c', '#1e1b56']
};
const paint = (name) => `url(#lai-${name})`;
const shape = (d, fill, more = '') => `<path d="${d}" fill="${GRADIENTS[fill] ? paint(fill) : fill}"${more}/>`;
const disc = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${GRADIENTS[fill] ? paint(fill) : fill}"${more}/>`;
const shine = (d, by = 0.55) => shape(d, '#fff', ` opacity="${by}"`);
const dim = (d, by = 0.22) => shape(d, '#2a1204', ` opacity="${by}"`);
const rib = (d, stroke, width = 1, by = 1) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${by < 1 ? ` opacity="${by}"` : ''}/>`;
const ink = (d, width = 3) => rib(d, 'currentColor', width);
const turned = (angles, body) => angles.map((a) => `<g transform="rotate(${a} 16 16)">${body}</g>`).join('');
const LEAF = 'M16 16C10.500 13 10 6.500 16 2C22 6.500 21.500 13 16 16Z';
const STAR = 'M16 2.600L20 11L29.200 12.200L22.500 18.600L24.200 27.700L16 23.200L7.800 27.700L9.500 18.600L2.800 12.200L12 11Z';

const DRAWINGS = {
    // ── The window ──
    atlas: shape('M3 7.500Q9.500 4 16 8Q22.500 4 29 7.500V26.500Q22.500 23 16 27.500Q9.500 23 3 26.500Z', 'red') + shape('M4.600 6.500Q10.500 3.600 16 7.400V25.200Q10.500 21.600 4.600 24.200Z', 'cream') + shape('M27.400 6.500Q21.500 3.600 16 7.400V25.200Q21.500 21.600 27.400 24.200Z', 'cream')
        + dim('M16 7.400Q18 6 20 5.500V22.800Q17.500 23.700 16 25.200Z', 0.14) + shape('M4.600 17Q8 13.500 11 16.500T16 17V25.200Q10.500 21.600 4.600 24.200Z', 'green') + shape('M16 18Q20 14 23 16.500T27.400 15V24.200Q21.500 21.600 16 25.200Z', 'blue', ' opacity=".85"')
        + rib('M7 20Q10 16.500 13 19T18.500 17.500T24 12', '#fff6dc', 1.500) + shape('M23.300 5.500V12.500M23.300 5.500L27.600 7.600L23.300 9.700Z', 'red') + rib('M23.300 5.300V12.300', '#7a4a1c', 0.9),
    journal: shape('M7 3H24Q26 3 26 5V27Q26 29 24 29H7Q5 29 5 27V5Q5 3 7 3Z', 'violet') + dim('M5 24.500H26V27Q26 29 24 29H7Q5 29 5 27Z', 0.25) + shape('M7.500 25H26V27.600H7.500Q6.300 27.600 6.300 26.300T7.500 25Z', 'cream') + shape('M9 3H11V25H9Z', 'gold', ' opacity=".8"') + shape('M18.500 7L20 10.600L24 11L21 13.700L21.900 17.500L18.500 15.400L15.100 17.500L16 13.700L13 11L17 10.600Z', 'gold'),
    search: rib('M20.500 20.500L27.500 27.500', '#9a6234', 4.600) + rib('M20.500 20.300L27 26.800', '#e0b07c', 1.300) + disc(13.500, 13.500, 10, 'gold') + disc(13.500, 13.500, 7.300, '#d8f0ff') + shine('M8.500 12.500Q9.500 8.300 14 8Q10.800 9.700 10.300 13Z', 0.95),
    left: ink('M20 6L10 16L20 26', 4.200), right: ink('M12 6L22 16L12 26', 4.200), down: ink('M6.500 12L16 21.500L25.500 12', 4.200),
    close: ink('M8 8L24 24M24 8L8 24', 4.200), again: ink('M25.500 16A9.600 9.600 0 1 1 22.300 8.800', 3.400) + shape('M23.700 3.500L24.500 11.600L17.200 9Z', 'currentColor'),
    all: disc(16, 16, 13, 'blue') + shape('M6 9Q10 5 14.500 6.500Q17 9 13.500 11.500T10.500 17Q6 17 4 13Z', 'green') + shape('M18 14.500Q23 11 28 14Q29 20 24 25Q19 24.500 19.500 20.500T18 14.500Z', 'green') + shine('M6 12Q8 5.500 14.500 4.300Q9 7.300 7.700 13Z', 0.45),
    // ── The marks beside a class's numbers ──
    star: shape(STAR, 'gold') + shine('M16 5.500L18.600 11.800L25.500 12.900Q19 13.700 16 19Z', 0.38) + dim('M16 23.200L24.200 27.700L22.500 18.600Z', 0.16),
    crown: shape('M4 11L10.500 15.500L16 5.500L21.500 15.500L28 11L25.600 25H6.400Z', 'gold') + shape('M6.400 25H25.600L25 28H7Z', 'amber') + shine('M7 14.800L10.500 17.500L15 9.700L13.500 22H8.300Z', 0.35) + disc(16, 20.500, 2.200, 'red') + disc(10, 21, 1.500, 'blue') + disc(22, 21, 1.500, 'blue') + disc(4, 10, 1.900, 'gold') + disc(28, 10, 1.900, 'gold') + disc(16, 5, 2.200, 'gold'),
    parties: disc(8.500, 11.500, 3.900, 'blue') + shape('M2 25Q2 16.700 8.500 16.700T15 25Z', 'blue') + disc(23.500, 11.500, 3.900, 'green') + shape('M17 25Q17 16.700 23.500 16.700T30 25Z', 'green') + disc(16, 11, 4.800, 'gold') + shape('M7.500 28Q7.500 17.500 16 17.500T24.500 28Z', 'gold') + shine('M12.500 11Q12.700 7.800 15.700 7.300Q13.900 8.900 14 11.600Z', 0.6),
    flag: shape('M7 3H9.600V29H7Z', 'wood') + shape('M9.600 4.500Q15 2 19.500 5T28 5.500L24.500 11L28 17Q23 18.500 19 16.500T9.600 17.500Z', 'red') + shine('M9.600 5.700Q14.500 3.500 18.500 6V10.500Q14 8.500 9.600 10.500Z', 0.32) + disc(8.300, 3, 1.900, 'gold'),
    portal: shape('M4 29V14Q4 3 16 3T28 14V29H22.500V14.500Q22.500 8.500 16 8.500T9.500 14.500V29Z', 'steel') + shape('M9.500 29V14.500Q9.500 8.500 16 8.500T22.500 14.500V29Z', 'violet') + rib('M16 23.500Q11.500 22.500 12 18T17 14T19.500 18.500T16 20.500', '#f1e6ff', 1.700) + shape('M14 3.200H18L17.200 8.500H14.800Z', 'gold'),
    lock: rib('M10.500 15V10.500A5.500 5.500 0 0 1 21.500 10.500V15', '#9aa9c4', 3.200) + shape('M7 14H25Q26.500 14 26.500 15.500V26Q26.500 28.500 24 28.500H8Q5.500 28.500 5.500 26V15.500Q5.500 14 7 14Z', 'gold') + shape('M16 18A2.200 2.200 0 0 1 17.200 22.200L18 25.500H14L14.800 22.200A2.200 2.200 0 0 1 16 18Z', '#6b3a08') + shine('M7 15.500H12V26.500H8.500Q7 26.500 7 25Z', 0.32),
    sky: shape('M20.500 3.500A12.500 12.500 0 1 0 28.500 20A10.300 10.300 0 0 1 20.500 3.500Z', 'violet') + shape('M23.500 5L25 9L29 10.500L25 12L23.500 16L22 12L18 10.500L22 9Z', 'gold') + shine('M7.500 11Q5 18 9.500 23.500Q3.500 18 7.500 11Z', 0.5),
    chase: shape('M9 5Q14 3.500 14.700 9Q14.800 12.500 13 17H7.500Q4.300 9 9 5Z', 'wood') + shape('M8 19H13.200Q13.600 24.500 10.700 24.500T8 19Z', 'wood') + shape('M22.500 8.500Q17.800 7.800 17.600 13Q17.900 16.500 19.700 20.500H25Q27.700 11.500 22.500 8.500Z', 'amber') + shape('M19.500 22.500H24.700Q24.700 28 22 28T19.500 22.500Z', 'amber'),
    calendar: shape('M5 6H27Q28.500 6 28.500 7.500V26Q28.500 28.500 26 28.500H6Q3.500 28.500 3.500 26V7.500Q3.500 6 5 6Z', 'cream') + shape('M5 6H27Q28.500 6 28.500 7.500V12.500H3.500V7.500Q3.500 6 5 6Z', 'red') + rib('M10 3.500V8.500M22 3.500V8.500', '#8a5a2b', 2.400) + shape('M16 14.500L17.700 18.200L21.700 18.700L18.700 21.400L19.500 25.400L16 23.400L12.500 25.400L13.300 21.400L10.300 18.700L14.300 18.200Z', 'gold'),
    lost: shape('M5 6H27Q28.500 6 28.500 7.500V26Q28.500 28.500 26 28.500H6Q3.500 28.500 3.500 26V7.500Q3.500 6 5 6Z', 'cream') + shape('M5 6H27Q28.500 6 28.500 7.500V12.500H3.500V7.500Q3.500 6 5 6Z', 'steel') + rib('M10 3.500V8.500M22 3.500V8.500', '#7f92b3', 2.400) + rib('M12 16.500L20 24.500M20 16.500L12 24.500', '#d8453f', 2.800),
    gift: shape('M4.500 14H27.500V26.500Q27.500 28.500 25.500 28.500H6.500Q4.500 28.500 4.500 26.500Z', 'violet') + shape('M3 9.500H29V15H3Z', 'violet') + dim('M4.500 15H27.500V17H4.500Z') + shape('M13.500 9.500H18.500V28.500H13.500Z', 'gold') + shape('M16 9.500Q8 9.500 8.500 5.500T16 9.500Q24 9.500 23.500 5.500T16 9.500Z', 'gold'),
    bell: shape('M16 4Q24.500 5 24.500 14.500Q24.500 20 27.500 23H4.500Q7.500 20 7.500 14.500Q7.500 5 16 4Z', 'gold') + disc(16, 26, 3, 'amber') + shape('M4 22H28V24.300H4Z', 'amber') + shine('M10 20Q9.500 10 14 6.500Q12.500 12 13 20Z', 0.5) + disc(16, 3.800, 2, 'gold'),
    up: shape('M16 3.500L27 15H21V28H11V15H5Z', 'green') + shine('M16 5.500L9 13.500H13V26.500H12V15H7Z', 0.4), fall: shape('M16 28.500L5 17H11V4H21V17H27Z', 'amber') + shine('M12 5H14V18H9Z', 0.4),
    same: shape('M4 9H28V14.200H4Z', 'steel') + shape('M4 18H28V23.200H4Z', 'steel'),
    tent: shape('M16 4L30 27.500H2Z', 'amber') + shape('M16 4L20.500 27.500H11.500Z', 'cream') + shape('M16 11L18.800 27.500H13.200Z', '#5c3416') + dim('M16 4L30 27.500H20.500Z', 0.16) + shape('M16 1L20.500 3L16 5Z', 'red'),
    warn: shape('M16 3Q17.500 3 18.500 4.700L29.500 24Q31 27.500 27.500 28H4.500Q1 27.500 2.500 24L13.500 4.700Q14.500 3 16 3Z', 'gold') + shape('M14.300 10H17.700L17.100 19.500H14.900Z', '#7a3c05') + disc(16, 23.300, 1.900, '#7a3c05'),
    quill: shape('M28 3Q14 4 9.500 14Q7.500 18.500 7 24Q19 24 23 15.500Q26 10 28 3Z', 'blue') + shine('M27 4Q14 6 10.500 15Q9 18.500 8.500 21Q16 9 27 4Z', 0.45) + rib('M4 29Q9 17 22 8.500', '#fff6dc', 1.500),
    // ── The leagues ──
    plane: shape('M2.500 15.500L29.500 3L22 28L15 20Z', 'blue') + shape('M2.500 15.500L29.500 3L12.500 18.500V27L15.500 20.500Z', 'steel') + dim('M12.500 18.500L29.500 3L15.500 20.500L12.500 27Z', 0.2),
    sprout: shape('M14.600 15H17.400V26H14.600Z', 'green') + shape('M16 17Q4.500 17 4 6Q15 5.500 16 17Z', 'green') + shape('M16 14Q16.500 3.500 28 3.500Q28 14.500 16 14Z', 'green') + shine('M6 7.500Q12.500 8.500 15 15.500Q8 14.500 6 7.500Z', 0.35) + shape('M6 25Q16 20.500 26 25Q26 29.500 16 29.500T6 25Z', 'wood'),
    feather: shape('M27 3.500Q11 3 7.500 16L6.500 24.500L14.500 22.500Q27 19 27 3.500Z', 'teal') + shine('M25.500 5Q13 6 9.500 17Q8.500 20 8.500 22Q13 11 25.500 5Z', 0.45) + rib('M4 28.500Q9 17.500 21.500 9', '#fff6dc', 1.500),
    compass: disc(16, 16, 13.500, 'gold') + disc(16, 16, 10.300, 'cream') + shape('M16 7.500L19 16H13Z', 'red') + shape('M16 24.500L13 16H19Z', 'steel') + disc(16, 16, 1.700, 'gold') + shine('M5 13Q7 5.500 14.500 3.800Q8.500 7 6.800 13.500Z', 0.6),
    shield: shape('M16 2.500L27.500 6.500V15.500Q27.500 25 16 29.500Q4.500 25 4.500 15.500V6.500Z', 'gold') + shape('M16 5.500L24.800 8.500V15.500Q24.800 23 16 26.700Q7.200 23 7.200 15.500V8.500Z', 'red') + shape('M16 5.500V26.700Q7.200 23 7.200 15.500V8.500Z', '#fff', ' opacity=".22"') + shape('M16 10L17.700 14L22 14.500L18.800 17.400L19.700 21.600L16 19.400L12.300 21.600L13.200 17.400L10 14.500L14.300 14Z', 'gold'),
    book: shape('M3 8Q9.500 4.500 16 8.500Q22.500 4.500 29 8V26Q22.500 23 16 27.500Q9.500 23 3 26Z', 'violet') + shape('M4.700 7Q10.500 4.200 16 8V25Q10.500 21.500 4.700 23.800Z', 'cream') + shape('M27.300 7Q21.500 4.200 16 8V25Q21.500 21.500 27.300 23.800Z', 'cream') + dim('M16 8Q18 6.700 20 6.200V22.300Q17.500 23.300 16 25Z', 0.14) + rib('M7.500 11Q10.500 9.900 13.500 11.500M7.500 15Q10.500 13.900 13.500 15.500M24.500 11Q21.500 9.900 18.500 11.500M24.500 15Q21.500 13.900 18.500 15.500', '#b99860', 1.300),
    scroll: shape('M8 5H25V24Q25 28 21 28H8Z', 'cream') + shape('M8 5Q4 5 4 8.500T8 12Z', 'amber') + shape('M12 24H28Q28 28.500 23.500 28.500H9.500Q12 27.500 12 24Z', 'amber') + rib('M12 10H21M12 14H21M12 18H18', '#b99860', 1.600) + disc(21, 21, 3.200, 'red'),
    // ── The months ──
    wheat: turned([-32, 32, 0], `${rib('M16 29V12', '#c58a1c', 1.500)}${[5, 10, 15].map((y) => shape(`M16 ${y + 6}Q10.500 ${y + 4} 12 ${y - 1}Q16 ${y + 1} 16 ${y + 6}Q21.500 ${y + 4} 20 ${y - 1}Q16 ${y + 1} 16 ${y + 6}Z`, 'gold')).join('')}`),
    leaf: [[-52, 'gold'], [52, 'red'], [0, 'amber']].map(([a, c]) => `<g transform="rotate(${a} 16 27)"><path d="M16 27C6.500 21 7 10 16 3C25 10 25.500 21 16 27Z" fill="${paint(c)}"/>${rib('M16 25V9M16 19L11.500 15.500M16 19L20.500 15.500', '#7d3208', 1, 0.45)}</g>`).join(''),
    holly: turned([-70, 70], shape(LEAF, 'green') + rib('M16 14V5', '#e2ffd0', 0.8, 0.6)) + disc(12.500, 18.500, 4, 'red') + disc(19.500, 18.500, 4, 'red') + disc(16, 13.500, 4, 'red') + disc(11.500, 17, 1, '#fff', ' opacity=".8"') + disc(18.500, 17, 1, '#fff', ' opacity=".8"') + disc(15, 12, 1, '#fff', ' opacity=".8"'),
    flake: turned([0, 60, 120], rib('M16 3V29M11.500 6L16 10L20.500 6M11.500 26L16 22L20.500 26', '#4f9be0', 3.400) + rib('M16 3V29M11.500 6L16 10L20.500 6M11.500 26L16 22L20.500 26', '#e9f6ff', 1.700)),
    blossom: turned([0, 72, 144, 216, 288], shape('M16 16C10.500 13.500 9.500 6 13.500 3.500Q15 3 16 5Q17 3 18.500 3.500C22.500 6 21.500 13.500 16 16Z', 'rose')) + disc(16, 16, 3.200, 'gold'),
    bud: turned([0, 45, 90, 135, 180, 225, 270, 315], shape('M16 16C12.500 13 12.500 6 16 3C19.500 6 19.500 13 16 16Z', 'cream')) + disc(16, 16, 4.600, 'gold'),
    poppy: turned([45, 135, 225, 315], shape('M16 17C7 14 7.500 4 16 3.500C24.500 4 25 14 16 17Z', 'red')) + disc(16, 16, 4, 'night') + disc(16, 16, 1.500, 'gold'),
    sun: turned([0, 45, 90, 135, 180, 225, 270, 315], shape('M13 8.500L16 1.500L19 8.500Z', 'amber')) + disc(16, 16, 8.500, 'gold') + shine('M10 15Q10.500 10 15.500 9.300Q12.200 11.300 12 15.700Z', 0.6)
};

export const ARCHIVE_ICON_NAMES = Object.freeze(Object.keys(DRAWINGS));

/** One sign. Unknown names are a mistake in our own code, so they say so. */
export function archiveIcon(name, className = '') {
    if (!DRAWINGS[name]) throw new Error(`Unknown archive icon: ${name}`);
    return `<svg class="lai${className ? ` ${className}` : ''}" aria-hidden="true" focusable="false"><use href="#lai-i-${name}"/></svg>`;
}

/** Every sign and its colours, to be put in the page once. */
export function archiveIconSheet() {
    const colours = Object.entries(GRADIENTS).map(([name, [light, mid, deep]]) => `<linearGradient id="lai-${name}" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${light}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/></linearGradient>`).join('');
    const signs = Object.entries(DRAWINGS).map(([name, body]) => `<symbol id="lai-i-${name}" viewBox="0 0 32 32">${body}</symbol>`).join('');
    return `<svg class="lai-sheet" width="0" height="0" aria-hidden="true" focusable="false"><defs>${colours}</defs>${signs}</svg>`;
}

const LEAGUE_ICONS = Object.freeze({ 'fa-paper-plane': 'plane', 'fa-seedling': 'sprout', 'fa-feather': 'feather', 'fa-compass': 'compass', 'fa-shield-halved': 'shield', 'fa-book-open': 'book', 'fa-scroll': 'scroll' });
/** The sign of a league, by the picker icon its definition names (constants.js). */
export const leagueIconName = (pickerIcon) => LEAGUE_ICONS[pickerIcon] || 'shield';
