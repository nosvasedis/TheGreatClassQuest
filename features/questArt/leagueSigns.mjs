/**
 * The seven Quest Leagues' own signs, drawn in light and shade (no outlines), and the brushes they
 * are drawn with (shared with archiveIcons.mjs). `leagueSignHtml` gives a sign as a small picture that
 * carries its own colours, so it can stand anywhere: the race header, a banner, a crest in flight. Pure.
 */
export const GRADIENTS = {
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
export const paint = (name) => `url(#lai-${name})`;
export const shape = (d, fill, more = '') => `<path d="${d}" fill="${GRADIENTS[fill] ? paint(fill) : fill}"${more}/>`;
export const disc = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${GRADIENTS[fill] ? paint(fill) : fill}"${more}/>`;
export const shine = (d, by = 0.55) => shape(d, '#fff', ` opacity="${by}"`);
export const dim = (d, by = 0.22) => shape(d, '#2a1204', ` opacity="${by}"`);
export const rib = (d, stroke, width = 1, by = 1) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${by < 1 ? ` opacity="${by}"` : ''}/>`;
export const ink = (d, width = 3) => rib(d, 'currentColor', width);
export const turned = (angles, body) => angles.map((a) => `<g transform="rotate(${a} 16 16)">${body}</g>`).join('');

/** Every colour as a gradient, for the <defs> of a drawing. */
export const gradientDefs = () => Object.entries(GRADIENTS).map(([name, [light, mid, deep]]) => `<linearGradient id="lai-${name}" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${light}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/></linearGradient>`).join('');

export const LEAGUE_DRAWINGS = {
    plane: shape('M2.500 15.500L29.500 3L22 28L15 20Z', 'blue') + shape('M2.500 15.500L29.500 3L12.500 18.500V27L15.500 20.500Z', 'steel') + dim('M12.500 18.500L29.500 3L15.500 20.500L12.500 27Z', 0.2),
    sprout: shape('M14.600 15H17.400V26H14.600Z', 'green') + shape('M16 17Q4.500 17 4 6Q15 5.500 16 17Z', 'green') + shape('M16 14Q16.500 3.500 28 3.500Q28 14.500 16 14Z', 'green') + shine('M6 7.500Q12.500 8.500 15 15.500Q8 14.500 6 7.500Z', 0.35) + shape('M6 25Q16 20.500 26 25Q26 29.500 16 29.500T6 25Z', 'wood'),
    feather: shape('M27 3.500Q11 3 7.500 16L6.500 24.500L14.500 22.500Q27 19 27 3.500Z', 'teal') + shine('M25.500 5Q13 6 9.500 17Q8.500 20 8.500 22Q13 11 25.500 5Z', 0.45) + rib('M4 28.500Q9 17.500 21.500 9', '#fff6dc', 1.500),
    compass: disc(16, 16, 13.500, 'gold') + disc(16, 16, 10.300, 'cream') + shape('M16 7.500L19 16H13Z', 'red') + shape('M16 24.500L13 16H19Z', 'steel') + disc(16, 16, 1.700, 'gold') + shine('M5 13Q7 5.500 14.500 3.800Q8.500 7 6.800 13.500Z', 0.6),
    shield: shape('M16 2.500L27.500 6.500V15.500Q27.500 25 16 29.500Q4.500 25 4.500 15.500V6.500Z', 'gold') + shape('M16 5.500L24.800 8.500V15.500Q24.800 23 16 26.700Q7.200 23 7.200 15.500V8.500Z', 'red') + shape('M16 5.500V26.700Q7.200 23 7.200 15.500V8.500Z', '#fff', ' opacity=".22"') + shape('M16 10L17.700 14L22 14.500L18.800 17.400L19.700 21.600L16 19.400L12.300 21.600L13.200 17.400L10 14.500L14.300 14Z', 'gold'),
    book: shape('M3 8Q9.500 4.500 16 8.500Q22.500 4.500 29 8V26Q22.500 23 16 27.500Q9.500 23 3 26Z', 'violet') + shape('M4.700 7Q10.500 4.200 16 8V25Q10.500 21.500 4.700 23.800Z', 'cream') + shape('M27.300 7Q21.500 4.200 16 8V25Q21.500 21.500 27.300 23.800Z', 'cream') + dim('M16 8Q18 6.700 20 6.200V22.300Q17.500 23.300 16 25Z', 0.14) + rib('M7.500 11Q10.500 9.900 13.500 11.500M7.500 15Q10.500 13.900 13.500 15.500M24.500 11Q21.500 9.900 18.500 11.500M24.500 15Q21.500 13.900 18.500 15.500', '#b99860', 1.300),
    scroll: shape('M8 5H25V24Q25 28 21 28H8Z', 'cream') + shape('M8 5Q4 5 4 8.500T8 12Z', 'amber') + shape('M12 24H28Q28 28.500 23.500 28.500H9.500Q12 27.500 12 24Z', 'amber') + rib('M12 10H21M12 14H21M12 18H18', '#b99860', 1.600) + disc(21, 21, 3.200, 'red')
};

const LEAGUE_ICONS = Object.freeze({ 'fa-paper-plane': 'plane', 'fa-seedling': 'sprout', 'fa-feather': 'feather', 'fa-compass': 'compass', 'fa-shield-halved': 'shield', 'fa-book-open': 'book', 'fa-scroll': 'scroll' });
/** The sign of a league, by the picker icon its definition names (constants.js). */
export const leagueIconName = (pickerIcon) => LEAGUE_ICONS[pickerIcon] || 'shield';

const pictures = new Map();
/** The sign as a picture address; drawn once per league. */
export function leagueSignSrc(pickerIcon) {
    const name = leagueIconName(pickerIcon);
    if (!pictures.has(name)) {
        pictures.set(name, `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="96" height="96"><defs>${gradientDefs()}</defs>${LEAGUE_DRAWINGS[name]}</svg>`)}`);
    }
    return pictures.get(name);
}
export const leagueSignHtml = (pickerIcon) => `<img class="league-sign" src="${leagueSignSrc(pickerIcon)}" alt="" draggable="false">`;
