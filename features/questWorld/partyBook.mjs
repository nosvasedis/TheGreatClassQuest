/**
 * What opens when a teacher points at a party on the Team Quest map. Pure markup.
 * Hovering shows its travel tag (who, how far, what comes next). Clicking opens its pop-up book:
 * the spot where the party stands rises out of the page with its banner, the whole class as
 * paper standees and a signpost, and its token walks the road of the month underneath.
 * `partyCardModel` turns a map item into the words both use. Placing and motion: partyBookStage.js.
 * Styles: styles/party_book.css. Tests: tests/party-book.test.mjs.
 */
import { heroFaceAttr } from '../../ui/core/heroFace.mjs';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { PORTAL_SWIRL, REALM_CRESTS, TOKEN_RIMS } from '../questArt/questCrests.mjs';
import { getQuestMapZoneForProgressPercent } from '../questMapZones.mjs';
import { QUEST_ROAD_STOPS, describeQuestRaceLine, formatQuestStars, getQuestNextStop, starsToReachPercent } from '../teamQuestRace.mjs';
import { rankCrestSvg, renderRuneMarks } from '../questRankCrest.mjs';
import { portalStatusLine, rankForLevel } from '../questRanksCore.mjs';
import { REALM_STOPS, journalMonth, realmMonthKey } from '../realmMomentsCore.mjs';
import { classLogoHtml } from '../../ui/classLogoRender.js';
import { BEYOND_MAX, beyondMarkFor, nextBeyondMark } from './starwardWay.mjs';
import { powerIconHtml } from '../../ui/powerIcons.mjs';
import { sealArtHtml } from '../heroSealsCore.mjs';

const STRENGTHS = {
    teamwork: { icon: 'fa-users', name: 'Teamwork' },
    creativity: { icon: 'fa-lightbulb', name: 'Creativity' },
    respect: { icon: 'fa-hand-holding-heart', name: 'Respect' },
    focus: { icon: 'fa-brain', name: 'Focus' },
    scholar_s_bonus: { icon: 'fa-scroll', name: 'Scholarship' },
    story_weaver: { icon: 'fa-feather-pointed', name: 'Story Weavers' },
    vanishing_hoard: { icon: 'fa-eye', name: 'the Vanishing Hoard' },
    torn_map: { icon: 'fa-compass', name: 'the Torn Map' },
    round_table: { icon: 'fa-shield-heart', name: 'the Round Table' }
};

/**
 * What only this class's month can tell, beyond its place in the race: what it is best at, its
 * diary, its Gold, why its goal moved, what the Portal holds. `[{ id, icon, big, text }]`, only what is true.
 */
export function monthNotes(c = {}) {
    const notes = [];
    const strength = STRENGTHS[c.topSkill];
    if (strength) notes.push({ id: 'strength', icon: strength.icon, power: c.topSkill, big: '', text: `Strongest in ${strength.name}` });
    const pages = Number(c.adventureCount) || 0;
    if (pages > 0) notes.push({ id: 'diary', icon: 'fa-book', big: String(pages), text: `diary ${pages === 1 ? 'adventure' : 'adventures'}` });
    const gold = Number(c.totalGold) || 0;
    if (gold > 0) notes.push({ id: 'gold', icon: 'fa-coins', big: formatQuestStars(gold), text: 'Gold saved together' });
    if (Number(c.classQuestBonus) > 0) notes.push({ id: 'pathfinder', icon: 'fa-compass', big: `+${formatQuestStars(c.classQuestBonus)}★`, text: 'Pathfinder bonus' });
    const moved = Number(c.goalDifference) || 0;
    if (moved) notes.push({ id: 'goal', icon: moved < 0 ? 'fa-umbrella-beach' : 'fa-calendar-plus', big: `${moved < 0 ? '−' : '+'}${Math.abs(moved)}★`, text: `goal, ${moved < 0 ? 'for holidays' : 'for extra lessons'}` });
    const spoils = Number(c.portal?.spoils) || 0;
    if (spoils > 0 && !c.portal?.completed) notes.push({ id: 'spoils', icon: 'fa-gift', big: `+${spoils}`, text: 'Gold each at the Portal' });
    return notes;
}

