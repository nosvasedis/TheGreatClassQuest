/**
 * Quest World art: everything that moves on the land, and where it stands.
 *
 * The land itself is drawn in code (land/*: a 3D model of the realm painted
 * once per season and light, kept by worldPainter.js); so are the clouds, the
 * islets, the sails and the sky's visitors, which arrive as pictures for
 * `<img data-qw-prop="…">` (worldPainter.js#dressProps). This module is pure
 * data: where the small living pieces sit, in world units (1600 × 900,
 * worldGeometry.mjs). The spots on buildings are the model's own anchors
 * (land/landPlan.mjs#landAnchors; tests/quest-world-art.test.mjs keeps them in step).
 */

import { PORTAL, lanternPositions, REALM_LANDMARKS } from './worldGeometry.mjs';

export const WORLD_SEED = 20261013;
/** Bump when the land or its light changes, so devices paint it afresh. */
export const ART_VERSION = 20;

/** A piece drawn in code, to be dressed once its picture is ready. */
export const propImg = (name, attrs = '') => `<img data-qw-prop="${name}" alt="" draggable="false" decoding="async"${attrs}>`;
export const CLOUD_PROPS = Object.freeze(['cloud-0', 'cloud-1', 'cloud-2', 'cloud-3']);

export const SEASONS = Object.freeze(['spring', 'summer', 'autumn', 'winter']);

/** Two floating islets that bob beside the Portal's isle. */
const ISLET_BOXES = Object.freeze([
    { x: 1222, y: 132, w: 62, h: 93 },
    { x: 1506, y: 222, w: 58, h: 87 }
]);

/**
 * The village windmills' sails, turning on the model's hubs. `plane` is how the
 * wheel is seen from the map's viewpoint (a 2D matrix: turned a little, tipped a little).
 */
export const WINDMILLS = Object.freeze([
    Object.freeze({ x: 284.2, y: 523.1, size: 132, rest: 26, plane: Object.freeze([0.995, -0.045, 0, 0.89]) }),
    Object.freeze({ x: 106.5, y: 751.4, size: 156, rest: 8, plane: Object.freeze([0.814, -0.264, 0, 0.89]) })
]);

// Tower tops that fly a banner: the Golden Citadel and the castle on Silver Peaks.
export const BANNERS = Object.freeze([
    [1172.6, 181.7, 'gold', 'gold-spire'], [1096.4, 386.2, 'crimson', 'gold-sw'], [1044.8, 295.6, 'gold', 'gold-nw'], [1290.8, 354.8, 'crimson', 'gold-se'],
    [1261.2, 401.4, 'gold', 'gold-gate'], [1223.7, 268.9, 'crimson', 'gold-ne'],
    [642.1, 25.9, 'silver', 'silver-keep'], [587.6, 120.5, 'azure', 'silver-west'], [678.6, 121.3, 'azure', 'silver-east']
]);
const BANNER_COLOURS = { gold: ['#f6c343', '#b9771a'], crimson: ['#d8433b', '#8e1f26'], silver: ['#f2f6ff', '#8aa3c9'], azure: ['#3f7fd8', '#1d4690'] };
const BANNER = (kind) => {
    const [cloth, edge] = BANNER_COLOURS[kind];
    return `<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M1.6 27 V1.5" stroke="#5b3b1f" stroke-width="1.4" stroke-linecap="round"/><circle cx="1.6" cy="1.4" r="1.2" fill="#f3d27a"/></svg>`
        + `<span class="tq-sp__cloth"><svg viewBox="0 0 22 12" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 H22 L16 6 L22 12 H0 Z" fill="${cloth}" stroke="${edge}" stroke-width="1"/></svg></span>`;
};

// Where the lake is wide and calm enough for a fish to leap and rings to spread.
const RIPPLES = Object.freeze([[881, 851], [985, 782], [1050, 826], [930, 870]]);
const FISH = Object.freeze([[910, 812], [1040, 790]]);
// The swans' water: clear of the moored boats and of every month's own (land/monthProps.mjs).
const SWANS = Object.freeze([
    { prop: 'swan', x: 846, y: 816, w: 210, h: 44, delay: -8 },
    { prop: 'swan', x: 806, y: 830, w: 210, h: 44, delay: -10 },
    { prop: 'cygnet', x: 784, y: 834, w: 210, h: 38, delay: -11 },
    { prop: 'cygnet', x: 764, y: 840, w: 210, h: 38, delay: -12 }
]);
// Meadows and gardens where butterflies wander on a fair day.
const MEADOWS = Object.freeze([[706, 756], [1120, 690], [520, 742]]);

