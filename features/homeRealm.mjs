// The Team Quest world as it is seen from the Home village: the realms' banners along the painted lane, the
// Portal's isle far away over the valley, the Celestial Palace high above it, and every class's balloon at its true place on
// the month's road. One rule: the balloon flies as far as the class's stars. The places and shares are the
// map's own (questMapZones.mjs, teamQuestStanding.mjs); only where they stand in the village picture is said here.
// Pure strings and sums, no DOM and no app state. features/homeRealmLife.js moves it; styles/home_realm.css.
import { escapeHtml as esc } from '../utils/html.mjs';
import { QUEST_MAP_ZONES } from './questMapZones.mjs';
import { BEYOND_MARKS, BEYOND_MAX, describeQuestStanding } from './teamQuestStanding.mjs';
import { PORTAL_SWIRL, REALM_CRESTS } from './questArt/questCrests.mjs';
import { classLogoHtml } from '../ui/classLogoRender.js';

/** How many balloons fly over the village at once: the leaders, and always the teacher's own best class. */
export const BALLOON_ROOM = 5;

/**
 * The way through the picture by share of the month's goal: [reach, x %, y %, size]. From the green, over the lane,
 * round the castle's hill, then out over the valley towards the Portal on the horizon, and beyond 100% up to the
 * Celestial Palace. What flies further away is smaller.
 */
const ROUTES = {
    wide: [[0, 48.6, 55, 1.12], [15, 60, 52.5, 1.08], [30, 75, 48.5, 1], [45, 73.4, 41, 0.92], [60, 65.4, 37.5, 0.86], [72, 60.8, 41, 0.8], [85, 58, 37.6, 0.7], [100, 56.4, 31, 0.6], [125, 54.9, 23.5, 0.56], [150, 54.4, 17.8, 0.53], [200, 55.6, 11.5, 0.5]],
    tall: [[0, 17, 60, 1.05], [15, 36, 60, 1.05], [30, 84, 48, 1], [45, 81, 42, 0.92], [60, 69, 46, 0.88], [72, 56, 48, 0.82], [85, 53, 39, 0.72], [100, 54.5, 29, 0.62], [125, 57, 20, 0.58], [150, 65, 11, 0.56], [200, 81, 13, 0.54]]
};
/** Where each realm's banner is planted, by the lane and at the castle's gate; the Crystal Realm's is the isle itself. */
const POSTS = {
    wide: { bronze: [48.4, 69], silver: [74.7, 65.2], gold: [63.6, 46.6] },
    tall: { bronze: [13, 76], silver: [88, 70.4], gold: [65, 53] }
};
/**
 * The far distance, painted behind the land: the Portal's isle low over the valley's last mountains, the Palace high
 * above it, and the Starward Way between them (`way` is a path in a box of 100 by 100, the stones stand on it).
 */
const SKY = {
    wide: { isle: [53, 34.2], palace: [52.5, 13], way: 'M53 30.6C56 27 50.2 24.4 51.4 20.2 52 18.4 52.8 17 52.5 15.6', stones: [[53.8, 27.8], [52.2, 24.4], [51.3, 20.8], [52.3, 17.8]] },
    tall: { isle: [47, 27.5], palace: [89, 15], way: 'M47 23.5C48 14 58 7.5 68 7.5 77 7.5 82 10 87 14', stones: [[49.6, 16.4], [56, 10.8], [67, 7.5], [78, 8.9]] }
};
/** Heroes who earned stars today each light a star, high in the sky behind the castle. */
const STARS = [[61.2, 9.4], [70.6, 7.8], [48.6, 8.2], [73.8, 13.6], [62.8, 3.6], [68.6, 2.8], [58.4, 6], [76.4, 5.6], [50.4, 21], [72.6, 1.8], [75.8, 19.4], [57.6, 1.6]];
const FEAST = [[45, 0], [51, 1], [57, 2], [63.4, 3], [69, 4], [75, 5]];

// One class's view stands nearer: the land comes 1.16 times closer round the castle's spire, the far distance hardly
// at all (both in styles). What belongs to the distance is moved to match, so it stays where the eye sees it.
const NEAR = { land: 1.16, far: 1.05, at: [65.6, 5.7] };
const seenFromNear = ([x, y]) => [x, y].map((v, k) => NEAR.at[k] + (v - NEAR.at[k]) * NEAR.far / NEAR.land);
ROUTES.near = ROUTES.wide.map(([at, x, y, s]) => (at < 85 ? [at, x, y, s] : [at, ...seenFromNear([x, y]), s]));

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const n2 = (v) => Math.round(v * 100) / 100;

/** The point of the way at `reach` (0 to 200, as on the map) in % of the picture and the size there, on a smooth curve. */
export function routeAt(reach, view = 'wide') {
    const way = ROUTES[view] || ROUTES.wide;
    const at = clamp(Number(reach) || 0, 0, BEYOND_MAX);
    let i = 0;
    while (i < way.length - 2 && at > way[i + 1][0]) i += 1;
    const p = [way[Math.max(0, i - 1)], way[i], way[i + 1], way[Math.min(way.length - 1, i + 2)]];
    const t = (at - p[1][0]) / (p[2][0] - p[1][0]);
    const curve = (k) => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t ** 3);
    return [curve(1), curve(2), p[1][3] + (p[2][3] - p[1][3]) * t];
}

