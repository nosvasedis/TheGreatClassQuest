// The Team Quest world as it is seen from the Home village: the realms' banners along the painted lane, the
// Portal's isle beside the castle, the Celestial Palace above it, and every class's balloon at its true place on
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
 * The way through the picture (% of its width and height), by share of the month's goal: from the green, over the
 * lane, round the castle's hill to its gate, up to the Portal's isle, and beyond 100% to the Celestial Palace.
 */
const ROUTES = {
    wide: [[0, 48.6, 55], [15, 60, 52.5], [30, 75, 48.5], [45, 73.4, 41], [60, 65.4, 37.5], [72, 60.6, 40.5], [85, 59.6, 32], [100, 59, 21.5], [125, 58.6, 14], [150, 57.4, 8.5], [200, 54.6, 7]],
    tall: [[0, 17, 60], [15, 36, 60], [30, 84, 48], [45, 81, 42], [60, 69, 46], [72, 56, 50], [85, 53, 42], [100, 51, 31], [125, 57, 21], [150, 67, 14], [200, 80, 20]]
};
/** Where each realm's banner is planted, by the lane and at the castle's gate; the Crystal Realm's is the isle itself. */
const POSTS = {
    wide: { bronze: [48.4, 69], silver: [74.7, 65.2], gold: [63.6, 46.6] },
    tall: { bronze: [13, 76], silver: [88, 70.4], gold: [65, 53] }
};
const SKY = {
    wide: { isle: [55, 31.5], palace: [50.2, 8.6], stones: [[55.4, 20.5], [56, 17.4], [55.7, 14.2], [54.3, 11.2]], stair: [[60.9, 24.4], [60.1, 25.8], [59.3, 27.1], [58.5, 28.2]] },
    tall: { isle: [39, 36], palace: [89, 17], stones: [[57, 17.5], [64, 11.5], [74, 9.5], [80, 12]], stair: [[59, 28], [55, 30], [51, 31.6], [47, 32.8]] }
};
/** Heroes who earned stars today each light a star about the castle. */
const STARS = [[61.4, 8.6], [70.4, 7.4], [59.2, 13.4], [72.6, 14], [63.2, 4.4], [68.4, 3.4], [57.6, 8.4], [74.6, 8.4], [60.2, 3.2], [72, 2.6], [75.6, 18.6], [66.9, 1.4]];
const FEAST = [[45, 0], [51, 1], [57, 2], [63.4, 3], [69, 4], [75, 5]];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const n2 = (v) => Math.round(v * 100) / 100;

/** The point of the way at `reach` (0 to 200, as on the map) in % of the picture, on a smooth curve. */
export function routeAt(reach, view = 'wide') {
    const way = ROUTES[view] || ROUTES.wide;
    const at = clamp(Number(reach) || 0, 0, BEYOND_MAX);
    let i = 0;
    while (i < way.length - 2 && at > way[i + 1][0]) i += 1;
    const p = [way[Math.max(0, i - 1)], way[i], way[i + 1], way[Math.min(way.length - 1, i + 2)]];
    const t = (at - p[1][0]) / (p[2][0] - p[1][0]);
    const curve = (k) => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t ** 3);
    return [curve(1), curve(2)];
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
        const [x, y] = routeAt(party.reach, view);
        const step = [0, 1, -1, 2, -2, 3, -3, 4, -4].find((k) => x + k * gapX > 7 && x + k * gapX < 93 && placed.every((q) => Math.abs(q.x - (x + k * gapX)) >= gapX * 0.98 || Math.abs(q.y - y) >= gapY)) ?? 0;
        placed.push({ party, x: x + step * gapX, y });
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

/**
 * The whole realm over the village.
 * `parties` come from realmParty(); `shining` is how many heroes earned stars today; `feast` is true on a day worth
 * celebrating; `view` is 'wide' (computer) or 'tall' (phone); `art(name)` gives a picture's address.
 */
