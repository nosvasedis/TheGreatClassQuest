// ui/modals/greenhouseArt.mjs
// The painted parts of the Class Chronicle: seven lanterns (one for each way a child can be doing,
// see PROFILES in features/classGreenhouseCore.mjs) and the evening valley behind them.
// Every shape is light and shade, no outlines. Each lantern and the valley are one shared picture,
// drawn once by the browser, so a class of thirty stays light on a slow computer.
//
// A lantern is 100 x 136: the ring at the top (50, 5) is where it hangs from the rope, and the round
// glass leaves room for the child's face, centred at (50, 76).

const METAL = {
    gold: ['#fff0b0', '#f0b23c', '#a1601a'],
    sky: ['#d8efff', '#6fa9e6', '#345f9e'],
    violet: ['#e6d9ff', '#9a7fe0', '#533c9c'],
    rose: ['#ffd9ea', '#ea6fa6', '#99306a'],
    copper: ['#ffd9bd', '#d58251', '#87401f'],
    teal: ['#cff5ea', '#52b8a2', '#1f6f68'],
    silver: ['#f7f7ff', '#b9bfd6', '#6d7390']
};
// metal, light in the glass (centre, edge), how far the glow reaches, how strong it is
const LOOK = {
    bloom: { metal: 'gold', light: ['#fffbe0', '#ffca4a'], reach: 50, glow: 1 },
    reaching: { metal: 'sky', light: ['#fff6d2', '#ffc565'], reach: 43, glow: .7 },
    roots: { metal: 'violet', light: ['#fff1c4', '#e79a4a'], reach: 38, glow: .5 },
    wild: { metal: 'rose', light: ['#fff3d0', '#ff9a4f'], reach: 46, glow: .8 },
    tending: { metal: 'copper', light: ['#ffdca8', '#b06a45'], reach: 32, glow: .34 },
    steady: { metal: 'teal', light: ['#fff8d8', '#ffd26a'], reach: 42, glow: .68 },
    planted: { metal: 'silver', light: ['#f4f3ff', '#c3c2e4'], reach: 34, glow: .42 }
};

const star = (x, y, r, fill = '#fff3b4', o = 1) => `<path transform="translate(${x} ${y}) scale(${r})" d="M0-1C.14-.3.3-.14 1 0 .3.14.14.3 0 1-.14.3-.3.14-1 0-.3-.14-.14-.3 0-1z" fill="${fill}" opacity="${o}"/>`;
const spark = (d, w = 2.4, c = '#ffd76a') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