/** One class as the village shows it. `portal` is classPortalStatus (or null): a sealed Portal holds a full class at 100. */
export function realmParty({ id, name, logo, league = '', mine = false, stars = 0, goal = 18, portal = null }) {
    const progress = goal > 0 ? (Number(stars) || 0) / goal * 100 : 0;
    const standing = describeQuestStanding({ progress, currentMonthlyStars: Number(stars) || 0, goals: { diamond: goal }, portal });
    const reach = standing.phase === 'sky' ? clamp(standing.reach, 100, BEYOND_MAX) : standing.pct;
    return { id, name, logo, league, mine, reach, standing };
}

/** The balloons that fly: furthest first, never more than there is room for, the teacher's best class always among them. */
export function balloonsAloft(parties, room = BALLOON_ROOM) {
    const ranked = [...parties].sort((a, b) => b.reach - a.reach || String(a.name).localeCompare(String(b.name)));
    const up = ranked.slice(0, room);
    const mine = ranked.find((p) => p.mine);
    if (mine && !up.includes(mine)) up[up.length - 1] = mine;
    return up;
}

/** Balloons at the same place fly side by side: each steps aside until it is clear of those before it. */
export function placeBalloons(parties, view = 'wide') {
    const [gapX, gapY] = view === 'tall' ? [13, 13] : [3.9, 11];
    const placed = [];
    parties.forEach((party) => {
        const [x, y, size] = routeAt(party.reach, view);
        const wide = gapX * size;
        // Over the valley they keep to the castle's side, so the Portal and the Palace stay in sight.
        const steps = party.reach >= 85 && view !== 'tall' ? [0, 1, 2, 3, 4, -1, -2, -3, -4] : [0, 1, -1, 2, -2, 3, -3, 4, -4];
        const step = steps.find((k) => x + k * wide > 7 && x + k * wide < 93 && placed.every((q) => Math.abs(q.x - (x + k * wide)) >= wide * 0.98 || Math.abs(q.y - y) >= gapY * size)) ?? 0;
        placed.push({ party, x: x + step * wide, y, size });
    });
    return placed;
}

/** What the milestones are called when a class crosses them, in the order of the road. */
export const REALM_STOPS = Object.freeze([
    ...QUEST_MAP_ZONES.filter((z) => z.minPercent > 0).map((z) => Object.freeze({ at: z.minPercent, id: z.id })),
    Object.freeze({ at: 100, id: 'portal' }),
    ...BEYOND_MARKS.map((m) => Object.freeze({ at: m.at, id: m.id }))
]);
export const stopsCrossed = (from, to) => REALM_STOPS.filter((s) => from < s.at && to >= s.at);

