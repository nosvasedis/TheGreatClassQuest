// Home's race to the Crystal Portal: where every class really stands, and the card that shows it.
// All rows share one road, so the Portals stand in one line: before it the land, after it the sky.
//   road    still on the way: the gate is far and quiet
//   sealed  the goal is reached but the Portal is locked: the class waits in front of a closed gate
//   gate    the Portal is open and the class has not stepped through yet
//   inside / sky / palace   through the Portal, and how far past it. The next landmark of the sky (Moonstep,
//           the Star Crown, the Aurora Bridge…) stands on its road, in front of the class, and brightens as the class comes near
//   goal    the goal is reached and the Portal's state is not known (never guessed)
// The places and words of the road come from features/teamQuestStanding.mjs, the same as the map's.
// Pure: no app state, no DOM. Styles: "The race" in styles/home_village.css. Tests: tests/home-race.test.mjs.
import { describeQuestStanding, BEYOND_MARKS } from './teamQuestStanding.mjs';
import { QUEST_MAP_ZONES } from './questMapZones.mjs';
import { escapeHtml as esc } from '../utils/html.mjs';
import { charmHtml } from './homeCharms.mjs';
import { classLogoHtml } from '../ui/classLogoRender.js';

const THROUGH = new Set(['inside', 'sky', 'palace']);

/** Where one class stands. `portal` is features/questPortal.js#classPortalStatus, or null. */
function standOf({ stars, goal, portal }) {
    const reach = (stars / goal) * 100;
    if (reach >= 100 && !portal) return { place: 'goal', reach, next: null };
    return describeQuestStanding({ progress: reach, currentMonthlyStars: stars, goals: { diamond: goal }, portal });
}

/** How far along the race a class is: a locked Portal holds a class back however many stars it has. */
const distance = (e) => (THROUGH.has(e.place) ? Math.max(100, e.reach) + 1 : Math.min(100, e.reach));

/**
 * The race: the classes furthest along come first; the teacher's best class always has a place,
 * even when it is further back.
 */
export function raceBoard(entries = [], { limit = 5 } = {}) {
    const ranked = entries
        .filter((e) => e.goal > 0 && e.heroes > 0)
        .map((e) => { const st = standOf(e); return { ...e, place: st.place, reach: st.reach, next: st.next }; })
        .sort((a, b) => distance(b) - distance(a) || b.reach - a.reach || b.stars - a.stars || String(a.name).localeCompare(String(b.name)))
        .map((e, i) => ({ ...e, rank: i + 1 }));
    const top = ranked.slice(0, limit);
    const mine = ranked.find((e) => e.mine);
    if (mine && !top.includes(mine)) top[top.length - 1] = mine;
    // Never 100 before the goal is really reached.
    return top.map((e) => ({ ...e, percent: e.reach >= 100 ? Math.floor(e.reach) : Math.min(99, Math.round(e.reach)) }));
}

/** A place's name inside a sentence. */
const inWords = (label) => (/^(Moonstep|Comet)/.test(label) ? label : `the ${label.replace(/^the /i, '')}`);
const starsTo = (next) => (next?.starsNeeded ? `${next.starsNeeded} more ${next.starsNeeded === 1 ? 'star' : 'stars'} to ${inWords(next.label)}` : '');

/**
 * The landmark a class in the sky is climbing towards: { id, label, at, near }, `near` from 0 (just past
 * the one before) to 1 (there). At the Way's end it is the Palace itself. Null for a class on the land.
 */
export function skyLandmark(row) {
    if (!THROUGH.has(row.place)) return null;
    const i = BEYOND_MARKS.findIndex((m) => row.reach < m.at);
    if (i < 0) return { ...BEYOND_MARKS[BEYOND_MARKS.length - 1], near: 1 };
    const from = i ? BEYOND_MARKS[i - 1].at : 100;
    return { ...BEYOND_MARKS[i], near: Math.min(1, Math.max(0, (row.reach - from) / (BEYOND_MARKS[i].at - from))) };
}