/** What makes each lantern its own: behind the body, and over it. */
const BEHIND = {
    bloom: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path transform="rotate(${a} 50 76)" d="M47.500 36Q50 26 50 19q0 7 2.500 17z" fill="#ffe9a0" opacity=".9"/>`).join(''),
    wild: spark('M22 50Q10 40 8 27') + spark('M78 50Q92 42 93 28') + spark('M20 98Q8 103 5 115', 2) + spark('M80 98Q92 104 95 116', 2) + spark('M30 38Q26 27 30 17', 2) + spark('M70 38Q75 28 71 17', 2),
    reaching: '', roots: '', tending: '', steady: '', planted: ''
};
const OVER = {
    bloom: star(18, 40, 7) + star(84, 46, 6) + star(80, 108, 5, '#fff'),
    // a small light climbs out of the chimney
    reaching: '<path d="M50 33C59 25 55 15 50 4 45 15 41 25 50 33z" fill="url(#cgl-flame)"/><path d="M50 32C54 27 53 21 50 15 47 21 46 27 50 32z" fill="#fff" opacity=".85"/>' + star(65, 15, 4.500) + star(35, 21, 3.600),
    // a shawl over the glass: the light leaks out below
    roots: '<path d="M17 73C16 46 32 35 50 35s34 11 33 38c-5 5-8 5-11 0-4 6-9 6-12-1-4 6-16 6-20 0-3 7-8 7-12 1-3 5-6 5-11 0z" fill="url(#cgl-shawl)"/><path d="M27 60C30 48 38 42 47 41" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".45"/>' + star(41, 52, 2.600, '#ffe9a6') + star(58, 49, 2.200, '#ffe9a6') + star(67, 59, 2.400, '#ffe9a6'),
    wild: star(7, 24, 5) + star(94, 25, 5.500) + star(30, 14, 3.600) + star(71, 14, 4) + star(4, 117, 4) + star(96, 118, 4),
    // a warm heart hangs under it: this one needs you
    tending: '<path d="M50 118v5" stroke="#87401f" stroke-width="2"/><path d="M50 135c-6-4-8.500-6.500-8.500-9.300a4.400 4.400 0 0 1 8.500-1.500 4.400 4.400 0 0 1 8.500 1.500c0 2.800-2.500 5.300-8.500 9.300z" fill="url(#cgl-heart)"/>',
    steady: '', planted: star(75, 45, 5, '#fff')
};

const stops = (list) => list.map((c, i) => `<stop offset="${i / (list.length - 1)}" stop-color="${c}"/>`).join('');

function lanternSvg(id) {
    const { metal, light, reach, glow } = LOOK[id];
    const m = METAL[metal];
    return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="408" viewBox="0 0 100 136"><defs>
        <linearGradient id="m" x1="0" y1="0" x2="1" y2=".35">${stops([m[1], m[0], m[1], m[2]])}</linearGradient>
        <linearGradient id="d" x1="0" y1="0" x2="1" y2="1">${stops([m[1], m[2]])}</linearGradient>
        <radialGradient id="g" cx=".5" cy=".52" r=".56">${stops([light[0], light[0], light[1]])}</radialGradient>
        <radialGradient id="h"><stop offset=".35" stop-color="${light[1]}" stop-opacity="${glow}"/><stop offset="1" stop-color="${light[1]}" stop-opacity="0"/></radialGradient>
        <linearGradient id="cgl-flame" x1="0" y1="0" x2="0" y2="1">${stops(['#ffb03b', '#ffe07a'])}</linearGradient>
        <linearGradient id="cgl-shawl" x1="0" y1="0" x2="1" y2="1">${stops(['#a995f0', '#6d54c4', '#3f2c8a'])}</linearGradient>
        <radialGradient id="cgl-heart" cx=".35" cy=".3" r=".8">${stops(['#ffc3cf', '#f0607f', '#b52a50'])}</radialGradient>
        </defs>
        <circle cx="50" cy="76" r="${reach}" fill="url(#h)"/>${BEHIND[id]}
        <circle cx="50" cy="8" r="5" fill="none" stroke="url(#d)" stroke-width="3"/>
        <path d="M46 13h8v8h-8z" fill="url(#d)"/>
        <path d="M50 17c4 0 6 3 9 7 5 6 13 8 19 15 2 2.500 0 5-3 5H25c-3 0-5-2.500-3-5 6-7 14-9 19-15 3-4 5-7 9-7z" fill="url(#m)"/>
        <path d="M31 37c5-5 12-7 16-14" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".6"/>
        <path d="M27 43h46c10 9 14 21 14 33s-4 24-14 33H27C17 100 13 88 13 76s4-24 14-33z" fill="url(#g)"/>
        <path d="M27 43h46c1.500 1.300 2.800 2.700 4 4.200H23c1.200-1.500 2.500-2.900 4-4.200z" fill="${m[2]}" opacity=".32"/>
        <path d="M27 43C17 52 13 64 13 76s4 24 14 33h5C23 99 20 88 20 76s3-23 12-33zM73 43c10 9 14 21 14 33s-4 24-14 33h-5c9-10 12-21 12-33s-3-23-12-33z" fill="url(#m)"/>
        <path d="M24.500 64c1.500-6 4-10 7.500-14" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
        <path d="M25 107h50c3 0 4 3 2 5-3 3-7 4-10 7H33c-3-3-7-4-10-7-2-2-1-5 2-5z" fill="url(#m)"/>
        <path d="M29 110.500h30" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".5"/>
        ${OVER[id]}</svg>`;
}

const pictures = new Map();
const picture = (key, draw) => {
    if (!pictures.has(key)) pictures.set(key, `data:image/svg+xml,${encodeURIComponent(draw().replace(/\n\s+/g, '').replace(/(\.\d)00\b/g, '$1'))}`);
    return pictures.get(key);
};

