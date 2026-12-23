/**
 * Quest World geometry: the one road through the four realms, where the
 * landmarks stand, the lanterns along the road, and which realms are awake.
 * Pure (no DOM): the art (worldArt.mjs), the scene (worldScene.js) and the
 * party tokens (features/worldMap.js) all read the same numbers from here.
 *
 * The world is drawn in a 1600 × 900 box (16:9, like the map frame).
 */

import { QUEST_MAP_ZONES } from '../questMapZones.mjs';
import { resolveDayPart, defaultSolarTimes } from '../../utils/dayPart.mjs';
import { getSeasonInfo } from '../../ui/wallpaperDeck.mjs';

export const WORLD_W = 1600;
export const WORLD_H = 900;

/** Side step between parties sharing a stretch of road, in world units. */
export const TOKEN_LANE_GAP = 96;
/** Tokens never sit closer than this to the edge of the world. */
export const TOKEN_EDGE_MARGIN = 58;

// Everything the class must see (the road, the crests, the parties) stays this
// far inside the world, so the diorama tilt and the frame never clip it.
export const SAFE_MARGIN = 70;

// The road, as the points it passes through (a smooth curve is drawn through them),
// drawn into the land (features/questWorld/land/landform.mjs): from the wooden bridge
// by the meadow village, past the cottages, up through the forest and the snowy
// switchbacks to the white fortress gate, down the far flank to the arched stone
// bridge by the waterfall, through the citadel's market square, down and round through
// the lantern wood, back up to the citadel's far terrace, and up the floating stair of
// light to the Portal on the crystal isle.
export const ROUTE_POINTS = Object.freeze([
    [230, 748], [262, 728], [292, 707], [335, 698], [390, 702], [440, 721],
    [500, 737], [552, 735], [600, 718], [640, 694], [624, 640], [613, 590],
    [604, 540], [592, 486], [568, 446], [525, 410], [476, 362], [449, 318],
    [456, 289], [490, 273], [552, 264], [612, 254], [655, 234], [668, 210],
    [655, 188], // 24 · the mountain gate (Silver Peaks, 30%)
    [686, 197], [720, 220], [750, 250], [774, 290], [791, 331], [810, 373],
    [829, 420], [846, 456], [862, 486], [884, 505], [912, 500], [942, 503],
    [975, 516], [1012, 535], [1060, 553], [1100, 576], [1142, 596],
    [1192, 592], // 42 · the citadel market (Golden Citadel, 60%)
    [1240, 600], [1278, 622], [1290, 650], [1268, 669], [1239, 683], [1231, 701], [1260, 715], [1312, 719],
    [1364, 715], [1412, 704], [1454, 688], [1480, 676], [1482, 642], [1460, 612], [1424, 586], [1388, 558],
    [1358, 522], // 59 · the foot of the stair of light (Crystal Realm, 85%)
    [1379, 486], [1391, 436], [1390, 398], [1372, 361], [1347, 330], [1323, 298],
    [1311, 262], [1312, 229], [1330, 203], [1354, 180],
    [1372, 160] // 70 · the Portal (100%)
].map((point) => Object.freeze(point)));

/** Where each realm's stretch of road begins, by point index. */
export const REALM_BREAKS = Object.freeze([
    { id: 'bronze', index: 0, progress: 0 },
    { id: 'silver', index: 24, progress: 30 },
    { id: 'gold', index: 42, progress: 60 },
    { id: 'crystal', index: 59, progress: 85 }
]);
export const ROUTE_END_INDEX = ROUTE_POINTS.length - 1;

/** The Portal's ring: the painted arch and the spinning vortex share these numbers. */
export const PORTAL = Object.freeze({ x: 1404, y: 113, r: 30 });

/**
 * The places on the map that answer a hover or a click: each realm's own
 * landmark (the village and its windmill, the mountain gate, the citadel, the
 * floating isle under the Portal). Ellipses in world units; `zone` is what the
 * Realm Overview opens with. The Portal itself is its own place (the ring).
 */