/** The days this month's realms were first reached: `{ silver: '4 Dec', … }` from the Map Journal. */
function arrivalDays(c) {
    const page = journalMonth(c, realmMonthKey());
    return Object.fromEntries(REALM_STOPS.filter((stop) => page[stop.id]?.date).map((stop) => {
        const [y, m, d] = String(page[stop.id].date).split('-').map(Number);
        return [stop.id, y ? new Date(y, m - 1, d).toLocaleString('en-GB', { day: 'numeric', month: 'short' }) : ''];
    }));
}

/** How many stand in a row of the class photo: one row for a small class, up to four for a big one. */
const rowsFor = (count) => (count <= 6 ? 1 : count <= 14 ? 2 : count <= 21 ? 3 : 4);

/**
 * The class as it stands for its photo, back row first. The (up to) three leading heroes stand in
 * the middle of the front row with their stars; everyone else in order of name, so the picture
 * ranks nobody else.
 */
export function classPhoto(heroes = []) {
    const all = (heroes || []).filter((hero) => hero?.name);
    const leading = all.filter((hero) => (Number(hero.stars) || 0) > 0).sort((a, b) => b.stars - a.stars).slice(0, 3);
    const rest = all.filter((hero) => !leading.includes(hero)).sort((a, b) => String(a.name).localeCompare(String(b.name)));
    if (!all.length) return [];
    const count = rowsFor(all.length);
    const size = Math.ceil(all.length / count);
    // First in the middle, second to the left, third to the right.
    const middle = [leading[1], leading[0], leading[2]].filter(Boolean).map((hero) => ({ ...hero, leads: true }));
    const beside = Math.max(0, size - middle.length);
    const left = rest.slice(0, Math.floor(beside / 2));
    const right = rest.slice(left.length, beside);
    const rows = [[...left, ...middle, ...right]];
    for (let at = left.length + right.length; at < rest.length; at += size) rows.unshift(rest.slice(at, at + size));
    return rows;
}

const RANK_WORDS = ['Leading the league', 'In 2nd place', 'In 3rd place'];
const STOPS = [{ id: 'bronze', progress: 0 }, ...QUEST_ROAD_STOPS];

/** The words of one party's card; `crossing` = this month's step through the Portal, `steppedOn` its day. */
export function partyCardModel(item, { crossing = null, steppedOn = '', canFaceGuardian = false } = {}) {
    const { c, pct, liveMonthlyStars, goal, displayLevel, rankPosition, portal, inside, beyond } = item;
    const reach = Math.max(0, Number(item.reach) || 0);
    const zone = getQuestMapZoneForProgressPercent(pct);
    const rank = rankForLevel(displayLevel);
    const stop = getQuestNextStop(pct, liveMonthlyStars, goal);
    const skyNext = beyond ? nextBeyondMark(reach) : null;

    // The signpost: what this party walks towards, in one number and a few words.
    let sign;
    if (beyond) {
        const toNext = skyNext && goal > 0 ? starsToReachPercent(liveMonthlyStars, goal, skyNext.at) : 0;
        sign = skyNext
            ? { kind: 'sky', big: `${formatQuestStars(Math.max(1, toNext))}★`, small: `to ${skyNext.label}` }
            : { kind: 'done', big: 'Home', small: 'in the Celestial Palace' };
    } else if (inside) sign = { kind: 'done', big: 'Through!', small: `the Portal${steppedOn ? `, ${steppedOn}` : ''}` };
    // Stars full but a rune asleep: the sign says the Portal waits, the page says for what.
    else if (stop.complete && portal && !portal.open) sign = { kind: 'sealed', big: 'Sealed', small: 'the Portal still waits' };
    else if (stop.complete) sign = { kind: 'done', big: 'Done!', small: 'the Portal is open' };
    else sign = { kind: 'road', big: `${stop.starsNeeded}★`, small: `to ${stop.label}` };

    const mark = beyond ? beyondMarkFor(reach) : null;
    let note = '';
    if (beyond) note = !skyNext ? `Home in the Celestial Palace, ${BEYOND_MAX}% reached` : mark ? (mark.id === 'crown' ? 'Wears the Star Crown' : `Reached ${mark.label}`) : 'Climbing the stars';
    else if (sign.kind === 'sealed') note = portalStatusLine(portal);
    const promoted = inside ? `Now ${rank.title}, Quest Level ${displayLevel}${Number(crossing?.gold) > 0 ? ` · +${Number(crossing.gold)} Gold for every hero` : ''}` : '';

    return {
        ...item,
        id: String(c.id || ''),
        name: c.name || 'Class',
        logo: c.logo || '📚',
        zone,
        rank,
        sign,
        note,
        promoted,
        percent: Math.floor(reach),
        placeId: inside || beyond ? 'crystal' : zone.id,
        placeLabel: beyond ? 'On the Starward Way' : inside ? 'Inside the Crystal Portal' : zone.label,
        rankWord: RANK_WORDS[rankPosition - 1] || `In ${rankPosition}th place`,
        raceLine: describeQuestRaceLine(item.gap) || '',
        rows: classPhoto(c.heroes || item.topHeroes),
        notes: monthNotes(c),
        arrived: arrivalDays(c),
        seals: c.seals || [],
        canFaceGuardian
    };
}