export const lanternArt = (profile = 'steady', extra = '') => {
    const id = LOOK[profile] ? profile : 'steady';
    return `<img class="cg-plant-art${extra ? ` ${extra}` : ''}" src="${picture(id, () => lanternSvg(id))}" alt="" draggable="false">`;
};

const tree = (x, y, s, c = '#3a3672') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0C-9-2-13-10-9-17-13-25-7-34 0-38 7-34 13-25 9-17 13-10 9-2 0 0z" fill="${c}"/>`;
const cottage = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-13-14h26v15h-26z" fill="#7d5f96"/><path d="M-17-13L0-29 17-13z" fill="#a4577a"/><path d="M0-29L17-13H6z" fill="#6f3565"/><path d="M-8-9h6v7h-6zM3-9h6v7H3z" fill="#ffd977"/></g>`;

function valleySvg() {
    const stars = [[60, 40, 2.500], [150, 92, 1.700], [232, 32, 2], [318, 76, 3], [404, 28, 1.800], [486, 66, 2.300], [560, 24, 1.700], [640, 82, 2.300], [842, 128, 2.200], [866, 36, 2.800], [96, 148, 1.500], [374, 134, 1.500], [596, 142, 1.600]]
        .map(([x, y, r]) => star(x, y, r * 1.6, '#fff6d8', .85)).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="720" viewBox="0 0 900 540" preserveAspectRatio="xMidYMax slice"><defs>
        <linearGradient id="s" x1="0" y1="0" x2="0" y2="1">${stops(['#2b2a6b', '#4f4596', '#8c66b4', '#e299ab', '#ffcf9c'])}</linearGradient>
        <radialGradient id="mo" cx=".36" cy=".3" r=".75">${stops(['#fffdf0', '#ffe9ad', '#f3c069'])}</radialGradient>
        <radialGradient id="ha">${'<stop offset=".2" stop-color="#fff0c0" stop-opacity=".55"/><stop offset="1" stop-color="#fff0c0" stop-opacity="0"/>'}</radialGradient>
        <linearGradient id="a" x1="0" y1="0" x2="0" y2="1">${stops(['#a877ae', '#7b5aa3'])}</linearGradient>
        <linearGradient id="b" x1="0" y1="0" x2="0" y2="1">${stops(['#6f58a4', '#4a3f87'])}</linearGradient>
        <linearGradient id="c" x1="0" y1="0" x2="0" y2="1">${stops(['#4b4488', '#292759'])}</linearGradient></defs>
        <path d="M0 0h900v540H0z" fill="url(#s)"/>${stars}
        <circle cx="752" cy="84" r="120" fill="url(#ha)"/><circle cx="752" cy="84" r="34" fill="url(#mo)"/><circle cx="742" cy="78" r="5" fill="#e9b765" opacity=".45"/><circle cx="762" cy="94" r="7" fill="#e9b765" opacity=".35"/>
        <path d="M0 372Q110 292 214 350T430 322 640 346 900 300V540H0z" fill="url(#a)"/>
        <path d="M0 428Q160 366 330 418T620 398 900 410V540H0z" fill="url(#b)"/>
        ${cottage(196, 412, .8)}${cottage(232, 416, 1)}${cottage(272, 418, .75)}${cottage(664, 408, .9)}${cottage(702, 408, .7)}
        ${tree(160, 414, .7)}${tree(304, 422, .8)}${tree(634, 410, .75)}${tree(736, 410, .9)}${tree(760, 412, .65)}
        <path d="M0 486Q220 430 450 478T900 462V540H0z" fill="url(#c)"/>
        ${tree(48, 482, 1.500, '#252454')}${tree(84, 480, 1.100, '#2c2a60')}${tree(842, 474, 1.600, '#252454')}${tree(806, 476, 1.100, '#2c2a60')}
    </svg>`;
}

/** Behind the lanterns: dusk over the storybook valley, the moon up, lights in the cottage windows. */
export const eveningValley = () => `<img class="cg-glass" src="${picture('valley', valleySvg)}" alt="" draggable="false">`;