export const REALM_PLACES = Object.freeze([
    { id: 'bronze', zone: 'bronze', progress: 0, x: 300, y: 610, rx: 200, ry: 104, label: 'Bronze Meadows', kind: 'The village and its windmills' },
    { id: 'silver', zone: 'silver', progress: 30, x: 614, y: 140, rx: 92, ry: 64, label: 'Silver Peaks', kind: 'The mountain gate' },
    { id: 'gold', zone: 'gold', progress: 60, x: 1158, y: 380, rx: 150, ry: 160, label: 'Golden Citadel', kind: 'The citadel' },
    { id: 'crystal', zone: 'diamond', progress: 85, x: 1410, y: 222, rx: 100, ry: 66, label: 'Crystal Realm', kind: 'The floating isles' }
].map((place) => Object.freeze(place)));

/** Landmarks the scene hangs things on (the leader's pennant, realm bursts). */
// Each is where a flagpole stands: the village green, the fortress's east
// tower, the tip of the citadel's great spire and the edge of the Portal's isle.
export const REALM_LANDMARKS = Object.freeze({
    bronze: { x: 252, y: 640, label: 'Bronze Meadows' },
    silver: { x: 690, y: 104, label: 'Silver Peaks' },
    gold: { x: 1150, y: 196, label: 'Golden Citadel' },
    crystal: { x: 1334, y: 152, label: 'Crystal Realm' }
});

/** Lanterns stand beside the road at these shares of the journey. */
export const LANTERN_STOPS = Object.freeze([6, 13, 20, 26, 37, 45, 53, 66, 74, 80, 91]);
/** How far beside the road's centre a lantern stands (the painted road is about 26 wide). */
export const LANTERN_SIDE_STEP = 17;

const round1 = (value) => Math.round(value * 10) / 10;

/**
 * Catmull-Rom through the points, as cubic Bézier pieces. Each piece is
 * [p0, c1, c2, p3]. Neighbouring pieces share their tangent, so splitting the
 * road at a realm break never puts a kink in it.
 */
export function catmullRomBeziers(points, tension = 0.5) {
    const curves = [];
    for (let i = 0; i < points.length - 1; i += 1) {
        const p0 = points[Math.max(0, i - 1)];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[Math.min(points.length - 1, i + 2)];
        const k = tension / 3;
        curves.push([
            [p1[0], p1[1]],
            [round1(p1[0] + (p2[0] - p0[0]) * k), round1(p1[1] + (p2[1] - p0[1]) * k)],
            [round1(p2[0] - (p3[0] - p1[0]) * k), round1(p2[1] - (p3[1] - p1[1]) * k)],
            [p2[0], p2[1]]
        ]);
    }
    return curves;
}

const ALL_CURVES = catmullRomBeziers(ROUTE_POINTS);

/** SVG path data for a run of Bézier pieces. */
export function curvesToPath(curves) {
    if (!curves.length) return '';
    const [start] = curves[0];
    return `M ${start[0]} ${start[1]} ` + curves.map(([, c1, c2, end]) => (
        `C ${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${end[0]} ${end[1]}`
    )).join(' ');
}

/** The road split into its four realm stretches (the shape worldMap.js measures). */
export function routeSegments() {
    return REALM_BREAKS.map((realm, index) => {
        const next = REALM_BREAKS[index + 1];
        const endIndex = next ? next.index : ROUTE_END_INDEX;
        const curves = ALL_CURVES.slice(realm.index, endIndex);
        return {
            id: realm.id,
            minProgress: realm.progress,
            maxProgress: next ? next.progress : 100,
            curves,
            d: curvesToPath(curves)
        };
    });
}

/** The whole road as one path (the art draws it in one stroke). */
export function fullRoutePath() {
    return curvesToPath(ALL_CURVES);
}

