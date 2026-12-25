// ui/modals/leagueArchiveView.mjs
// The League Archive's markup: the months, the month's own map with every party where it stopped,
// the notes beside it, and each league's standings. Pure (HTML strings from ready numbers);
// ui/modals/leagueArchive.js reads the month and answers the clicks. Styles: styles/league_archive.css.
import { escapeHtml as esc } from '../../utils/html.mjs';
import { getQuestLeagueDefinition } from '../../constants.js';
import {
    BEYOND_MARKS, QUEST_ROAD_STOPS, compareArchiveMonths, describeArchiveGaps, describeArchiveGoal, describeArchiveSky, describeArchiveStretch,
    describeChampionLine, describeLaterCorrection, formatArchiveStars, getArchiveTrackMax, getArchiveTrackPosition, summarizeArchiveLeague, summarizeArchiveMonth
} from '../../features/leagueArchiveCore.mjs';
import { archiveIcon as icon, leagueIconName } from '../../features/questArt/archiveIcons.mjs';
import { PORTAL_SWIRL, REALM_CRESTS, TOKEN_HOLES, TOKEN_RIMS } from '../../features/questArt/questCrests.mjs';
import { rankForLevel } from '../../features/questRanksCore.mjs';
import { rankCrestSvg } from '../../features/questRankCrest.mjs';
import { MONTH_LOOKS, monthLookFor } from '../../features/questWorld/monthLook.mjs';
import { PORTAL, WORLD_H, WORLD_W, fullRoutePath, pointAtProgress } from '../../features/questWorld/worldGeometry.mjs';
import { placeParties } from '../../features/questWorld/realmWindowCore.mjs';

export const ALL = 'all';
const RIMS = ['gold', 'silver', 'bronze'];
const TEAM_GIFTS = 'Pathfinder’s Map, Realm Raid, Fortune’s Wheel and Ember Oaths';

