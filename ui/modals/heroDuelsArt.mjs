// ui/modals/heroDuelsArt.mjs — the pictures and small signs of Hero Duels (the projector and the Wand).
// The isles, the castle, crown, swords and laurel are sculpted offline (tools/duel-art/) and packed in
// assets/hero-duels/. Pure: strings only, no DOM.

const ISLES = {
    fox: new URL('../../assets/hero-duels/isle-fox.webp', import.meta.url).href,
    dolphin: new URL('../../assets/hero-duels/isle-dolphin.webp', import.meta.url).href,
    turtle: new URL('../../assets/hero-duels/isle-turtle.webp', import.meta.url).href,
    bee: new URL('../../assets/hero-duels/isle-bee.webp', import.meta.url).href,
    unicorn: new URL('../../assets/hero-duels/isle-unicorn.webp', import.meta.url).href,
    ladybird: new URL('../../assets/hero-duels/isle-ladybird.webp', import.meta.url).href,
    pearl: new URL('../../assets/hero-duels/isle-pearl.webp', import.meta.url).href
};
export const DUEL_ART = Object.freeze({
    castle: new URL('../../assets/hero-duels/castle.webp', import.meta.url).href,
    grove: new URL('../../assets/hero-duels/grove.webp', import.meta.url).href,
    crown: new URL('../../assets/hero-duels/crown.webp', import.meta.url).href,
    laurel: new URL('../../assets/hero-duels/laurel.webp', import.meta.url).href,
    star: new URL('../../assets/hero-duels/star.webp', import.meta.url).href,
    swordA: new URL('../../assets/hero-duels/sword-a.webp', import.meta.url).href,
    swordB: new URL('../../assets/hero-duels/sword-b.webp', import.meta.url).href
});
const CLOUDS = [
    new URL('../../assets/home-village/cloud-0.avif', import.meta.url).href,
    new URL('../../assets/home-village/cloud-1.avif', import.meta.url).href,
    new URL('../../assets/home-village/cloud-2.avif', import.meta.url).href,
    new URL('../../assets/home-village/cloud-3.avif', import.meta.url).href
];

/** The isle dressed in a team banner's silk (features/teamMakerCore.mjs keys), or a pearl one nobody has claimed. */
export const isleSrc = (key) => ISLES[key] || ISLES.pearl;
export const artImg = (name, cls = '') => `<img class="${cls}" src="${DUEL_ART[name]}" alt="" draggable="false" decoding="async">`;
export const isleImg = (key, cls = '') => `<img class="${cls}" src="${isleSrc(key)}" alt="" draggable="false" decoding="async">`;
export const cloudImg = (i, cls = '', style = '') => `<img class="${cls}" src="${CLOUDS[i % 4]}" alt="" draggable="false" decoding="async"${style ? ` style="${style}"` : ''}>`;
/** What must be in memory before the sky opens, so no piece pops in late. */
export const skyPictures = (keys) => [...CLOUDS, DUEL_ART.castle, DUEL_ART.grove, ISLES.pearl, ...keys.map(isleSrc)];

/** Two crossed swords. */
export const SWORDS_HTML = `<span class="hd-swords" aria-hidden="true">${artImg('swordA')}${artImg('swordB')}</span>`;
export const CROWN_HTML = `<img class="hd-crownpic" src="${DUEL_ART.crown}" alt="" draggable="false" decoding="async">`;