const BUTTERFLY = (a, b) => `<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M10 8 C6 0 0 1 1 6 C2 9 7 9 10 8 Z M10 8 C7 10 3 14 5 15 C8 16 9 12 10 8 Z" fill="${a}" stroke="${b}" stroke-width="0.6"/><path d="M10 8 C14 0 20 1 19 6 C18 9 13 9 10 8 Z M10 8 C13 10 17 14 15 15 C12 16 11 12 10 8 Z" fill="${a}" stroke="${b}" stroke-width="0.6"/><path d="M10 4 V13" stroke="#3a2614" stroke-width="1.2" stroke-linecap="round"/></svg>`;

// A soft pool of each realm's colour over its land (shown once the realm is reached).
const AURAS = Object.freeze([
    { realm: 'bronze', x: 300, y: 640, w: 640, h: 420 },
    { realm: 'silver', x: 620, y: 230, w: 520, h: 420 },
    { realm: 'gold', x: 1150, y: 400, w: 520, h: 520 },
    { realm: 'crystal', x: 1400, y: 220, w: 420, h: 420 }
]);

// Chimney tops in the village, where the smoke rises from.
export const CHIMNEYS = Object.freeze([[149, 547], [194, 495], [420, 497], [506, 538], [411, 722]]);

// Bright water, spread over the lake, the river and the stream .
export const WATER_GLINTS = Object.freeze([
    [881, 851], [985, 782], [683, 858], [1099, 810], [930, 791], [463, 799], [764, 850], [951, 639],
    [1005, 836], [928, 573], [1027, 690], [1155, 850], [776, 883], [300, 759], [637, 890], [1000, 720],
    [717, 888], [946, 880], [993, 898], [1065, 884], [614, 850], [1040, 790]
].map((point) => Object.freeze(point)));

// Where the light catches the amethyst crystals of the Portal's isle.
const CRYSTAL_GLINTS = Object.freeze([[1336, 76], [1470, 52], [1496, 128], [1352, 236], [1452, 250], [1244, 182], [1498, 286]]);

// The floating stair, step by step from its foot to the isle (lights run up it).
export const STAIR_STEPS = Object.freeze([
    [1368, 509], [1381, 480], [1389, 449], [1392, 417], [1386, 386], [1370, 358], [1350, 334],
    [1330, 309], [1315, 280], [1310, 249], [1317, 218], [1338, 194], [1361, 172]
].map((point) => Object.freeze(point)));

const SPARKLE = (colour) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0 L11.6 8.4 L20 10 L11.6 11.6 L10 20 L8.4 11.6 L0 10 L8.4 8.4 Z" fill="${colour}"/></svg>`;
// Bats flitting round the citadel spires at night.
const BAT = '<svg viewBox="0 0 30 12" aria-hidden="true"><path d="M15 5 Q12 1 8 3 Q5 0 1 4 Q5 4 6 8 Q9 5 12 8 Q13 6 15 7 Q17 6 18 8 Q21 5 24 8 Q25 4 29 4 Q25 0 22 3 Q18 1 15 5 Z" fill="#20172a"/></svg>';

const spans = (count) => Array.from({ length: count }, () => '<span></span>').join('');

/**
 * Every moving piece in the world, in world units, with the tier it needs.
 * Lite pieces come first so the lite cap keeps the important ones. The sky
 * (clouds, rain, sun and moon) is not here: it follows the live weather.
 */