const crestOf = (model) => (model.inside ? PORTAL_SWIRL.open : REALM_CRESTS[model.zone.id]);

/** The small luggage tag a party shows on hover. */
export function partyTagHtml(model) {
    return `
        <div class="tq-tag tq-tag--${model.placeId}">
            <span class="tq-tag__hole" aria-hidden="true"></span>
            <strong class="tq-tag__name">${esc(model.name)}</strong>
            <span class="tq-tag__pct">${model.percent}%</span>
            <span class="tq-tag__place"><img src="${crestOf(model)}" alt="" draggable="false">${esc(model.placeLabel)}</span>
            <span class="tq-tag__next">${esc(model.sign.big)} ${esc(model.sign.small)}</span>
            <small class="tq-tag__hint">Click to open their page</small>
        </div>`;
}

// —— The paper scene ————————————————————————————————————————

// One cut-paper shape per realm, planted along the hills.
const PLANTS = {
    bronze: '<path d="M0 0v-9" stroke="#7a4a1f" stroke-width="3"/><circle cy="-17" r="11"/><circle cx="-7" cy="-11" r="7"/><circle cx="7" cy="-11" r="7"/>',
    silver: '<path d="M0 0v-6" stroke="#5b4632" stroke-width="3"/><path d="M0-36 8-23H4l7 10H5l8 9H-13l8-9H-11l7-10H-8Z"/>',
    gold: '<path d="M0 0v-6" stroke="#7a4a1f" stroke-width="3"/><path d="M0-40C9-28 9-10 5-4H-5C-9-10-9-28 0-40Z"/>',
    crystal: '<path d="M0-38 7-26 5 0H-5L-7-26Z"/><path d="M9-20 14-12 12 0H5Z" opacity=".8"/><path d="M-9-16-14-9-11 0H-5Z" opacity=".8"/>'
};
const plants = (id, spots) => spots.map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">${PLANTS[id]}</g>`).join('');

const hillsHtml = (id) => `
    <svg class="tq-book__hills tq-book__hills--back" viewBox="0 0 800 150" preserveAspectRatio="none" aria-hidden="true"><g class="tq-book__plants">${plants(id, [[34, 72, 1.5], [250, 78, 1.15], [282, 80, 0.85], [560, 68, 1.1], [772, 66, 1.6]])}</g><path d="M0 74C90 42 170 44 262 76S430 108 520 74 700 40 800 72V150H0Z"/></svg>
    <svg class="tq-book__hills tq-book__hills--front" viewBox="0 0 800 110" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40C120 14 230 22 350 44S610 66 800 26V110H0Z"/><path class="tq-book__lane" d="M0 92C150 58 260 60 390 78S640 96 800 64"/></svg>`;