function bezierPoint([p0, c1, c2, p3], t) {
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const d = t * t * t;
    return [
        a * p0[0] + b * c1[0] + c * c2[0] + d * p3[0],
        a * p0[1] + b * c1[1] + c * c2[1] + d * p3[1]
    ];
}

// Arc-length table per realm stretch, so progress walks the road evenly
// (the same rule the DOM's getPointAtLength gives the tokens).
const SAMPLES_PER_CURVE = 24;
let lookup = null;
function routeLookup() {
    if (lookup) return lookup;
    lookup = routeSegments().map((segment) => {
        const points = [];
        segment.curves.forEach((curve, curveIndex) => {
            for (let s = curveIndex === 0 ? 0 : 1; s <= SAMPLES_PER_CURVE; s += 1) {
                points.push(bezierPoint(curve, s / SAMPLES_PER_CURVE));
            }
        });
        const lengths = [0];
        for (let i = 1; i < points.length; i += 1) {
            lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
        }
        return { ...segment, points, lengths, total: lengths[lengths.length - 1] };
    });
    return lookup;
}

/** A point on the road at `progress` (0–100) with the unit normal to its left. */
export function pointAtProgress(progress) {
    const safe = Math.min(100, Math.max(0, Number(progress) || 0));
    const table = routeLookup();
    const segment = table.find((candidate, index) => (
        safe >= candidate.minProgress && (safe < candidate.maxProgress || index === table.length - 1)
    )) || table[table.length - 1];
    const local = (safe - segment.minProgress) / ((segment.maxProgress - segment.minProgress) || 1);
    const target = segment.total * Math.min(1, Math.max(0, local));
    let i = 1;
    while (i < segment.lengths.length - 1 && segment.lengths[i] < target) i += 1;
    const span = segment.lengths[i] - segment.lengths[i - 1] || 1;
    const t = (target - segment.lengths[i - 1]) / span;
    const a = segment.points[i - 1];
    const b = segment.points[i];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const size = Math.hypot(dx, dy) || 1;
    return {
        x: a[0] + dx * t,
        y: a[1] + dy * t,
        normalX: -dy / size,
        normalY: dx / size
    };
}

/** Lantern posts: beside the road, alternating sides, each with the share it marks. */
export function lanternPositions() {
    return LANTERN_STOPS.map((progress, index) => {
        const point = pointAtProgress(progress);
        const side = index % 2 === 0 ? 1 : -1;
        return {
            progress,
            x: round1(point.x + point.normalX * LANTERN_SIDE_STEP * side),
            y: round1(point.y + point.normalY * LANTERN_SIDE_STEP * side)
        };
    });
}

/** How many lanterns are lit once the road is explored up to `explored`. */
export function litLanternCount(explored) {
    const safe = Number(explored) || 0;
    return LANTERN_STOPS.filter((progress) => safe >= progress).length;
}

/**
 * Realms nobody has reached yet sleep under mist. A realm the leader is about
 * to reach is "waking" (the mist thins); a reached realm is awake.
 */
export const REALM_WAKING_LEAD = 8;
export function realmStates(explored) {
    const safe = Math.min(100, Math.max(0, Number(explored) || 0));
    return Object.fromEntries(QUEST_MAP_ZONES.map((zone) => {
        let stateName = 'asleep';
        if (zone.minPercent === 0 || safe >= zone.minPercent) stateName = 'awake';
        else if (safe >= zone.minPercent - REALM_WAKING_LEAD) stateName = 'waking';
        return [zone.id, stateName];
    }));
}

/** The furthest realm reached, for the leader's pennant. */
export function furthestRealm(explored) {
    const safe = Number(explored) || 0;
    return QUEST_MAP_ZONES.reduce((current, zone) => (safe >= zone.minPercent ? zone.id : current), 'bronze');
}

