// features/realmStoryCore.mjs
// The Road story: what a class watches when it presses play on a realm's arrival card. The class's
// medallion walks this month's road on the living map, past the realms it reached before, up to
// the new one; the whole class gathers there, and the cards say what comes next.
// This module holds the words, the clock, the camera and the music. Growth leagues (Pre-Junior)
// hear the same story without a count.
// The scene: ui/modals/realmStory.js. Pure: no DOM, no Firestore. Tests: tests/realm-story.test.mjs.

import { LANTERN_STOPS, REALM_WAKING_LEAD, WORLD_H, WORLD_W, pointAtProgress } from './questWorld/worldGeometry.mjs';
import { REALM_STOPS, getRealmStop, journalMonth } from './realmMomentsCore.mjs';
import { getQuestNextStop } from './teamQuestRace.mjs';
import { isGrowthClass, marchingHeroes } from './portalStoryCore.mjs';

/** Where the medallion stands at the end, so it is inside its realm's picture (on the Crystal Realm's stair). */
export const STANDS_AT = Object.freeze({ silver: 33, gold: 60, crystal: 95 });
/** The story is about arriving: the walk ends inside the new realm, however far the class has gone since. */
const FURTHEST = { silver: 36, gold: 66, crystal: 97 };
export const ARRIVAL_VERB = Object.freeze({ silver: 'climbed up to', gold: 'marched into', crystal: 'rose to' });

const LEG_LINES = {
    silver: 'Up through the woods, to the mountain gate…',
    gold: 'Down the mountain and over the bridge, to the citadel…',
    crystal: 'Round the river bend and up the stair of light…'
};
const CHEERS = {
    silver: 'The gate stands open, and the high passes are ours!',
    gold: 'The citadel gates swing open, and the bells ring for us!',
    crystal: 'The clouds part, and the summit sparkles for us!'
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** '2026-12-04' → '4 December'. */
export function dayInWords(dateKey) {
    const [, month, day] = String(dateKey || '').split('-').map(Number);
    return MONTHS[month - 1] && day ? `${day} ${MONTHS[month - 1]}` : '';
}

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/**
 * @param {object} o
 * @param {object} o.classData
 * @param {'silver'|'gold'|'crystal'} o.realmId
 * @param {object[]} [o.roster]
 * @param {number|null} [o.pct] - the month's progress, 0–100
 * @param {number} [o.stars]
 * @param {number} [o.goal]
 * @param {string} o.monthKey - 'YYYY-MM'
 * @param {string} o.today - 'YYYY-MM-DD', the day of the stamp when the journal has none yet
 */
export function buildRealmStory({ classData, realmId, roster = [], pct = null, stars = 0, goal = 0, monthKey = '', today = '', lite = false }) {
    const stop = getRealmStop(realmId);
    if (!stop) return null;
    const growth = isGrowthClass(classData);
    const who = classData?.name || 'Our class';
    const page = journalMonth(classData, monthKey);
    const at = REALM_STOPS.indexOf(stop);
    const known = pct !== null && Number.isFinite(Number(pct));
    const standsAt = clamp(known ? Number(pct) : 0, STANDS_AT[stop.id], FURTHEST[stop.id]);
    const passed = REALM_STOPS.slice(0, at + 1).map((s) => ({
        id: s.id,
        label: s.label,
        progress: s.minPercent,
        day: dayInWords(page[s.id]?.date || (s === stop ? today : ''))
    }));
    const ahead = known && goal > 0 ? getQuestNextStop(Number(pct), stars, goal) : null;
    const after = REALM_STOPS[at + 1];
    const next = {
        id: after?.id || 'portal',
        label: after?.label || 'The Crystal Portal',
        // Only when the very next stop is the one after this realm: a class may have gone further already.
        starsNeeded: !growth && ahead && ahead.id === (after?.id || 'portal') ? ahead.starsNeeded : 0
    };
    return {
        kind: 'realm',
        variant: stop.id,
        realm: { id: stop.id, label: stop.label, named: stop.named },
        who,
        logo: classData?.logo || '📚',
        growth,
        lite: Boolean(lite),
        heroes: marchingHeroes(roster),
        passed,
        day: passed.at(-1).day,
        standsAt,
        percent: known && !growth ? Math.floor(Number(pct)) : null,
        next,
        headline: `${who} ${ARRIVAL_VERB[stop.id]}`,
        title: stop.label,
        cheer: stop.cheer,
        lines: {
            start: `${who} set out from the Bronze Meadows.`,
            legs: passed.map((s, i) => (i < at ? `${s.label}${s.day ? `, ${s.day}` : ''}` : LEG_LINES[s.id])),
            arrive: CHEERS[stop.id],
            gather: 'We walked here together, every one of us.'
        }
    };
}

// ─── The clock ───────────────────────────────────────────────────────────────

export const SET_OFF_MS = 3900;
/** A stretch walked before is a memory, told quickly; the new one takes its time. */
const PAST_LEG_MS = 3300;
const NEW_LEG_MS = 5400;
const ARRIVE_MS = 4300;
const GATHER_MS = 4300;

/** Everything that happens and when: legs { from, to, start, end }, and the beats of the frame. */
export function realmClock(story) {
    const legs = [];
    let at = SET_OFF_MS;
    let from = 0;
    story.passed.forEach((stop, i) => {
        const last = i === story.passed.length - 1;
        const to = last ? story.standsAt : stop.progress;
        const span = last ? NEW_LEG_MS : PAST_LEG_MS;
        legs.push({ id: stop.id, from, to, start: at, end: at + span, last });
        at += span;
        from = to;
    });
    const arrive = at;
    const gather = arrive + ARRIVE_MS;
    const end = gather + GATHER_MS;
    const beats = [
        { at: 0, chapter: 'is-set', line: story.lines.start },
        ...legs.map((leg, i) => ({ at: leg.start, chapter: `is-leg${i}`, line: story.lines.legs[i] })),
        { at: arrive, chapter: 'is-there', line: story.lines.arrive },
        { at: gather, chapter: 'is-together', line: story.lines.gather },
        { at: end, chapter: 'is-end', line: null }
    ];
    return { legs, arrive, gather, end, beats };
}

const smooth = (t) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };

/** How far along the road the class stands at `ms`. */
export function progressAt(clock, ms) {
    const leg = clock.legs.find((l) => ms < l.end);
    if (!leg) return clock.legs.at(-1).to;
    if (ms <= leg.start) return leg.from;
    const t = (ms - leg.start) / (leg.end - leg.start);
    // The last stretch slows as the realm comes near; the ones before it run on without a stop.
    const eased = leg.last ? (clock.legs.length > 1 ? 1 - (1 - t) ** 1.8 : smooth(t)) : leg === clock.legs[0] ? t ** 1.35 : t;
    return leg.from + (leg.to - leg.from) * eased;
}

/** When the class passes `progress` on the road, or null if it never does. */
export function whenAtProgress(clock, progress) {
    if (progress > clock.legs.at(-1).to) return null;
    let low = SET_OFF_MS;
    let high = clock.arrive;
    for (let i = 0; i < 22; i += 1) {
        const mid = (low + high) / 2;
        if (progressAt(clock, mid) < progress) low = mid; else high = mid;
    }
    return Math.round(high);
}

/** The moments the world itself answers: a lantern lights, a realm's clouds thin, then part. */
export function worldCues(story, clock = realmClock(story)) {
    const marks = [...LANTERN_STOPS, ...story.passed.flatMap((s) => [s.progress - REALM_WAKING_LEAD, s.progress])];
    return [...new Set(marks)].sort((a, b) => a - b)
        .map((progress) => ({ progress, at: whenAtProgress(clock, progress), realm: story.passed.find((s) => s.progress === progress)?.id || null }))
        .filter((cue) => cue.at !== null);
}

// ─── The camera ──────────────────────────────────────────────────────────────

/** How much of the world the camera takes in (world units across), and what it looks at in the end. */
const START_WIDE = 1000;
const WALK_WIDE = 860;
export const LAST_LOOK = Object.freeze({
    silver: Object.freeze({ x: 652, y: 232, wide: 800 }),
    gold: Object.freeze({ x: 1160, y: 470, wide: 860 }),
    crystal: Object.freeze({ x: 1372, y: 236, wide: 760 })
});

/** The camera (scale and offset in px) that shows `wide` world units round (x, y), never past the map's edge. */
export function frameOn({ x, y, wide }, width, height) {
    const scale = Math.max(width / WORLD_W, height / WORLD_H, Math.min(width / wide, height / (wide * 0.5625)));
    const keep = (value, min) => Math.min(0, Math.max(min, value));
    return { scale, x: keep(width / 2 - x * scale, width - WORLD_W * scale), y: keep(height * 0.46 - y * scale, height - WORLD_H * scale) };
}

const STEP_MS = 110;

/**
 * The whole walk as frames for one animation each: the camera's and the medallion's.
 * [{ offset (0–1), camera: {scale, x, y}, token: {x, y, hop} }], linear between them.
 */
