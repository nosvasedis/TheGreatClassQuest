// ui/heraldLumi.mjs
// Lumi as the messenger of the notifications (ui/herald.js): the same star as on the loading screen, with a
// face for every kind of news, and the small drawn signs she carries. Pure markup, shapes made of light.
// Every moving part is a group (.hl-look, -brows, -mouth ...); standing still it is a finished face.
// Movement: styles/notifications.css and ui/lumiActing.mjs.

const STAR = 'M45.4 8.7Q50 0 54.6 8.7L60.7 20.3Q65.3 29 75 30.6L87.9 32.9Q97.6 34.5 90.7 41.6L81.6 51Q74.7 58 76.1 67.8L78 80.7Q79.4 90.5 70.6 86.1L58.8 80.3Q50 76 41.2 80.3L29.4 86.1Q20.6 90.5 22 80.7L23.9 67.8Q25.3 58 18.4 51L9.3 41.6Q2.4 34.5 12.1 32.9L25 30.6Q34.7 29 39.3 20.3Z';

const INK = '#2b2250';
const LIP = '#8a3a2a';
const eye = (x, ry = 6, look = 0) => `<g transform="translate(${x} 53)"><ellipse rx="4.6" ry="${ry}" fill="${INK}"/><circle cx="${1.5 + look}" cy="-2.3" r="1.8" fill="#fff"/><circle cx="${-1.4 + look}" cy="2.1" r=".8" fill="#fff" opacity=".8"/></g>`;
const eyes = (ry, look) => `<g class="hl-look"><g class="hl-eyes">${eye(42, ry, look)}${eye(58, ry, look)}</g></g>`;
const line = (d, w = 2.2, color = LIP) => `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
/** A part of the face that moves by itself. */
const part = (name, body) => `<g class="hl-${name}">${body}</g>`;
const brows = (left, right) => part('brows', line(left, 2, '#a8601a') + line(right, 2, '#a8601a'));
const bigStar = (x) => `<path transform="translate(${x} 52.500)" d="M0-7.400L2.200-2.600 7.200-2.100 3.500 1.300 4.500 6.300 0 3.700-4.500 6.300-3.500 1.300-7.200-2.100-2.200-2.600Z" fill="#7c3aed" stroke="#fff" stroke-width="1.500" stroke-linejoin="round"/>`;
const heart = (x, y, k = 1) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 6.200C-8.500.600-7-6.200-3.200-6.200-1.300-6.200 0-4.200 0-3.200 0-4.200 1.300-6.200 3.200-6.200 7-6.200 8.500.600 0 6.200Z" fill="#e8396b"/>`;
const glint = (x, y, k, n) => `<path class="hl-glint hl-glint--${n}" d="M${x} ${y - k}L${x + k * 0.28} ${y - k * 0.28} ${x + k} ${y} ${x + k * 0.28} ${y + k * 0.28} ${x} ${y + k} ${x - k * 0.28} ${y + k * 0.28} ${x - k} ${y} ${x - k * 0.28} ${y - k * 0.28}Z" fill="#fff6c9"/>`;
const glints = glint(8, 14, 7, 1) + glint(93, 12, 8, 2) + glint(97, 62, 6, 3);
const openMouth = '<path d="M43.5 61.5Q50 63.4 56.5 61.5Q55.6 69.6 50 70.4Q44.4 69.6 43.500 61.5Z" fill="#7a2e2e"/><ellipse cx="50" cy="67.8" rx="3" ry="1.5" fill="#ff7b8a"/>';