// Children who share a first name keep the first letter of their surname.
function shortNames(heroes) {
    const firsts = heroes.map((hero) => String(hero.name).trim().split(/\s+/)[0]);
    return heroes.map((hero, i) => {
        const surname = String(hero.name).trim().split(/\s+/)[1];
        return surname && firsts.filter((first) => first === firsts[i]).length > 1 ? `${firsts[i]} ${surname[0]}.` : firsts[i];
    });
}

function classPhotoHtml(rows) {
    const all = rows.flat();
    if (!all.length) return '<p class="tq-book__nobody">No heroes in this party yet.</p>';
    const names = shortNames(all);
    let at = 0;
    const heroHtml = (hero) => {
        const name = names[at];
        // The class pops up in one ripple, however many they are.
        const delay = Math.round((at++ / Math.max(1, all.length - 1)) * 520);
        return `
            <li class="tq-book__hero${hero.leads ? ' is-leading' : ''}" style="--d:${delay}ms">
                <span class="tq-book__figure">${hero.avatar
                    ? `<img src="${esc(hero.avatar)}" alt="" decoding="async" draggable="false">`
                    : `<span${heroFaceAttr(hero.id)} class="tq-book__initial">${esc(name.charAt(0) || '?')}</span>`}</span>
                <span class="tq-book__stand"><b>${esc(name)}</b>${hero.leads ? `<small>${formatQuestStars(hero.stars)}★</small>` : ''}</span>
            </li>`;
    };
    return `<div class="tq-book__class" data-rows="${rows.length}">${rows.map((row) => `<ul class="tq-book__row">${row.map(heroHtml).join('')}</ul>`).join('')}</div>`;
}

/** This month's Hero Seals of the party: the newest in wax, and the way to the class's own page of seals. */
export function partySealsHtml(stones = [], classId = '', cls = 'tq-book__seals') {
    const all = stones.flatMap((stone) => stone.seals).sort((a, b) => (a.date === b.date ? b.found - a.found : a.date < b.date ? 1 : -1));
    if (!all.length) return '';
    return `<button type="button" class="${cls}" data-class-seals="${esc(classId)}"><span aria-hidden="true">${all.slice(0, 5).map((seal) => sealArtHtml(seal.sealId, { size: 34 })).join('')}</span><b>${all.length}</b> ${all.length === 1 ? 'Hero Seal' : 'Hero Seals'} this month</button>`;
}

function roadHtml(model) {
    const p = Math.min(100, Math.max(0, model.pct));
    const stops = STOPS.map((stop) => `<span class="tq-book__stop${p >= stop.progress ? ' is-reached' : ''}" style="left:${stop.progress}%"><img src="${stop.progress >= 100 ? PORTAL_SWIRL.open : REALM_CRESTS[stop.id] || REALM_CRESTS.crystal}" alt="" draggable="false">${model.arrived[stop.id] ? `<small>${esc(model.arrived[stop.id])}</small>` : ''}</span>`).join('');
    return `
        <div class="tq-book__road" style="--p:${p.toFixed(2)}" role="img" aria-label="${model.percent}% of the monthly quest">
            <span class="tq-book__road-line"></span><span class="tq-book__road-done"></span>
            ${stops}
            ${model.seals.map((stone) => `<span class="tq-book__wax" style="left:${stone.at.toFixed(1)}%">${sealArtHtml(stone.top.sealId, { size: 24 })}</span>`).join('')}
            <span class="tq-book__walk"><span class="tq-book__walker">${classLogoHtml(model.logo)}</span></span>
        </div>`;
}

function actionsHtml(model) {
    const { id } = model;
    if (!model.canFaceGuardian && !model.inside) return '';
    return `
        <div class="tq-book__actions">
            ${model.canFaceGuardian ? `<button type="button" class="tq-book__cta tq-book__cta--portal" data-face-guardian="${esc(id)}"><i class="fas fa-dungeon" aria-hidden="true"></i><span>Face the Portal Guardian</span></button>` : ''}
            ${model.inside ? `<button type="button" class="tq-book__cta tq-book__cta--portal" data-portal-story="${esc(id)}"><i class="fas fa-play" aria-hidden="true"></i><span>Watch them step through</span></button>` : ''}
        </div>`;
}