const dateOf = (monthKey) => {
    const [year, month] = String(monthKey || '').split('-').map(Number);
    return year && month ? new Date(year, month - 1, 1) : null;
};
export const monthLong = (monthKey) => dateOf(monthKey)?.toLocaleString('en-GB', { month: 'long', year: 'numeric' }) || '';
export const monthName = (monthKey) => dateOf(monthKey)?.toLocaleString('en-GB', { month: 'long' }) || '';
const monthShort = (monthKey) => dateOf(monthKey)?.toLocaleString('en-GB', { month: 'short' }) || '';
export const monthLook = (monthKey) => MONTH_LOOKS[monthLookFor(dateOf(monthKey) || new Date())];
const isJune = (monthKey) => dateOf(monthKey)?.getMonth() === 5;
const dayLabel = (iso, options = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', options);

const pct = (progress) => `${Math.floor(Math.max(0, Number(progress) || 0))}%`;
export const ordinal = (rank) => {
    const tail = rank % 100 >= 11 && rank % 100 <= 13 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[rank % 10] || 'th';
    return `${rank}${tail}`;
};
const count = (n, one, many) => `<b>${n}</b> ${n === 1 ? one : many}`;
export const leagueIcon = (league) => icon(league === ALL ? 'all' : leagueIconName(getQuestLeagueDefinition(league)?.pickerIcon));
const reachedGoal = (entry) => entry.isQuestComplete || entry.progress >= 100;
const runnersOf = (entries) => entries.filter((entry) => entry.totalStars > 0);

/** A class's medallion, in the rim its place earned. */
function seal(entry, className = '') {
    const rim = RIMS[entry.rank - 1] || 'slate';
    const hole = TOKEN_HOLES[rim];
    return `<span class="la-seal${className ? ` ${className}` : ''}" style="--hole-y:${hole.y}%" aria-hidden="true"><span class="la-seal__logo">${esc(entry.logo || '📚')}</span><img src="${TOKEN_RIMS[rim]}" alt="" draggable="false" decoding="async"></span>`;
}

// ── The months and the leagues ───────────────────────────────────────────

export function monthsHtml(months, current) {
    const at = months.indexOf(current);
    const step = (by, label, sign) => `<button type="button" class="la-step" data-la-step="${by}" aria-label="${label}"${at >= 0 && months[at + by] ? '' : ' disabled'}>${icon(sign)}</button>`;
    const stops = months.map((key) => {
        const look = monthLook(key);
        return `<button type="button" class="la-month${key === current ? ' is-active' : ''}" data-la-month="${key}" aria-pressed="${key === current}" aria-label="${esc(monthLong(key))}" style="--a:${look.accent[0]};--b:${look.accent[1]}">${icon(look.sprig)}<span>${esc(monthShort(key))}</span></button>`;
    }).join('');
    return `${step(-1, 'Earlier month', 'left')}<div class="la-trail" role="group" aria-label="Months of this school year"><div class="la-trail__road">${stops}</div></div>${step(1, 'Later month', 'right')}`;
}

export function leaguesHtml(leagues, current, mine) {
    const pick = (league, label) => `<button type="button" class="la-league${league === current ? ' is-active' : ''}" data-la-league="${esc(league)}" aria-pressed="${league === current}">${leagueIcon(league)}<span>${esc(label)}</span>${mine.has(league) ? '<i class="la-league__mine" title="One of your classes races here"></i><span class="sr-only">(your class races here)</span>' : ''}</button>`;
    return `${leagues.length > 1 ? pick(ALL, 'All leagues') : ''}${leagues.map((league) => pick(league, league)).join('')}`;
}

// ── The map of the month ─────────────────────────────────────────────────

/** Which parties the map shows: a league's whole field, or every league's champion and the teacher's own classes. */
export function mapParties(leagueMap, { league, mine }) {
    if (league !== ALL) return runnersOf(leagueMap.get(league) || []);
    return [...leagueMap.values()].flatMap((entries) => runnersOf(entries).filter((entry) => entry.rank === 1 || mine.has(entry.id)));
}

/** Where a party stands on the road. Past its goal it only goes on when it stepped through the Portal. */
const standsAt = (entry) => (entry.isQuestComplete ? Math.max(100, entry.progress) : Math.min(99.4, entry.progress));

/** The way a party walked, as shares of the map measured from where it stopped (for the replay). */
export function walkedPath(entry, spot, steps = 14) {
    const end = Math.min(100, standsAt(entry));
    return Array.from({ length: steps + 1 }, (_, i) => {
        if (i === steps) return { x: 0, y: 0 };
        const point = pointAtProgress((end * i) / steps);
        return { x: (point.x - spot.x) / WORLD_W, y: (point.y - spot.y) / WORLD_H };
    });
}

export function placeOnMap(parties, gap) {
    // The leaders choose their place first, so they stand on the road itself.
    const ordered = [...parties].sort((a, b) => a.rank - b.rank || b.progress - a.progress).map((entry) => ({ id: entry.id, progress: standsAt(entry) }));
    // Side steps never lead over the edge of the picture.
    const inside = (value, size) => Math.min(size - gap * 0.62, Math.max(gap * 0.62, value));
    return new Map(placeParties(ordered, gap).map((spot) => [spot.id, { x: inside(spot.x, WORLD_W), y: inside(spot.y, WORLD_H) }]));
}

export function mapHtml() {
    return `
        <div class="la-map__world">
            <canvas class="la-map__land" data-la-land width="1600" height="900"></canvas>
            <svg class="la-map__route" viewBox="0 0 ${WORLD_W} ${WORLD_H}"><path d="${fullRoutePath()}"/></svg>
            <img class="la-map__portal" src="${PORTAL_SWIRL.open}" alt="" draggable="false" style="left:${(PORTAL.x / WORLD_W) * 100}%;top:${(PORTAL.y / WORLD_H) * 100}%">
            <div class="la-map__parties" data-la-parties></div>
        </div>`;
}

/**
 * Whose name stands on the map all the time: every league's champion and the teacher's own classes, as long
 * as their names do not lie on each other (the others show theirs when pointed at). `width`: the map in px.
 */
export function namedParties(parties, spots, { mine, width }) {
    const taken = [];
    const named = new Set();
    [...parties].filter((entry) => entry.rank === 1 || mine.has(entry.id)).sort((a, b) => mine.has(b.id) - mine.has(a.id) || a.rank - b.rank || b.progress - a.progress).forEach((entry) => {
        const spot = spots.get(entry.id);
        const k = width / WORLD_W;
        const wide = (entry.name || '').length * 7.4 + 54;
        const left = spot.x * k + (isEast(spot) ? 21 - wide : -wide / 2);
        const box = { left, right: left + wide, top: spot.y * k + 20, bottom: spot.y * k + 42 };
        const hits = (other) => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top;
        // A name must not cover another party's medallion either.
        const covers = parties.some((other) => other !== entry && hits({ left: spots.get(other.id).x * k - 17, right: spots.get(other.id).x * k + 17, top: spots.get(other.id).y * k - 17, bottom: spots.get(other.id).y * k + 17 }));
        if (covers || taken.some(hits)) return;
        taken.push(box);
        named.add(entry.id);
    });
    return named;
}
const isEast = (spot) => spot.x > WORLD_W * 0.8;

export function mapPartiesHtml(parties, spots, { mine, league, width }) {
    const names = namedParties(parties, spots, { mine, width });
    return [...parties].sort((a, b) => b.rank - a.rank).map((entry) => {
        const spot = spots.get(entry.id);
        const sky = describeArchiveSky(entry.progress, entry.isQuestComplete);
        const sealed = !entry.isQuestComplete && entry.progress >= 100 && entry.historicalLevel > 0;
        const says = `${entry.name}, ${ordinal(entry.rank)}${league === ALL ? ` in the ${entry.questLevel} League` : ''}, ${pct(entry.progress)}${sky.inSky ? ', beyond the Portal' : sealed ? ', the Portal stayed sealed' : ''}`;
        return `<button type="button" class="la-token${entry.rank === 1 ? ' is-first' : ''}${mine.has(entry.id) ? ' is-mine' : ''}${sky.inSky ? ' is-sky' : ''}${names.has(entry.id) ? ' is-named' : ''}${isEast(spot) ? ' is-east' : ''}" data-la-party="${esc(entry.id)}" aria-label="${esc(says)}" style="left:${((spot.x / WORLD_W) * 100).toFixed(2)}%;top:${((spot.y / WORLD_H) * 100).toFixed(2)}%">${seal(entry)}<span class="la-token__tag"><b>${esc(entry.name)}</b> ${pct(entry.progress)}</span></button>`;
    }).join('');
}

// ── The notes beside the map ─────────────────────────────────────────────

function yoursHtml(leagueMap, mine) {
    const cards = [...leagueMap].flatMap(([league, entries]) => entries.filter((entry) => mine.has(entry.id)).map((entry) => {
        const ran = entry.totalStars > 0;
        return `
            <button type="button" class="la-mine" ${ran ? `data-la-party="${esc(entry.id)}"` : 'disabled'}>
                ${seal(entry)}
                <span class="la-mine__text"><b>${esc(entry.name)}</b><span>${ran ? `${ordinal(entry.rank)} of ${runnersOf(entries).length} · ${esc(league)}` : 'Did not set out'}</span></span>
                ${ran ? `<span class="la-mine__pct${reachedGoal(entry) ? ' is-home' : ''}">${pct(entry.progress)}</span>` : ''}
            </button>`;
    }));
    return cards.length ? `<section class="la-note"><h3>Your parties</h3><div class="la-mines">${cards.join('')}</div></section>` : '';
}

function storyHtml(leagueMap, league) {
    const month = summarizeArchiveMonth(leagueMap);
    if (!month.raced) return '';
    const line = (sign, text) => `<li>${icon(sign)}<span>${text}</span></li>`;
    const photo = month.closest && (month.closest.stars
        ? `Closest race: <b>${esc(month.closest.first)}</b>, ${month.closest.stars <= 5 ? 'only ' : ''}<b>${month.closest.stars}★</b> ahead of <b>${esc(month.closest.second)}</b>`
        : `Closest race: <b>${esc(month.closest.first)}</b> and <b>${esc(month.closest.second)}</b>, side by side`);
    return `
        <section class="la-note"><h3>The month in numbers</h3><ul class="la-facts">
            ${line('star', `${count(formatArchiveStars(month.totalStars), 'star', 'stars')} gathered by ${count(month.raced, 'party', 'parties')}`)}
            ${line('flag', month.goalsReached ? `${count(month.goalsReached, 'party', 'parties')} filled the goal` : 'No party filled its goal this time')}
            ${month.crossed ? line('portal', `${count(month.crossed, 'party', 'parties')} stepped through the Portal${month.skyward ? `, <b>${month.skyward}</b> climbed on into the Crystal Sky` : ''}`) : ''}
            ${photo ? line('chase', photo) : ''}
            ${league === ALL && leagueMap.size > 1 && month.furthest ? line('crown', `Furthest of all: <b>${esc(month.furthest.name)}</b>, ${pct(month.furthest.progress)}`) : ''}
        </ul></section>`;
}

function calendarHtml(closures, monthKey) {
    const june = isJune(monthKey);
    if (!closures.length && !june) return '';
    const short = { day: 'numeric', month: 'short' };
    const days = closures.map((c) => `<li>${c.icon ? `<span class="la-days__own" aria-hidden="true">${esc(c.icon)}</span>` : icon('calendar')}<span><b>${esc(c.name)}</b> ${esc(c.from === c.to ? dayLabel(c.from, short) : `${dayLabel(c.from, short)} – ${dayLabel(c.to, short)}`)}</span></li>`).join('');
    return `
        <section class="la-note"><h3>${esc(monthName(monthKey))}’s calendar</h3>
            <ul class="la-facts">${days}${june ? `<li>${icon('sun')}<span><b>June</b> asks every class for half its goal</span></li>` : ''}</ul>
        </section>`;
}

export function notesHtml({ leagueMap, league, mine, closures, monthKey }) {
    return yoursHtml(leagueMap, mine) + storyHtml(leagueMap, league) + calendarHtml(closures, monthKey);
}

// ── A class's line ───────────────────────────────────────────────────────

/** The realm its colours come from: where it stopped, or the sky beyond the Portal. */
function realmOf(entry, sky) {
    if (sky.inSky) return 'sky';
    return reachedGoal(entry) ? 'crystal' : describeArchiveStretch(entry.progress, entry.totalStars, entry.diamondGoal).zone.id;
}

function whereHtml(entry, sky) {
    const the = (label) => esc(label.replace(/^The /, 'the '));
    const past = entry.progress >= 101 ? ` and ran ${formatArchiveStars(entry.totalStars - entry.diamondGoal)}★ past it` : '';
    if (sky.inSky) return `Crossed the Portal and ${sky.palace ? 'reached the Celestial Palace' : sky.mark ? `climbed to ${the(sky.mark.label)}` : 'stepped onto the Starward Way'}`;
    if (entry.isQuestComplete) return 'Crossed the Portal';
    if (reachedGoal(entry)) return `Filled the goal${past}${entry.historicalLevel > 0 ? ' · the Portal stayed sealed' : ''}`;
    const stretch = describeArchiveStretch(entry.progress, entry.totalStars, entry.diamondGoal);
    return `Stopped in ${esc(stretch.zone.label)}, ${stretch.starsShortOfGoal}★ short of the goal`;
}

function roadHtml(entry, trackMax) {
    const at = (value) => (getArchiveTrackPosition(value, trackMax) * 100).toFixed(2);
    const goal = at(100);
    const over = Math.max(0, at(entry.progress) - goal);
    return `
        <span class="la-road" style="--goal:${goal}%" aria-hidden="true">
            <span class="la-road__track"><span class="la-road__fill" style="--p:${getArchiveTrackPosition(Math.min(100, entry.progress), 100).toFixed(4)}"></span></span>
            ${trackMax > 100 ? `<span class="la-road__sky"><span class="la-road__climb" style="--p:${(over / Math.max(0.01, 100 - goal)).toFixed(4)}"></span></span>` : ''}
            ${QUEST_ROAD_STOPS.filter((stop) => stop.progress < 100).map((stop) => `<i class="la-road__stop${entry.progress >= stop.progress ? ' is-lit' : ''}" style="left:${at(stop.progress)}%"></i>`).join('')}
            ${BEYOND_MARKS.filter((mark) => trackMax > 100 && mark.at < trackMax).map((mark) => `<i class="la-road__stop la-road__stop--sky${entry.isQuestComplete && entry.progress >= mark.at ? ' is-lit' : ''}" style="left:${at(mark.at)}%"></i>`).join('')}
            <span class="la-road__goal">${icon('flag')}</span>
        </span>`;
}

export function rowHtml(entry, { gap, trackMax, mine, showLeague = false, monthKey, open = false, won = '' }) {
    const sky = describeArchiveSky(entry.progress, entry.isQuestComplete, entry.totalStars, entry.diamondGoal);
    const own = mine.has(entry.id);
    const level = entry.historicalLevel + 1;
    const rank = rankForLevel(level);
    const realm = realmOf(entry, sky);
    const id = `la-more-${esc(entry.id)}`;
    return `
        <li class="la-row la-row--${realm}${entry.rank <= 3 ? ` is-top${entry.rank}` : ''}${own ? ' is-mine' : ''}${won ? ' is-champion' : ''}${open ? ' is-open' : ''}" data-la-row="${esc(entry.id)}">
            <button type="button" class="la-row__face" data-la-open="${esc(entry.id)}" aria-expanded="${open}" aria-controls="${id}">
                <span class="la-row__medal">${seal(entry)}<span class="la-row__rank"><span class="sr-only">Place </span>${entry.rank}</span></span>
                ${won ? `<span class="la-row__won">${icon('crown')}<span><b>Champion of ${esc(monthName(monthKey))}.</b> ${esc(won)}</span></span>` : ''}
                <span class="la-row__who">
                    <span class="la-row__name">${esc(entry.name)}</span>
                    <span class="la-row__tags">
                        ${own ? '<span class="la-tag la-tag--mine">Your class</span>' : ''}
                        ${showLeague ? `<span class="la-tag">${leagueIcon(entry.questLevel)}${esc(entry.questLevel)}</span>` : ''}
                        <span class="la-tag" title="Quest Level ${level} in ${esc(monthName(monthKey))}">${rankCrestSvg(level, { className: 'la-tag__crest' })}${esc(rank.title)} <b>Lv ${level}</b></span>
                        ${entry.daysLost > 0 ? `<span class="la-tag la-tag--lost">${icon('lost')}${entry.lessonsRan}/${entry.lessonsScheduled} lessons</span>` : ''}
                    </span>
                </span>
                <span class="la-row__score"><b>${pct(entry.progress)}</b><span>${formatArchiveStars(entry.totalStars)} / ${formatArchiveStars(entry.diamondGoal)} ${icon('star')}</span></span>
                ${roadHtml(entry, trackMax)}
                <span class="la-row__where"><img src="${REALM_CRESTS[realm === 'sky' ? 'crystal' : realm]}" alt="" draggable="false" decoding="async"><span>${whereHtml(entry, sky)}</span></span>
                <span class="la-row__more">${icon('down')}</span>
            </button>
            <div class="la-row__tale" id="${id}"${open ? '' : ' hidden'}>${open ? taleHtml(entry, { gap, sky, monthKey }) : ''}</div>
        </li>`;
}

/** What a class's line opens into: how its numbers came about, in words. */
export function taleHtml(entry, { gap, sky = describeArchiveSky(entry.progress, entry.isQuestComplete, entry.totalStars, entry.diamondGoal), monthKey }) {
    const level = entry.historicalLevel + 1;
    const line = (sign, title, text, more = '') => `<li${more}>${icon(sign)}<span><b>${title}</b> ${text}</span></li>`;
    const known = entry.heroStars !== null && entry.classBonus !== null && entry.heroes !== null;
    const gifts = Math.round(entry.classBonus * 4) / 4;
    const crossedExtra = !known ? 0 : Math.max(0, entry.totalStars - Math.max(0, entry.heroStars + entry.classBonus));
    const stars = !known ? 'As announced at the ceremony' : [
        `${formatArchiveStars(entry.heroStars)}★ by ${entry.heroes} ${entry.heroes === 1 ? 'hero' : 'heroes'}`,
        gifts > 0 ? `and ${formatArchiveStars(gifts)}★ from Team Quest gifts (${TEAM_GIFTS})` : gifts < 0 ? `minus ${formatArchiveStars(-gifts)}★ from a Wheel setback` : ''
    ].filter(Boolean).join(' ');
    const lost = entry.lostLessons || [];
    const later = describeLaterCorrection(entry);
    const lessons = entry.lessonsScheduled > 0
        ? `${entry.lessonsRan} of ${entry.lessonsScheduled} ran.${lost.length ? ` Lost: ${lost.map((l) => `${esc(dayLabel(l.day))} (${esc(l.why)})`).join(', ')}.` : ''}${lost.length > entry.daysLost ? ' Make-up lessons gave some back.' : ''}`
        : '';
    return `<ul class="la-tale">
        ${line('star', `${formatArchiveStars(entry.totalStars)} stars.`, `${stars}.${crossedExtra >= 0.25 ? ` It keeps the ${formatArchiveStars(entry.totalStars)}★ it had when it stepped through the Portal.` : ''}`)}
        ${line('flag', `Goal ${formatArchiveStars(entry.diamondGoal)}.`, esc(describeArchiveGoal(entry, { june: isJune(monthKey) })))}
        ${lessons ? line(entry.daysLost > 0 ? 'lost' : 'calendar', 'Lessons.', lessons) : ''}
        ${gap ? line('chase', 'The race.', gap.level ? `Side by side with ${esc(gap.name)}.` : `${gap.starsToCatch}★ more would have caught ${esc(gap.name)}.`) : ''}
        ${entry.isQuestComplete ? line('portal', 'The Portal.', `It opened, and the class rose to Quest Level ${level + 1}.`) : ''}
        ${sky.inSky && sky.next && !sky.palace ? line('sky', 'The Crystal Sky.', `${sky.next.starsShort}★ short of ${esc(sky.next.label.replace(/^The /, 'the '))}.`) : ''}
        ${entry.announced ? line('bell', 'The ceremony.', `This is the result announced that day.${later ? ` Today’s records count ${formatArchiveStars(later.stars)}★${later.rankDiffers ? `, which would be ${ordinal(later.rank)}` : ''}: stars were put right, or a hero changed class, since then.` : ''}`) : ''}
        <li class="la-tale__before" data-la-before></li>
    </ul>`;
}

/** The line about the month before, once that month is read. `before` null: nothing to compare with. */
export function beforeHtml(entry, before, beforeKey) {
    const change = compareArchiveMonths(entry, before);
    if (!change) return '';
    const place = change.places > 0 ? `up from ${ordinal(change.rankBefore)}` : change.places < 0 ? `down from ${ordinal(change.rankBefore)}` : `${ordinal(change.rankBefore)} again`;
    return `${icon({ up: 'up', down: 'fall', same: 'same' }[change.trend])}<span><b>Since ${esc(monthName(beforeKey))}.</b> ${change.progressBefore}% then, ${pct(entry.progress)} now, ${place}.</span>`;
}

// ── A league's page ──────────────────────────────────────────────────────

export function sheetHtml(league, entries, { mine, monthKey, open = '' }) {
    const runners = runnersOf(entries);
    const waiting = entries.filter((entry) => !(entry.totalStars > 0));
    const summary = summarizeArchiveLeague(entries);
    const champ = summary.champion;
    const trackMax = getArchiveTrackMax(runners.map((entry) => entry.progress));
    const gaps = describeArchiveGaps(runners);
    return `
        <section class="la-sheet" data-league="${esc(league)}">
            <header class="la-sheet__head">
                <h3>${leagueIcon(league)}<span>${esc(league)} League</span></h3>
                <p>${count(summary.parties, 'party', 'parties')} · ${count(summary.goalsReached, 'goal filled', 'goals filled')} · ${count(formatArchiveStars(summary.totalStars), 'star', 'stars')}</p>
            </header>
            ${champ
                ? `<ol class="la-rows">${runners.map((entry) => rowHtml(entry, { gap: gaps.get(entry.id), trackMax, mine, monthKey, open: entry.id === open, won: entry === champ ? describeChampionLine(summary) : '' })).join('')}</ol>`
                : '<p class="la-quiet">No party set out this month.</p>'}
            ${waiting.length ? `
            <details class="la-camp">
                <summary>${icon('tent')}<span>Still at the start line</span><b>${waiting.length}</b>${icon('down', 'la-camp__arrow')}</summary>
                <ul>${waiting.map((entry) => `<li><span aria-hidden="true">${esc(entry.logo || '📚')}</span>${esc(entry.name)}${mine.has(entry.id) ? ' <em>your class</em>' : ''}</li>`).join('')}</ul>
            </details>` : ''}
        </section>`;
}

/** The classes a search found, each with the road and gaps of its own league. */
export function foundHtml(leagueMap, hits, { query, league, mine, monthKey, open = '' }) {
    if (!hits.length) {
        return messageHtml('search', 'Nobody by that name', `No class called “${esc(query)}” ${league === ALL ? 'was in any league' : `was in the ${esc(league)} League`} in ${esc(monthName(monthKey))}.`);
    }
    const rows = hits.map((entry) => {
        const runners = runnersOf(leagueMap.get(entry.questLevel) || []);
        if (!(entry.totalStars > 0)) return `<li class="la-camped"><span aria-hidden="true">${esc(entry.logo || '📚')}</span><b>${esc(entry.name)}</b><span>${esc(entry.questLevel)} · stayed at the start line</span></li>`;
        return rowHtml(entry, { gap: describeArchiveGaps(runners).get(entry.id), trackMax: getArchiveTrackMax(runners.map((e) => e.progress)), mine, showLeague: true, monthKey, open: entry.id === open });
    }).join('');
    return `<p class="la-found">${count(hits.length, 'class', 'classes')} found in ${esc(monthName(monthKey))}</p><ol class="la-rows is-found">${rows}</ol>`;
}

export const messageHtml = (sign, title, text, action = '') => `<div class="la-empty">${icon(sign)}<h3>${title}</h3><p>${text}</p>${action}</div>`;
export const retryHtml = () => `<button type="button" class="la-pill" data-la-retry>${icon('again')}<span>Try again</span></button>`;
function missingText(missing) {
    if (missing.includes('stars')) return 'Some of this month’s stars could not be read, so the numbers may be low.';
    if (missing.includes('ceremony')) return 'The ceremony’s results could not be read, so places and stars may differ from what was announced.';
    return 'Some of this month’s goals could not be read, so the percentages may be a little off.';
}
export const missingHtml = (missing) => `<div class="la-warn" role="status">${icon('warn')}<span>${esc(missingText(missing))}</span>${retryHtml()}</div>`;
export const loadingHtml = (monthKey) => `<div class="la-loading" role="status"><p>Unrolling ${esc(monthName(monthKey))}…</p>${'<span class="la-ghost"></span>'.repeat(4)}</div>`;