export function walkFrames(story, clock, width, height) {
    const total = clock.gather;
    const count = Math.ceil(total / STEP_MS);
    const look = LAST_LOOK[story.realm.id];
    const spots = Array.from({ length: count + 1 }, (_, i) => pointAtProgress(progressAt(clock, (i / count) * total)));
    const reach = Math.round(900 / STEP_MS);
    return spots.map((spot, i) => {
        const ms = (i / count) * total;
        // The camera sees the bend coming: it follows the middle of the walk round this moment.
        const near = spots.slice(Math.max(0, i - reach), i + reach + 1);
        const mid = { x: near.reduce((sum, p) => sum + p.x, 0) / near.length, y: near.reduce((sum, p) => sum + p.y, 0) / near.length };
        // It opens on the realm itself, exactly as the card showed it, and glides back to the village
        // where the road began, rising on the way so the whole road is seen.
        const gliding = smooth((ms - 450) / (SET_OFF_MS - 550));
        const leaning = smooth((ms - SET_OFF_MS + 900) / 2200);
        const settling = smooth((ms - (clock.arrive - 1500)) / 2900);
        const mix = (a, b, t) => a + (b - a) * t;
        const away = Math.max(1 - gliding, settling);
        const camera = frameOn({
            x: mix(mid.x, look.x, away),
            y: mix(mid.y - 26, look.y, away),
            wide: mix(mix(START_WIDE, WALK_WIDE, leaning), look.wide, away) + Math.sin(gliding * Math.PI) * 420
        }, width, height);
        const walking = ms > SET_OFF_MS && ms < clock.arrive;
        const hop = walking ? Math.abs(Math.sin(((ms - SET_OFF_MS) / 430) * Math.PI)) * 7 * Math.min(1, (clock.arrive - ms) / 500) : 0;
        return { offset: i / count, camera, token: { x: spot.x, y: spot.y, hop } };
    });
}

// ─── The music ───────────────────────────────────────────────────────────────

const TUNES = {
    silver: { walk: ['G5', 'A5', 'B5', 'D6', 'B5', 'A5', 'G5', 'E5'], bass: ['G2', 'D2', 'E2', 'C2'], chord: ['G4', 'B4', 'D5', 'G5'], low: 'G2', top: ['D6', 'G6', 'B6', 'D7'] },
    gold: { walk: ['D5', 'F#5', 'A5', 'B5', 'A5', 'F#5', 'E5', 'D5'], bass: ['D2', 'A1', 'B1', 'G1'], chord: ['D4', 'F#4', 'A4', 'D5'], low: 'D2', top: ['A5', 'D6', 'F#6', 'A6'] },
    crystal: { walk: ['A5', 'B5', 'C#6', 'E6', 'F#6', 'E6', 'C#6', 'B5'], bass: ['A1', 'E2', 'F#2', 'D2'], chord: ['A4', 'C#5', 'E5', 'A5'], low: 'A1', top: ['E6', 'A6', 'C#7', 'E7'] }
};

/** The walk's music, in the shape audio.js#playJourneyMusic plays: { at, voice, note, length, strength }. */
export function realmNotes(story, clock = realmClock(story)) {
    const tune = TUNES[story.realm.id];
    const notes = [];
    const add = (at, voice, note, length, strength) => notes.push({ at: Math.round(at), voice, note, length, strength });
    add(250, 'brass', tune.chord.slice(0, 3), 3, 0.2);
    [0, 2, 4].forEach((n, i) => add(600 + i * 320, 'bell', tune.walk[n], 1, 0.26));
    // A light step under a tune that goes up the road with them.
    for (let at = SET_OFF_MS, i = 0; at < clock.arrive - 700; at += 430, i += 1) {
        const lift = 0.05 * Math.min(1, i / 16);
        add(at, 'mallet', tune.walk[i % 8], 0.4, 0.24 + lift);
        if (i % 2 === 0) add(at, 'boom', tune.bass[Math.floor(i / 4) % 4], 0.35, 0.3 + lift);
    }
    clock.legs.slice(0, -1).forEach((leg) => { add(leg.end, 'bell', tune.top[1], 1.2, 0.42); add(leg.end + 160, 'bell', tune.top[2], 1.2, 0.36); });
    add(clock.arrive - 900, 'whoosh', null, 1.2, 0.45);
    add(clock.arrive, 'boom', tune.low, 1.4, 0.8);
    add(clock.arrive, 'cymbal', null, 2, 0.34);
    add(clock.arrive, 'brass', tune.chord, 2.6, 0.5);
    tune.top.forEach((note, i) => add(clock.arrive + 180 + i * 170, 'bell', note, 1.2, 0.4));
    add(clock.gather, 'brass', tune.chord.slice(0, 3), 2.4, 0.26);
    tune.top.forEach((note, i) => add(clock.gather + 300 + i * 260, 'mallet', note, 0.8, 0.3));
    add(clock.end, 'brass', tune.chord, 2.6, 0.3);
    return notes.sort((a, b) => a.at - b.at);
}