export function buildWorldSprites() {
    const sprites = [];
    // Everything runs on every machine except the few big, costly layers marked full.
    const push = (sprite) => sprites.push({ slot: 'mid', tier: 'lite', ...sprite });

    // Each reached realm glows softly in its own colour, so the land reads as four realms.
    AURAS.forEach(({ realm, x, y, w, h }, i) => {
        push({ id: `aura-${realm}`, kind: 'aura', slot: 'mid', x: x - w / 2, y: y - h / 2, w, h, delay: -i * 2.3, html: '<span></span>' });
    });

    // The windmills turn first: a mill without sails would look broken.
    WINDMILLS.forEach((mill, i) => {
        const half = mill.size / 2;
        const plane = mill.plane ? ` style="transform:matrix(${mill.plane.join(',')},0,0)"` : '';
        push({ id: `sails-${i}`, kind: 'sails', tier: 'lite', x: mill.x - half, y: mill.y - half, w: mill.size, h: mill.size, delay: -i * 3.7,
            html: `<span class="tq-sp__plane"${plane}><span class="tq-sp__spin">${propImg('sails', ` style="transform:rotate(${mill.rest}deg)"`)}</span></span>` });
    });

    // The islets drift in the sky and the great waterfall falls (the Portal's
    // vortex turns in the map's own Portal button, features/worldMap.js).
    ISLET_BOXES.forEach((box, i) => {
        push({ id: `islet-${i}`, kind: 'islet', slot: 'back', tier: 'lite', ...box, delay: -i * 2.6,
            html: propImg(`islet-${i}`) });
    });
    push({ id: 'fall-great', kind: 'fall', tier: 'lite', x: 920, y: 360, w: 56, h: 116, html: '<span class="tq-sp__mask"><span class="tq-sp__flow"></span></span><span class="tq-sp__foam"></span><span class="tq-sp__spray"></span>' });
    WATER_GLINTS.slice(0, 6).forEach(([x, y], i) => {
        push({ id: `glint-${i}`, kind: 'glint', tier: 'lite', x: x - 8, y: y - 8, w: 16, h: 16, html: SPARKLE('#ffffff'), delay: -i * 0.53 });
    });
    CRYSTAL_GLINTS.slice(0, 3).forEach(([x, y], i) => {
        push({ id: `crystal-${i}`, kind: 'glint', tier: 'lite', x: x - 9, y: y - 9, w: 18, h: 18, html: SPARKLE(i % 2 ? '#c8f6ff' : '#f2d2ff'), delay: -i * 0.9 });
    });

    // Full: the rest of the life on the painting.
    push({ id: 'portal-rays', kind: 'portal-rays', x: PORTAL.x - 150, y: PORTAL.y - 150, w: 300, h: 300, html: '<span></span>' });
    push({ id: 'portal-motes', kind: 'motes', x: PORTAL.x - 100, y: PORTAL.y - 60, w: 200, h: 240, html: spans(6) });
    push({ id: 'stair', kind: 'stair', x: 1290, y: 160, w: 120, h: 380,
        html: STAIR_STEPS.map(([x, y], i) => `<span style="left:${(((x - 1290) / 120) * 100).toFixed(1)}%;top:${(((y - 160) / 380) * 100).toFixed(1)}%;--i:${i}"></span>`).join('') });
    CHIMNEYS.forEach(([x, y], i) => {
        push({ id: `smoke-${i}`, kind: 'smoke', x: x - 12, y: y - 58, w: 24, h: 60, html: spans(3), delay: -i * 1.3 });
    });
    push({ id: 'fountain', kind: 'fountain', x: 1263, y: 508, w: 20, h: 22, html: spans(3) });
    WATER_GLINTS.slice(6).forEach(([x, y], i) => {
        push({ id: `glint-${i + 6}`, kind: 'glint', tier: 'full', x: x - 7, y: y - 7, w: 14, h: 14, html: SPARKLE('#ffffff'), delay: -(i + 6) * 0.47 });
    });
    CRYSTAL_GLINTS.slice(3).forEach(([x, y], i) => {
        push({ id: `crystal-${i + 3}`, kind: 'glint', tier: 'full', x: x - 8, y: y - 8, w: 16, h: 16, html: SPARKLE(i % 2 ? '#c8f6ff' : '#f2d2ff'), delay: -(i + 3) * 0.7 });
    });
    push({ id: 'sunbeams', kind: 'sunbeams', tier: 'full', slot: 'mid', x: 0, y: 0, w: 1600, h: 900, html: spans(4) });
    // Wild geese cross in their arrow by day (one wing beat in two pictures, like the dragon).
    push({ id: 'geese', kind: 'geese', x: 0, y: 96, w: 1600, h: 130,
        html: `<span class="tq-sp__skein"><span class="tq-sp__frame">${propImg('geese-up')}</span><span class="tq-sp__frame">${propImg('geese-down')}</span></span>` });
    // A pair of swans on the lake all year; in spring and summer their young swim behind.
    SWANS.forEach(({ prop, ...swan }, i) => {
        push({ id: `swan-${i}`, kind: prop, ...swan, html: `<span class="tq-sp__swim"><span class="tq-sp__wake"></span><span class="tq-sp__float">${propImg(prop)}</span></span>` });
    });
    // After dusk paper lanterns rise from the village green and drift away over the forest.
    push({ id: 'lanterns', kind: 'lanterns', x: 210, y: 150, w: 300, h: 500, html: Array.from({ length: 7 }, (_, i) => `<span style="--i:${i}"><b>${propImg('lantern')}</b></span>`).join('') });
    push({ id: 'fireflies', kind: 'fireflies', x: 40, y: 480, w: 1000, h: 380, html: spans(10) });

    // Banners on the citadel spires and the mountain castle, streaming with the wind.
    BANNERS.forEach(([x, y, kind], i) => {
        push({ id: `banner-${i}`, kind: 'banner', x: x - 1.6, y: y - 25, w: 22, h: 26, delay: -i * 0.37, html: BANNER(kind) });
    });
    // The season in the air: falling leaves, blossom, summer seeds or winter sparkles.
    push({ id: 'drift', kind: 'drift', x: 0, y: 140, w: 1600, h: 760, html: spans(9) });
    // Rings on the lake, now and then a leaping fish, a little rainbow in the waterfall's spray.
    RIPPLES.forEach(([x, y], i) => {
        push({ id: `ripple-${i}`, kind: 'ripple', x: x - 16, y: y - 6, w: 32, h: 12, delay: -i * 1.9, html: spans(2) });
    });
    FISH.forEach(([x, y], i) => {
        push({ id: `fish-${i}`, kind: 'fish', x: x - 20, y: y - 22, w: 40, h: 28, delay: -i * 6.5, flip: i % 2 === 1,
            html: `<span class="tq-sp__leap">${propImg('fish')}</span><span class="tq-sp__splash"></span><span class="tq-sp__splash"></span>` });
    });
    push({ id: 'fall-rainbow', kind: 'fall-rainbow', x: 912, y: 438, w: 78, h: 44, html: '<span></span>' });
    // Butterflies in the meadows by day, and an eagle circling the castle on Silver Peaks.
    MEADOWS.forEach(([x, y], i) => {
        const [a, b] = [['#ffb547', '#8a4a10'], ['#8fd3ff', '#2d5f8a'], ['#ffd9f2', '#a0507a']][i % 3];
        push({ id: `butterfly-${i}`, kind: 'butterfly', x: x - 40, y: y - 26, w: 80, h: 52, delay: -i * 4.1,
            html: `<span class="tq-sp__wander"><span class="tq-sp__wings">${BUTTERFLY(a, b)}</span></span>` });
    });
    push({ id: 'eagle', kind: 'eagle', slot: 'back', x: 520, y: 14, w: 230, h: 70,
        html: `<span class="tq-sp__orbit"><span class="tq-sp__soar">${propImg('eagle')}</span></span>` });

    // The sky's visitors: a dragon crossing now and then, a balloon on calm fair
    // days, a kite when the wind is up; bats round the spires and the northern
    // lights over the Crystal Realm at night (quest_world.css picks by the sky).
    push({ id: 'dragon', kind: 'dragon', slot: 'back', x: 0, y: 36, w: 1600, h: 150,
        html: `<span class="tq-sp__glide"><span class="tq-sp__bob"><span class="tq-sp__frame">${propImg('dragon-up')}</span><span class="tq-sp__frame">${propImg('dragon-down')}</span></span></span>` });
    // Balloon and kite fly in front of the forest: 'back' would hide them behind the mountains.
    push({ id: 'balloon', kind: 'balloon', x: 30, y: 150, w: 720, h: 200,
        html: `<span class="tq-sp__drift-x"><span class="tq-sp__bob">${propImg('balloon')}</span></span>` });
    push({ id: 'kite', kind: 'kite', x: 205, y: 290, w: 70, h: 220, html: `<span class="tq-sp__string"></span><span class="tq-sp__sway">${propImg('kite')}</span>` });
    push({ id: 'bats', kind: 'bats', x: 1010, y: 120, w: 300, h: 170,
        html: [0, 1, 2].map((i) => `<span class="tq-sp__bat" style="--i:${i}"><span class="tq-sp__flit">${BAT}</span></span>`).join('') });
    push({ id: 'aurora', kind: 'aurora', slot: 'back', x: 1120, y: -20, w: 480, h: 260, html: spans(3) });

    return [...sprites.filter((sprite) => sprite.tier === 'lite'), ...sprites.filter((sprite) => sprite.tier !== 'lite')];
}