export function villageRealmHtml({ parties = [], single = false, shining = 0, feast = false, league = '' } = {}, { view = 'wide', art }) {
    const furthest = parties.reduce((best, p) => Math.max(best, p.reach), 0);
    const lead = parties.find((p) => p.reach === furthest);
    const home = league || lead?.league || '';
    const sky = SKY[view]; const posts = POSTS[view];
    const picture = (name, cls = '') => `<img class="hr-art${cls}" src="${esc(art(name))}" alt="" draggable="false" decoding="async">`;
    const through = parties.some((p) => p.standing.phase === 'sky');
    const isle = through ? 'open' : furthest >= 100 ? 'gate' : furthest >= 85 ? 'awake' : 'asleep';
    const isleWords = { open: 'The Crystal Portal is open', gate: 'The stars are full: the Portal waits', awake: 'The Crystal Realm is awake', asleep: 'The Crystal Portal, at the end of the road' }[isle];

    const banners = QUEST_MAP_ZONES.filter((z) => posts[z.id]).map((z, i) => {
        const reached = parties.length > 0 && furthest >= z.minPercent;
        const next = QUEST_MAP_ZONES.find((o) => o.minPercent > z.minPercent);
        const here = parties.filter((p) => p.reach >= z.minPercent && p.reach < next.minPercent).length;
        const words = `${z.label}${single ? (reached ? ', reached' : `, from ${z.minPercent}% of the goal`) : here ? `, ${count(here)} here` : reached ? '' : ', nobody here yet'}`;
        return `<button type="button" class="hr-banner shortcut-action-btn${reached ? ' is-reached' : ''}" data-morph-key="hr-${z.id}" data-realm="${z.id}" ${press('open-realm', home, z.id)} style="${spot(posts[z.id])};--i:${i}" title="${esc(words)}" aria-label="${esc(`${words}. Look into the realm`)}"><span class="hr-banner__cloth"><img src="${REALM_CRESTS[z.id]}" alt="" draggable="false" decoding="async"></span></button>`;
    }).join('');

    const balloons = placeBalloons(balloonsAloft(parties, single ? 1 : view === 'tall' ? 3 : BALLOON_ROOM), view).map(({ party, x, y }, i) => {
        const words = `${party.name}: ${pct(party.standing.phase === 'sky' ? party.standing.reach : party.reach)}, ${party.standing.realm.label}`;
        return `<button type="button" class="hr-balloon shortcut-action-btn${party.mine ? ' is-mine' : ''}" data-morph-key="hr-b-${esc(party.id)}" data-party="${esc(party.id)}" data-reach="${n2(party.reach)}" data-x="${n2(x)}" data-y="${n2(y)}" ${press('open-quest-map', party.league || home)} style="${spot([x, y])};--i:${i};--cloth:${clothOf(party.id)}deg" title="${esc(words)}" aria-label="${esc(`${words}. Open the Team Quest map`)}"><span class="hr-balloon__body">${picture('balloon')}<span class="hr-balloon__logo" aria-hidden="true">${classLogoHtml(party.logo || '📚')}</span></span></button>`;
    }).join('');

    const stones = sky.stones.map((p, i) => picture(furthest >= BEYOND_MARKS[i].at ? 'stone-lit' : 'stone', ' hr-stone').replace('<img', `<img style="${spot(p)}"`)).join('');
    const stars = STARS.slice(0, clamp(shining, 0, STARS.length)).map((p, i) => `<i style="${spot(p)};--i:${i}"></i>`).join('');
    const wide = view === 'wide';
    return `<div class="hv-box hr" data-morph-key="realm" data-view="${view}" data-isle="${isle}"${single ? ' data-single' : ''}>
        <div class="hr-far" aria-hidden="true">${picture('geese-up', ' hr-goose').replace('<img', '<span class="hr-geese"><img')}${picture('geese-down', ' hr-goose')}</span>${wide ? '<span class="hv-sails hr-sails"></span>' : ''}${stars && wide ? `<span class="hr-stars">${stars}</span>` : ''}${wide ? `<span class="hr-swan">${picture('swan')}</span>` : ''}</div>
        ${furthest >= 85 ? `<span class="hr-palace${through ? ' is-awake' : ''}" style="${spot(sky.palace)}" aria-hidden="true">${picture('palace')}</span><span class="hr-way${through ? ' is-awake' : ''}" aria-hidden="true">${stones}</span><span class="hr-stair" aria-hidden="true">${sky.stair.map((p, i) => `<i style="${spot(p)};--i:${i}"></i>`).join('')}</span>` : ''}
        <button type="button" class="hr-isle shortcut-action-btn" data-morph-key="hr-isle" ${press('open-realm', home, 'portal')} style="${spot(sky.isle)}" title="${esc(isleWords)}" aria-label="${esc(`${isleWords}. Look at the Portal`)}"><span class="hr-isle__float">${picture('isle')}<img class="hr-isle__swirl" src="${isle === 'open' || isle === 'gate' ? PORTAL_SWIRL.open : PORTAL_SWIRL.veiled}" alt="" draggable="false" decoding="async"></span></button>
        ${banners}${feast ? `<div class="hr-feast" data-morph-key="hr-feast" aria-hidden="true">${FEAST.map(([x, i]) => `<i style="left:${x}%;--i:${i}"></i>`).join('')}</div>` : ''}${balloons}
    </div>`;
}