/** The pop-up book of one party. `many` = other parties to turn the page to. */
export function partyBookHtml(model, { many = false } = {}) {
    const { portal, inside } = model;
    const runes = portal?.runes?.length
        ? (inside ? { ...portal, runes: portal.runes.map((rune) => ({ ...rune, met: true })), runesLit: portal.runes.length } : portal)
        : null;
    return `
        <article class="tq-book tq-book--${model.placeId}${model.isMine ? ' is-mine' : ''}${model.beyond ? ' is-sky' : ''}" data-party-book>
            <div class="tq-book__scene">
                <span class="tq-book__picture" aria-hidden="true"><canvas width="840" height="300" data-book-picture></canvas></span>
                ${hillsHtml(model.placeId)}
                <div class="tq-book__banner tq-book__banner--${model.pinTier}" aria-hidden="true">
                    <span class="tq-book__pole"></span>
                    <span class="tq-book__cloth"><span class="tq-book__medal"><span>${classLogoHtml(model.logo)}</span><img src="${TOKEN_RIMS[model.pinTier]}" alt="" draggable="false"></span>${rankCrestSvg(model.displayLevel, { className: 'tq-book__crest' })}</span>
                </div>
                ${classPhotoHtml(model.rows)}
                <div class="tq-book__sign tq-book__sign--${model.sign.kind}"><span class="tq-book__board"><b>${esc(model.sign.big)}</b><small>${esc(model.sign.small)}</small></span></div>
            </div>
            <div class="tq-book__leaf tq-book__leaf--l">
                <p class="tq-book__rank"><span class="tq-book__place tq-book__place--${model.pinTier}">${model.isLeader ? '<i class="fas fa-crown" aria-hidden="true"></i>' : model.rankPosition}</span>${esc(model.rankWord)}${model.isMine ? '<b>Your class</b>' : ''}</p>
                <h3 class="tq-book__name">${esc(model.name)}</h3>
                <p class="tq-book__where"><img src="${crestOf(model)}" alt="" draggable="false">${esc(model.placeLabel)}<strong>${model.percent}%</strong></p>
                ${roadHtml(model)}
            </div>
            <div class="tq-book__leaf tq-book__leaf--r">
                <div class="tq-book__facts">
                    <span><i class="fas fa-star" aria-hidden="true"></i><b>${model.starsDisplay}</b> of ${formatQuestStars(model.goal)} stars</span>
                    <span><i class="fas fa-fire" aria-hidden="true"></i><b>+${formatQuestStars(model.weeklyStars)}</b> this week</span>
                    <span title="Quest Level ${model.displayLevel}. Each level asks a little more to open the Portal">${rankCrestSvg(model.displayLevel, { className: 'tq-book__fact-crest' })}<b>${esc(model.rank.title)}</b> Lv ${model.displayLevel}</span>
                </div>
                ${runes ? `<p class="tq-book__line tq-book__runes"><span>Portal runes</span>${renderRuneMarks(runes)}<b>${inside ? 'All passed' : `${portal.runesLit} of ${portal.runes.length} lit`}</b></p>` : ''}
                ${[model.promoted, model.note, model.raceLine].filter(Boolean).slice(0, 2).map((line) => `<p class="tq-book__line">${esc(line)}</p>`).join('')}
                ${model.notes.length ? `<ul class="tq-book__notes" aria-label="This month">${model.notes.map((note) => `<li class="tq-book__note--${note.id}">${powerIconHtml(note.power, note.icon)}<span>${note.big ? `<b>${esc(note.big)}</b> ` : ''}${esc(note.text)}</span></li>`).join('')}</ul>` : ''}
                ${partySealsHtml(model.seals, model.id)}
                ${actionsHtml(model)}
            </div>
            <span class="tq-book__spine" aria-hidden="true"></span>
            ${many ? `
            <button type="button" class="tq-book__turn tq-book__turn--prev" data-book-turn="-1" aria-label="Previous party"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>
            <button type="button" class="tq-book__turn tq-book__turn--next" data-book-turn="1" aria-label="Next party"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>` : ''}
            <button type="button" class="tq-book__close" data-book-close aria-label="Close the book">&times;</button>
        </article>`;
}