/** What the row says about its place, in words anyone can read aloud. '' when the road says it all. */
export function raceWords(row) {
    if (row.place === 'sealed') return 'At the Portal, but it is still locked';
    if (row.place === 'gate') return 'The Portal is open. Time to step through!';
    if (row.place === 'goal') return 'Goal reached!';
    if (row.place === 'palace') return 'Past the Portal, all the way to the Celestial Palace!';
    if (THROUGH.has(row.place)) return ['Past the Portal!', starsTo(row.next)].filter(Boolean).join(' ');
    return row.mine ? starsTo(row.next) : '';
}

const GATE = { road: 'portalFar', goal: 'portalFar', sealed: 'portalLocked' };
const SAY_CHARM = { sealed: 'padlock', road: 'star', goal: 'star', gate: 'portalOpen' };
const LANDMARK_CHARM = { moonstep: 'skyMoonstep', comet: 'skyComet', crown: 'skyCrown', aurora: 'skyAurora', palace: 'skyPalace' };
const LAND_STOPS = QUEST_MAP_ZONES.filter((z) => z.minPercent > 0).map((z) => `<span class="hv-track__stop" data-zone="${z.id}" style="--at:${z.minPercent / 100}"></span>`).join('');

function trackHtml(row, withSky) {
    const through = THROUGH.has(row.place);
    const land = through ? 1 : Math.min(1, row.reach / 100);
    const past = through ? Math.min(1, Math.max(0, (row.reach - 100) / 100)) : 0;
    const mark = skyLandmark(row);
    const landmark = mark ? `<span class="hv-track__mark" data-mark="${mark.id}" style="--at:${(mark.at - 100) / 100};--near:${mark.near.toFixed(2)}">${charmHtml(LANDMARK_CHARM[mark.id])}</span>` : '';
    const lights = withSky ? `<span class="hv-track__sky" style="--share:${past.toFixed(3)}"><i></i>${BEYOND_MARKS.filter((m) => m.id !== mark?.id).map((m) => `<span class="hv-track__light${through && row.reach >= m.at ? ' is-lit' : ''}" style="--at:${(m.at - 100) / 100}"></span>`).join('')}</span>${landmark}` : '';
    const where = row.place === 'inside' ? 'gate' : through ? 'sky' : 'land';
    return `<span class="hv-track" style="--share:${land.toFixed(3)}" aria-hidden="true"><span class="hv-bar"><i></i></span>${LAND_STOPS}${lights}<span class="hv-track__gate">${charmHtml(GATE[row.place] || 'portalOpen')}</span><span class="hv-track__run" data-on="${where}" style="--share:${(where === 'sky' ? past : land).toFixed(3)}"><span class="hv-track__rider">${classLogoHtml(row.logo || '📚')}</span></span></span>`;
}

/** The rows of the race. The sky past the Portal is drawn for everyone as soon as one class is up there. */
export function raceRowsHtml(rows) {
    const withSky = rows.some((r) => THROUGH.has(r.place));
    return `<ol class="hv-race${withSky ? ' has-sky' : ''}">${rows.map((r) => {
        const words = raceWords(r);
        return `
        <li class="${r.mine ? 'is-mine ' : ''}is-at-${r.place}${THROUGH.has(r.place) ? ' is-through' : ''}" data-morph-key="race-${esc(r.id ?? r.name)}"><span class="hv-race__place" data-place="${r.rank}">${r.rank}</span><span class="hv-race__name"><span>${esc(r.name)}</span>${r.mine ? '<small>YOURS</small>' : ''}</span><b>${r.percent}%</b>${trackHtml(r, withSky)}${words ? `<p class="hv-race__say">${charmHtml(LANDMARK_CHARM[skyLandmark(r)?.id] || SAY_CHARM[r.place])}<span>${esc(words)}</span></p>` : ''}</li>`;
    }).join('')}</ol>`;
}