const FACES = {
    // Pleased: it worked.
    smile: eyes() + part('mouth', line('M43.500 61.800Q50 69 56.500 61.800')),
    // Overjoyed: closed, laughing eyes and an open mouth.
    cheer: part('laugh', line('M37.400 54Q42 47.6 46.6 54', 2.8, INK) + line('M53.4 54Q58 47.6 62.6 54', 2.8, INK)) + part('mouth', openMouth) + glints,
    // Amazed: stars in her eyes.
    wow: brows('M36.500 41.500Q41 37.800 46 40', 'M63.500 41.500Q59 37.800 54 40') + part('big', bigStar(41.300)) + part('big', bigStar(58.700)) + part('mouth', openMouth) + glints,
    // Touched: hearts in her eyes, and one that floats away.
    love: part('big', heart(41.500, 53)) + part('big', heart(58.500, 53)) + part('mouth', line('M43.500 63Q50 69.500 56.500 63')) + part('heart', heart(84, 22, 1.150)),
    // Sorry: raised inner brows, a small unsure mouth and a drop of worry.
    sorry: brows('M36.500 45.500Q40 42.6 45 42.2', 'M63.5 45.5Q60 42.6 55 42.2') + eyes(5.6) + part('mouth', line('M45 65.600Q50 61.8 55 65.6'))
        + part('drop', '<path d="M74 37.5Q78.400 43.6 74 45.4Q69.6 43.6 74 37.5Z" fill="#7cc8f5"/><circle cx="72.9" cy="42.6" r="1" fill="#fff"/>'),
    // Alert: wide eyes and a little "oh".
    alert: brows('M37 43Q41 39.8 46 41.4', 'M63 43Q59 39.8 54 41.4') + eyes(6.6) + part('mouth', '<ellipse cx="50" cy="65.4" rx="2.7" ry="3.3" fill="#7a2e2e"/>'),
    // Telling a story: looks towards the words, and talks.
    tell: eyes(6, .5) + part('hush', line('M45 62.5Q50 66.8 55.5 61.8')) + part('talk', '<path d="M45.500 62Q50 63.200 55 61.600Q54.600 68.200 50.200 68.400Q46 68.200 45.500 62Z" fill="#7a2e2e"/>'),
    // A wink: this can be taken back. The right eye is open or closed, never both.
    wink: `<g class="hl-look"><g class="hl-eyes">${eye(42)}</g></g>${part('open', eye(58))}${part('shut', line('M53.4 54Q58 50 62.6 54', 2.8, INK))}${part('mouth', line('M44.5 62Q51 68 56 61.400'))}`
};
export const LUMI_FACES = Object.keys(FACES);

/** Lumi with one of LUMI_FACES. `id` keeps her gradients apart from another Lumi on the page. */
export function lumiHerald(face = 'smile', id = 'h') {
    return `<svg class="hl-lumi" viewBox="0 0 100 100" focusable="false" aria-hidden="true">
        <defs>
            <radialGradient id="hlb-${id}" cx=".4" cy=".32" r=".78"><stop offset="0" stop-color="#fffce8"/><stop offset=".42" stop-color="#ffe36e"/><stop offset=".82" stop-color="#ffb62f"/><stop offset="1" stop-color="#ec8c0c"/></radialGradient>
            <linearGradient id="hls-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe38a"/><stop offset="1" stop-color="#d97706"/></linearGradient>
        </defs>
        <path d="${STAR}" fill="url(#hlb-${id})" stroke="url(#hls-${id})" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M76.1 67.8L78 80.7Q79.4 90.5 70.6 86.1L58.8 80.3Q50 76 41.2 80.3L29.4 86.1Q25 88.300 22.900 86 30 85.5 41 77.4 50 71.5 60 76 69 80 71.500 76 74 72 76.100 67.8Z" fill="#e07f08" opacity=".34"/>
        <ellipse cx="37" cy="31" rx="12" ry="6.4" fill="#fff" opacity=".72" transform="rotate(-32 37 31)"/>
        <g class="hl-cheeks"><ellipse cx="34.8" cy="62" rx="5.4" ry="3.3" fill="#ff8fa3" opacity=".7"/><ellipse cx="65.2" cy="62" rx="5.4" ry="3.3" fill="#ff8fa3" opacity=".7"/></g>
        ${FACES[face] || FACES.smile}
    </svg>`;
}

const sign = (body) => `<svg class="hl-sign" viewBox="0 0 24 24" focusable="false" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

/** The little sign on Lumi's pearl, one per kind of news. */
export const HERALD_SIGNS = {
    success: sign('<path d="M5.500 12.600l4.300 4.300L18.500 7.600"/>'),
    error: sign('<path d="M12 5v8.200"/><circle cx="12" cy="18.600" r=".6" stroke-width="2.400"/>'),
    warning: sign('<path d="M6.200 16.500c1.300-1.500 1.300-3 1.300-5.300a4.500 4.500 0 0 1 9 0c0 2.300 0 3.800 1.300 5.300Z" fill="currentColor" stroke-width="1.800"/><path d="M10.800 19.700h2.400M12 4.400v1.200" stroke-width="2.400"/>'),
    info: sign('<path d="M5.500 19C7 11 11.500 5.500 19 5c-.300 6-3.800 10.500-10.500 10.800Z" fill="currentColor" stroke-width="1.600"/><path d="M5 19.500l5.500-6.500" stroke-width="2"/>'),
    praise: sign('<path d="M12 4.200l2.300 4.900 5.400.700-4 3.700 1 5.300L12 16.200l-4.700 2.600 1-5.300-4-3.700 5.400-.700Z" fill="currentColor" stroke-width="1.600"/>'),
    undo: sign('<path d="M8.500 5L4.800 8.800l3.700 3.700"/><path d="M5.200 8.800h8.300a5 5 0 0 1 0 10H9.500"/>')
};

export const HERALD_CLOSE = sign('<path d="M7 7l10 10M17 7L7 17"/>');