// Small signs for the buttons: rounded strokes in the button's own ink, with a lighter fill.
const SIGNS = {
    close: '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>',
    music: '<path d="M9.300 17.200V6.300l9.400-2v10.900"/><circle class="f" cx="6.700" cy="17.300" r="2.700"/><circle class="f" cx="16.100" cy="15.300" r="2.700"/>',
    mute: '<path d="M9.300 17.200V6.300l9.400-2v10.900M3.500 3.500l17 17"/><circle class="f" cx="6.700" cy="17.300" r="2.700"/>',
    undo: '<path d="M8.500 5L4.300 9.300l4.200 4.200M4.800 9.300h8.700a5 5 0 010 10H9.500"/>',
    rules: '<path d="M7 3.800h11v13.400a3 3 0 01-3 3H6.500a2.700 2.700 0 01-2.700-2.700v-1.300h8.400v1.700"/><path d="M7 16V3.800M10.300 8h4.800M10.300 11.800h4.800"/>',
    finish: '<path d="M6 21V3.500"/><path class="f" d="M6 4.500c4-2 7.500 2 13 0l-2.500 4.300L19 13c-5.500 2-9-2-13 0z"/>',
    dice: '<rect class="f" x="4.300" y="4.300" width="15.400" height="15.400" rx="4"/><path d="M8.800 8.800h.01M15.200 8.800h.01M12 12h.01M8.800 15.200h.01M15.200 15.200h.01" stroke-width="2.800"/>',
    clear: '<path d="M5 7.500h14M9.500 7V4.500h5V7M7 7.500l.8 12h8.400l.8-12M10.300 11v5M13.700 11v5"/>',
    pen: '<path class="f" d="M4.500 19.500l1-4.500L16 4.500 19.500 8 9 18.500z"/><path d="M13.500 7l3.500 3.500"/>',
    heroes: '<circle class="f" cx="9" cy="8" r="3.600"/><path class="f" d="M2.800 19.500c0-8 12.400-8 12.400 0z"/><path d="M15.200 5a3.500 3.500 0 010 6.300M17.800 14c2.400.9 3.500 2.700 3.500 5.500"/>',
    shuffle: '<path d="M3.500 7.500h3.200c5.300 0 5.300 9 10.600 9h3M3.500 16.500h3.200c1.600 0 2.700-.9 3.500-2M13.600 9.500c.9-1.200 2-2 3.700-2h3M17.800 4.700l2.900 2.800-2.900 2.800M17.800 13.700l2.900 2.800-2.900 2.800"/>',
    back: '<path d="M10.500 5.500L4 12l6.500 6.500M4.500 12H20"/>',
    again: '<path d="M19.500 12a7.500 7.500 0 11-2.300-5.400M19.800 3.500v4.300h-4.300"/>',
    done: '<path d="M4.500 12.800l5 5L19.500 7"/>',
    stop: '<circle cx="12" cy="12" r="8.300"/><path d="M6.300 6.300l11.400 11.400"/>',
    bolt: '<path class="f" d="M13.500 2.800L5 13.500h6l-1 7.700 8.500-10.700h-6z"/>',
    flag: '<path d="M6 21V4"/><path class="f" d="M6 4.800h12l-3 4 3 4H6"/>',
    podium: '<path class="f" d="M9 8h6v12.500H9zM3 12.500h6v8H3zM15 14.500h6v6h-6z"/>',
    crown: '<path class="f" d="M4 8l4.300 4L12 5l3.700 7L20 8l-1.500 10.500h-13z"/>',
    away: '<path class="f" d="M19.500 14.500A8 8 0 019.500 4.500a8 8 0 1010 10z"/>'
};
export const sign = (name) => `<svg class="hd-sign" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${SIGNS[name] || ''}</svg>`;

/** The sky behind the game: light, far isles, the castle and slow clouds. Each layer moves a little differently with the view. */
export function skyHtml() {
    return `
        <div class="hd-sky__day"></div>
        <div class="hd-sky__dusk"><i></i></div>
        <div class="hd-sky__rays"></div>
        <div class="hd-layer hd-layer--far">
            ${cloudImg(2, 'hd-cloud', 'left:2%;top:19%;width:21%;--t:74s')}
            ${cloudImg(3, 'hd-cloud', 'left:76%;top:13%;width:19%;--t:88s;--d:-30s')}
            <span class="hd-far" style="left:17%;top:36%;width:7%;--t:11s">${artImg('grove')}</span>
            <span class="hd-far" style="left:77%;top:31%;width:5.6%;--t:13s;--d:-5s">${artImg('grove')}</span>
        </div>
        <div class="hd-layer hd-layer--castle"><span class="hd-far hd-castle" style="--t:14s">${artImg('castle')}</span></div>
        <div class="hd-layer hd-layer--mid">
            ${cloudImg(0, 'hd-cloud', 'left:32%;top:62%;width:36%;--t:66s;--d:-20s')}
            ${cloudImg(1, 'hd-cloud', 'left:-7%;top:63%;width:38%;--t:80s')}
            ${cloudImg(2, 'hd-cloud', 'left:68%;top:61%;width:39%;--t:72s;--d:-44s')}
        </div>
        <div class="hd-birds"><i></i><i></i><i></i></div>`;
}

/** The nearest clouds, in front of the isles' feet. */
export const nearCloudsHtml = () => `<div class="hd-near" aria-hidden="true">${[[0, -10, 44], [2, 18, 40], [1, 40, 46], [3, 70, 44]]
    .map(([i, left, width], k) => cloudImg(i, 'hd-cloud', `left:${left}%;width:${width}%;--t:${52 + k * 9}s;--d:${-k * 13}s`)).join('')}</div>`;