/** Each class keeps its own cloth: the painted red and yellow turned round the colour wheel. */
const clothOf = (id) => [0, 205, 95, 265, 150, 320, 45][[...String(id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 7];

const pct = (reach) => `${Math.floor(reach)}%`;
const count = (n) => `${n} ${n === 1 ? 'class' : 'classes'}`;
const spot = ([x, y]) => `left:${n2(x)}%;top:${n2(y)}%`;
const press = (action, league, id = '') => `data-action="${action}" data-id="${esc(id)}" data-league="${esc(league)}"`;

const furthestOf = (parties) => parties.reduce((best, p) => Math.max(best, p.reach), 0);
const isleState = (parties) => (parties.some((p) => p.standing.phase === 'sky') ? 'open' : furthestOf(parties) >= 100 ? 'gate' : furthestOf(parties) >= 85 ? 'awake' : 'asleep');
const pictureHtml = (art, name, cls = '') => `<img class="hr-art${cls}" src="${esc(art(name))}" alt="" draggable="false" decoding="async">`;

/** The far distance, for the sky behind the painted land, so mountains and castle stand in front of it. */
export function farRealmHtml({ parties = [], shining = 0 } = {}, { view = 'wide', art }) {
    const sky = SKY[view]; const isle = isleState(parties); const furthest = furthestOf(parties);
    const lit = isle === 'open' ? BEYOND_MARKS.filter((m) => furthest >= m.at).length : 0;
    const shown = view === 'wide' ? clamp(shining, 0, STARS.length) : 0;
    const stars = STARS.slice(0, shown).map((p, i) => `<i style="${spot(p)};--i:${i}"></i>`).join('');
    const awake = isle === 'gate' || isle === 'open';
    return `<div class="hv-box hr-heavens" data-hr-heavens="${isle}-${lit}-${shown}" data-view="${view}" data-isle="${isle}">
        ${stars ? `<span class="hr-stars">${stars}</span>` : ''}
        <svg class="hr-way" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${sky.way}"/><path d="${sky.way}"/></svg>
        ${sky.stones.map((p, i) => `<i class="hr-stone${lit > i ? ' is-lit' : ''}" style="${spot(p)};--s:${1 - i * 0.12}"></i>`).join('')}
        <span class="hr-palace" style="${spot(sky.palace)}">${pictureHtml(art, 'palace')}<img class="hr-wisp" src="${esc(art('cloud'))}" alt="" draggable="false" decoding="async"></span>
        <span class="hr-far-isle" style="${spot(sky.isle)}"><span class="hr-isle__float">${pictureHtml(art, 'isle')}<img class="hr-isle__swirl" src="${awake ? PORTAL_SWIRL.open : PORTAL_SWIRL.veiled}" alt="" draggable="false" decoding="async"></span></span>
    </div>`;
}

/**
 * What stands and flies over the village itself.
 * `parties` come from realmParty(); `feast` is true on a day worth
 * celebrating; `view` is 'wide' (computer) or 'tall' (phone); `art(name)` gives a picture's address.
 */
export function villageRealmHtml({ parties = [], single = false, feast = false, league = '' } = {}, { view = 'wide', art }) {
    const furthest = furthestOf(parties);
    const lead = parties.find((p) => p.reach === furthest);
    const home = league || lead?.league || '';
    const posts = POSTS[view];
    const near = single && view === 'wide';
    const picture = (name, cls) => pictureHtml(art, name, cls);
    const isle = isleState(parties);
    const isleWords = { open: 'The Crystal Portal is open', gate: 'The stars are full: the Portal waits', awake: 'The Crystal Realm is awake', asleep: 'The Crystal Portal, at the end of the road' }[isle];

    const banners = QUEST_MAP_ZONES.filter((z) => posts[z.id]).map((z, i) => {
        const reached = parties.length > 0 && furthest >= z.minPercent;
        const next = QUEST_MAP_ZONES.find((o) => o.minPercent > z.minPercent);
        const here = parties.filter((p) => p.reach >= z.minPercent && p.reach < next.minPercent).length;
        const words = `${z.label}${single ? (reached ? ', reached' : `, from ${z.minPercent}% of the goal`) : here ? `, ${count(here)} here` : reached ? '' : ', nobody here yet'}`;
        return `<button type="button" class="hr-banner shortcut-action-btn${reached ? ' is-reached' : ''}" data-morph-key="hr-${z.id}" data-realm="${z.id}" ${press('open-realm', home, z.id)} style="${spot(posts[z.id])};--i:${i}" title="${esc(words)}" aria-label="${esc(`${words}. Look into the realm`)}"><span class="hr-banner__cloth"><img src="${REALM_CRESTS[z.id]}" alt="" draggable="false" decoding="async"></span></button>`;
    }).join('');

    const balloons = placeBalloons(balloonsAloft(parties, single ? 1 : view === 'tall' ? 3 : BALLOON_ROOM), near ? 'near' : view).map(({ party, x, y, size }, i) => {
        const words = `${party.name}: ${pct(party.standing.phase === 'sky' ? party.standing.reach : party.reach)}, ${party.standing.realm.label}`;
        return `<button type="button" class="hr-balloon shortcut-action-btn${party.mine ? ' is-mine' : ''}" data-morph-key="hr-b-${esc(party.id)}" data-party="${esc(party.id)}" data-reach="${n2(party.reach)}" data-x="${n2(x)}" data-y="${n2(y)}" ${press('open-quest-map', party.league || home)} style="${spot([x, y])};--i:${i};--s:${n2(size)};--cloth:${clothOf(party.id)}deg" title="${esc(words)}" aria-label="${esc(`${words}. Open the Team Quest map`)}"><span class="hr-balloon__body">${picture('balloon')}<span class="hr-balloon__logo" aria-hidden="true">${classLogoHtml(party.logo || '📚')}</span></span></button>`;
    }).join('');

    const wide = view === 'wide';
    return `<div class="hv-box hr" data-morph-key="realm" data-view="${near ? 'near' : view}"${single ? ' data-single' : ''}>
        <div class="hr-far" aria-hidden="true">${picture('geese-up', ' hr-goose').replace('<img', '<span class="hr-geese"><img')}${picture('geese-down', ' hr-goose')}</span>${wide ? '<span class="hv-sails hr-sails"></span>' : ''}${wide ? `<span class="hr-swan">${picture('swan')}</span>` : ''}</div>
        <button type="button" class="hr-isle shortcut-action-btn" data-morph-key="hr-isle" ${press('open-realm', home, 'portal')} style="${spot(near ? seenFromNear(SKY.wide.isle) : SKY[view].isle)}" title="${esc(isleWords)}" aria-label="${esc(`${isleWords}. Look at the Portal`)}"></button>
        ${banners}${feast ? `<div class="hr-feast" data-morph-key="hr-feast" aria-hidden="true">${FEAST.map(([x, i]) => `<i style="left:${x}%;--i:${i}"></i>`).join('')}</div>` : ''}${balloons}
    </div>`;
}