/**
 * Clouds that lie over a realm nobody has reached yet, made of the sky's own
 * clouds. Each puff is [x, y, width, cloud] as shares of the box (the cloud is
 * which of CLOUD_PROPS); they part sideways when the realm wakes.
 */
export const REALM_MISTS = Object.freeze([
    { realm: 'silver', x: 380, y: 40, w: 560, h: 440, blobs: [[0.2, 0.46, 0.38, 0], [0.5, 0.2, 0.4, 1], [0.8, 0.42, 0.36, 2], [0.36, 0.76, 0.36, 3], [0.66, 0.74, 0.4, 0]] },
    { realm: 'gold', x: 990, y: 170, w: 360, h: 430, blobs: [[0.32, 0.22, 0.5, 2], [0.72, 0.3, 0.46, 1], [0.4, 0.62, 0.62, 0], [0.76, 0.8, 0.46, 3]] },
    { realm: 'crystal', x: 1210, y: 0, w: 360, h: 540, blobs: [[0.4, 0.16, 0.56, 1], [0.78, 0.28, 0.42, 2], [0.36, 0.5, 0.5, 0], [0.62, 0.78, 0.5, 3]] }
].map((mist) => Object.freeze(mist)));

/** Everything the scene needs for a season. */
export function buildWorldArt(seed = WORLD_SEED, season = 'autumn') {
    return {
        season: SEASONS.includes(season) ? season : 'autumn',
        version: ART_VERSION,
        seed,
        sprites: buildWorldSprites(),
        landmarks: REALM_LANDMARKS,
        lanterns: lanternPositions(),
        mists: REALM_MISTS
    };
}