// What runs on each kind of machine. Every small living piece runs everywhere
// (they are tiny transform/opacity layers); full adds the big costly layers
// (sunbeams, the lantern light), parallax and the diorama tilt.
export const SCENE_TIERS = Object.freeze({
    lite: Object.freeze({ maxSprites: 96, parallax: false, tilt: 0 }),
    full: Object.freeze({ maxSprites: 104, parallax: true, tilt: 6 }),
    still: Object.freeze({ maxSprites: 96, parallax: false, tilt: 0 })
});

/** Which tier a map runs: reduced motion is always still, a slow machine lite. */
export function resolveSceneTier({ fx = 'full', reducedMotion = false } = {}) {
    if (reducedMotion) return 'still';
    return fx === 'lite' ? 'lite' : 'full';
}

/** Filters a sprite list down to what the tier runs, never more than its cap. */
export function scenePlan(tier, sprites = []) {
    const settings = SCENE_TIERS[tier] || SCENE_TIERS.lite;
    const allowed = sprites.filter((sprite) => tier === 'full' || sprite.tier === 'lite');
    return { ...settings, tier, sprites: allowed.slice(0, settings.maxSprites) };
}

/**
 * The season the land is painted in: the app's own season (the Home and
 * projector season cards, ui/wallpaperDeck.mjs), so spring starts on 20 March,
 * summer on 21 June, autumn on 22 September and winter on 21 December.
 */
export function seasonFor(time = Date.now()) {
    return getSeasonInfo(new Date(time instanceof Date ? time.getTime() : Number(time))).key;
}

/**
 * How the land is painted for a sky (the app's shared sky scene: light = dawn |
 * day | golden | twilight | night, tone = fair | grey | rain | storm | snow |
 * fog | ice). The model is lit for `light`; under any sky but a fair one it is
 * painted `soft` (the sun spread out by cloud). The weather in the air is a wash
 * on top: `weather` at `weatherAlpha`, with its own saturation and brightness.
 */
const PAINT_LIGHTS = ['dawn', 'day', 'golden', 'twilight', 'night'];
// A grey sky softens the land but never drains it: the realms keep their colour.
const TONE_GRADES = {
    fair: { saturate: 1, brightness: 1, weather: null, weatherAlpha: 0 },
    grey: { saturate: 1, brightness: 1, weather: '#b4c0d0', weatherAlpha: 0.05 },
    rain: { saturate: 0.92, brightness: 0.92, weather: '#8f9db2', weatherAlpha: 0.14 },
    storm: { saturate: 0.82, brightness: 0.8, weather: '#5c667a', weatherAlpha: 0.24 },
    snow: { saturate: 0.92, brightness: 1.03, weather: '#dfe7f2', weatherAlpha: 0.14 },
    fog: { saturate: 0.84, brightness: 1.02, weather: '#e6e9ee', weatherAlpha: 0.2 },
    ice: { saturate: 0.9, brightness: 0.99, weather: '#c6d6ea', weatherAlpha: 0.14 }
};
// After dark a wash of pale weather would glow, so it is thinned.
const NIGHT_WASH = { twilight: 0.5, night: 0.3 };
export function landGrade(light = 'day', tone = 'fair') {
    const lit = PAINT_LIGHTS.includes(light) ? light : 'day';
    const air = TONE_GRADES[tone] ? tone : 'fair';
    const grade = TONE_GRADES[air];
    return {
        key: `${lit}-${air}`,
        light: lit,
        soft: air !== 'fair',
        ...grade,
        weatherAlpha: Math.round(grade.weatherAlpha * (NIGHT_WASH[lit] ?? 1) * 100) / 100
    };
}

/** Morning / afternoon / evening / night for the sky (same rule as the Home greeting). */
export function dayPhase(now = Date.now(), solar = null) {
    const time = now instanceof Date ? now.getTime() : Number(now);
    const times = solar && Number.isFinite(solar.sunrise) && Number.isFinite(solar.sunset)
        ? solar
        : defaultSolarTimes(new Date(time));
    return resolveDayPart(time, times.sunrise, times.sunset);
}
