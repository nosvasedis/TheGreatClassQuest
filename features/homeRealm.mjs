// The Team Quest world as it is seen from the Home village: the Portal's isle and the Celestial Palace, small and pale
// in the far distance behind the painted land, and the quiet life of the place (geese, swan, mill). It is scenery:
// nothing here can be pressed, and nothing follows the pointer. How awake it looks comes from the month's stars
// (teamQuestStanding.mjs). Pure strings and sums, no DOM and no app state. features/homeRealmLife.js; styles/home_realm.css.
import { escapeHtml as esc } from '../utils/html.mjs';
import { BEYOND_MARKS, BEYOND_MAX, describeQuestStanding } from './teamQuestStanding.mjs';
import { PORTAL_SWIRL } from './questArt/questCrests.mjs';

/**
 * Where they stand, in % of the picture: the isle on the horizon behind the last mountains, the Palace in the haze
 * above it, and a few faint stars of the Starward Way between them.
 */
const SKY = {
    wide: { isle: [53, 33.4], palace: [56.8, 17], stones: [[54.4, 29.4], [55.5, 26.8], [56, 24], [56.6, 21.4]] },
    tall: { isle: [47, 28.4], palace: [89, 16], stones: [[49.6, 18.4], [56, 13.4], [67, 10.6], [78, 11.6]] }
};
/** Heroes who earned stars today each light a star, high in the sky behind the castle. */
const STARS = [[61.2, 9.4], [70.6, 7.8], [48.6, 8.2], [73.8, 13.6], [62.8, 3.6], [68.6, 2.8], [58.4, 6], [76.4, 5.6], [50.4, 21], [72.6, 1.8], [75.8, 19.4], [57.6, 1.6]];
const FEAST = [[45, 0], [51, 1], [57, 2], [63.4, 3], [69, 4], [75, 5]];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const spot = ([x, y]) => `left:${x}%;top:${y}%`;

/** How far one class has come, 0 to 200. `portal` is classPortalStatus (or null): a sealed Portal holds a full class at 100. */
export function realmParty({ stars = 0, goal = 18, portal = null }) {
    const progress = goal > 0 ? (Number(stars) || 0) / goal * 100 : 0;
    const standing = describeQuestStanding({ progress, currentMonthlyStars: Number(stars) || 0, goals: { diamond: goal }, portal });
    return { reach: standing.phase === 'sky' ? clamp(standing.reach, 100, BEYOND_MAX) : standing.pct, standing };
}

const furthestOf = (parties) => parties.reduce((best, p) => Math.max(best, p.reach), 0);
const isleState = (parties) => (parties.some((p) => p.standing.phase === 'sky') ? 'open' : furthestOf(parties) >= 100 ? 'gate' : furthestOf(parties) >= 85 ? 'awake' : 'asleep');
const pictureHtml = (art, name, cls = '') => `<img class="hr-art${cls}" src="${esc(art(name))}" alt="" draggable="false" decoding="async">`;

/**
 * The far distance, for the sky behind the painted land, so mountains and castle stand in front of it.
 * `view` is 'wide' (computer) or 'tall' (phone); `art(name)` gives a picture's address.
 */
export function farRealmHtml({ parties = [], shining = 0 } = {}, { view = 'wide', art }) {
    const sky = SKY[view]; const isle = isleState(parties); const furthest = furthestOf(parties);
    const lit = isle === 'open' ? BEYOND_MARKS.filter((m) => furthest >= m.at).length : 0;
    const shown = view === 'wide' ? clamp(shining, 0, STARS.length) : 0;
    const stars = STARS.slice(0, shown).map((p) => `<i style="${spot(p)}"></i>`).join('');
    const awake = isle === 'gate' || isle === 'open';
    return `<div class="hv-box hr-heavens" aria-hidden="true" data-hr-heavens="${isle}-${lit}-${shown}" data-view="${view}" data-isle="${isle}">
        ${stars ? `<span class="hr-stars">${stars}</span>` : ''}
        ${sky.stones.map((p, i) => `<i class="hr-stone${lit > i ? ' is-lit' : ''}" style="${spot(p)};--s:${1 - i * 0.12}"></i>`).join('')}
        <span class="hr-palace" style="${spot(sky.palace)}">${pictureHtml(art, 'palace')}<img class="hr-wisp" src="${esc(art('cloud'))}" alt="" draggable="false" decoding="async"></span>
        <span class="hr-far-isle" style="${spot(sky.isle)}"><span class="hr-isle__body">${pictureHtml(art, 'isle')}<img class="hr-isle__swirl" src="${awake ? PORTAL_SWIRL.open : PORTAL_SWIRL.veiled}" alt="" draggable="false" decoding="async"></span></span>
    </div>`;
}

/** The small life over the village itself. `feast` is true on a day worth celebrating: paper lanterns rise after sunset. */
export function villageRealmHtml({ feast = false } = {}, { view = 'wide', art }) {
    const wide = view === 'wide';
    return `<div class="hv-box hr" data-morph-key="realm" data-view="${view}" aria-hidden="true">
        <span class="hr-geese">${pictureHtml(art, 'geese-up', ' hr-goose')}${pictureHtml(art, 'geese-down', ' hr-goose')}</span>${wide ? `<span class="hv-sails hr-sails"></span><span class="hr-swan">${pictureHtml(art, 'swan')}</span>` : ''}
        ${feast ? `<div class="hr-feast" data-morph-key="hr-feast">${FEAST.map(([x, i]) => `<i style="left:${x}%;--i:${i}"></i>`).join('')}</div>` : ''}
    </div>`;
}
