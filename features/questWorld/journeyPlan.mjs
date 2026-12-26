/**
 * The parties' journey as a race, planned on one beat. Two kinds:
 *   'whole' (a first look this month, or the footsteps button): dusk falls, a light climbs the
 *   road and stops at every milestone to say what it is, the clouds close over the road again,
 *   everyone comes in and lines up, "Ready, steady, go!";
 *   'since': only the parties that moved race on, from where the class last saw them.
 * It has two acts: the road to the Portal, then the Starward Way for the parties
 * beyond it (they run the road like everyone else, step through, and burst out of the light
 * into the Crystal Sky one after another before they climb). It ends
 * on its hero, wherever that is, and then shows the view the class started from.
 * Each party moves at its real pace: the fastest run, others jog or walk. They come home
 * one after another; the two that lead are left to a duel, neck and neck until one stops.
 * Pure: when everything happens and which notes are played.
 * journeyShow.js puts it on the map, audio.js plays the notes, raceMemory.mjs says what moved.
 */

import { beyondPoint } from './starwardWay.mjs';
import { pointAtProgress } from './worldGeometry.mjs';

export const BEAT = 460;
const GATES = [0, 30, 60, 85, 100];
const MILESTONES = ['bronze', 'silver', 'gold', 'crystal', 'portal'];
/** In beats: how long a milestone is presented, and how much of that the light needs to get there. */
const PRESENT = 5;
const TRAVEL = 1.5;
/** In beats, between two parties bursting into the sky. */
const RISE = 4;
const REALM_AT = { 30: 'silver', 60: 'gold', 85: 'crystal' };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const beat = (n) => Math.round(n * BEAT);

/** How a party moves, by its pace (0–1, against the fastest), and how long one step takes. */
export const GAITS = Object.freeze({ run: 200, jog: 280, walk: 400 });
export const gaitFor = (pace) => (pace >= 0.8 ? 'run' : pace >= 0.45 ? 'jog' : 'walk');

/**
 * How much of its road a party has covered at time `t` (0–1): it surges and eases,
 * each party in its own rhythm, so places change on the way as in a real race.
 */
export function raceCurve(t, step = 0) {
    const waves = 2 + (step % 2);
    const push = 0.3 * (step % 3 === 1 ? -1 : 1);
    return clamp(t + (push * Math.sin(2 * Math.PI * waves * t)) / (2 * Math.PI * waves), 0, 1);
}

// One percent of the road is not the same distance everywhere, so runners move by distance: their pace
// never jumps where one realm ends and the next begins. MILES[i] = how far reach i / 4 lies along the way.
const MILES = [0];
{
    const spot = (reach) => (reach <= 100 ? pointAtProgress(reach) : beyondPoint(reach));
    for (let i = 1; i <= 800; i += 1) {
        const [a, b] = [i > 400 && i <= 401 ? beyondPoint(100) : spot((i - 1) / 4), spot(i / 4)];
        MILES.push(MILES[i - 1] + Math.max(0.01, Math.hypot(b.x - a.x, b.y - a.y)));
    }
}
/** Distance along the whole way for a reach (0–200), and back. */
const along = (reach) => { const i = clamp(reach, 0, 200) * 4; const k = Math.min(799, Math.floor(i)); return MILES[k] + (MILES[k + 1] - MILES[k]) * (i - k); };
const reachAt = (miles) => {
    let low = 0;
    let high = 800;
    while (high - low > 1) { const mid = (low + high) >> 1; if (MILES[mid] <= miles) low = mid; else high = mid; }
    return (low + (miles - MILES[low]) / (MILES[high] - MILES[low])) / 4;
};
/** Sets off and comes to rest softly, steady in between. */
const soft = (t) => {
    const [a, b] = [0.1, 0.14];
    const top = 1 / (1 - (a + b) / 2);
    if (t < a) return (top * t * t) / (2 * a);
    return t > 1 - b ? 1 - (top * (1 - t) ** 2) / (2 * b) : top * (t - a / 2);
};

/** Where everyone lines up: rows of three behind the start of the road (world units). */
export function startGrid(count) {
    const columns = Math.ceil(count / 3);
    const gap = columns > 1 ? Math.min(100, 250 / (columns - 1)) : 0;
    return Array.from({ length: count }, (_, i) => {
        const column = Math.floor(i / 3);
        const inColumn = Math.min(3, count - column * 3);
        return { x: Math.round(320 - column * gap - (i % 3) * 14), y: Math.round(742 + ((i % 3) - (inColumn - 1) / 2) * 92) };
    });
}

/** A smooth curve through [x, y] points that never turns back (monotone cubic). */
function through(points, x) {
    const n = points.length - 1;
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n][0]) return points[n][1];
    const slope = (i) => (points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]);
    const lean = (i) => {
        // At rest before it starts and after it ends.
        if (i === 0 || i === n) return 0;
        const [a, b] = [slope(i - 1), slope(i)];
        return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    };
    let i = 0;
    while (x > points[i + 1][0]) i += 1;
    const wide = points[i + 1][0] - points[i][0];
    const t = (x - points[i][0]) / wide;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * points[i][1] + (t3 - 2 * t2 + t) * wide * lean(i) + (3 * t2 - 2 * t3) * points[i + 1][1] + (t3 - t2) * wide * lean(i + 1);
}

/** How much of its leg a party has covered at time `t` (0–1). A duellist follows the duel's own course. */
export const shareAt = (leg, t) => {
    if (t <= 0) return 0;
    if (t >= 1 || leg.to - leg.from < 0.01) return Math.min(1, t);
    const share = leg.course ? clamp(through(leg.course, t), 0, 1) : raceCurve(soft(t), leg.step);
    const [start, end] = [along(leg.from), along(leg.to)];
    return clamp((reachAt(start + (end - start) * share) - leg.from) / (leg.to - leg.from), 0, 1);
};
const spotAt = (leg, ms) => leg.from + (leg.to - leg.from) * shareAt(leg, clamp((ms - leg.at) / leg.duration, 0, 1));

/** Gives every leg its time: all start together, the furthest-moving party is the quickest. */
function timeLegs(legs, startBeat, longest, most) {
    const weight = (leg) => { const pace = most > 0 ? leg.pull / most : 0; return { pace, raw: (along(leg.to) - along(leg.from)) / (0.5 + 0.5 * pace) }; };
    const top = Math.max(...legs.map((leg) => weight(leg).raw), 0);
    return legs.map((leg, step) => {
        const { pace, raw } = weight(leg);
        const beats = top > 0 ? Math.max(Math.min(1.5, longest), (longest * raw) / top) : 1;
        return finish({ ...leg, step, pace, gait: gaitFor(pace) }, startBeat, startBeat + beats);
    });
}
const finish = (leg, from, to) => ({ ...leg, beat: from, endBeat: to, at: beat(from), duration: beat(to) - beat(from), arrives: beat(to) });

/** Arrivals one after another, so each gets its moment. Those who go on through the Portal arrive as a group. */
function spaceOut(legs) {
    const gap = clamp(26 / Math.max(1, legs.length), 1.8, 4.6);
    let last = -Infinity;
    let before = null;
    return [...legs].sort((a, b) => a.endBeat - b.endBeat || (a.key < b.key ? -1 : 1)).map((leg) => {
        last = Math.max(leg.endBeat, last + (before?.group && leg.group ? 0.8 : gap));
        before = leg;
        return finish(leg, leg.beat, last);
    });
}

/** How long the duel lasts, in beats. */
const DUEL = 11;
/** In beats: how long a line about a milestone needs before the duel may begin. */
const NEWS = 6;
/** "Steady" follows "Ready" after this many beats. */
const STEADY = 1.5;
/**
 * The two in front, when there is something to be decided between them: both started level
 * (a first race), or the one that ends in front had to come from behind the other's place.
 */
function findDuel(entries, whole) {
    const [a, b] = [...entries].sort((x, y) => y.to - x.to || (y.logicalReach ?? y.to) - (x.logicalReach ?? x.to) || x.from - y.from);
    if (!b || !a.moved) return null;
    const sky = Boolean(a.up && b.up);
    // One beyond, the other on the road: the road decides it.
    const floor = sky ? 100 : 0;
    const meet = sky ? b.to : Math.min(100, b.to);
    const start = (e) => Math.max(floor, whole ? 0 : e.from);
    if (meet - start(a) < (whole ? 4 : 2) || start(a) > start(b) + 0.05) return null;
    return { act: sky ? 'sky' : 'road', a: a.key, b: b.key, meet, tie: (a.logicalReach ?? a.to) === (b.logicalReach ?? b.to), standing: !whole && !(b.moved && meet - start(b) >= 0.05), from: { a: start(a), b: start(b) } };
}

/** The duel's course for one of the two: [share of its time, share of its way]. */
function duelCourse(duel, side, { to, lead, rest, others }) {
    const { meet, from, standing } = duel;
    const level = from.a === from.b;
    // Where each is when the duel begins: past most of the others, with road enough left for a fight.
    const near = level ? Math.max(from.a + (meet - from.a) * 0.5, Math.min(others + (meet - others) * 0.3, meet - 10)) : null;
    const opens = (who) => (lead <= 0 ? from[who] : level ? near : from[who] + (meet - from[who]) * 0.35);
    const mine = opens(side);
    const swing = Math.min(1.1, (meet - Math.max(opens('a'), standing ? 0 : opens('b'))) * 0.09);
    const rival = (u) => opens('b') + (meet - opens('b')) * u;
    const line = (u) => {
        if (standing) return u < 0.5 ? mine + (meet - mine) * 1.4 * u : meet - (meet - mine) * 0.6 * (1 - u);
        if (side === 'b' || level) return rival(u);
        return u < 0.5 ? mine + (rival(0.5) - mine) * (u / 0.5) : rival(u);
    };
    const points = [[0, from[side]]];
    if (lead > 0) {
        if (level) points.push([lead * 0.5, from.a + (mine - from.a) * 0.5 + (side === 'a' ? -swing : swing)]);
        points.push([lead, mine]);
    }
    // They change places all the way, and the one who will lose is in front at the last.
    [[0.25, 1], [0.5, -1], [0.72, 1], [0.9, -1]].forEach(([u, way]) => {
        const wave = standing || (!level && u < 0.5) ? 0 : swing * way * (side === 'a' ? 1 : -1);
        points.push([lead + DUEL * u, line(u) + wave]);
    });
    points.push([lead + DUEL, meet]);
    if (rest > 0) points.push([lead + DUEL + rest, to]);
    let high = points[0][1];
    const end = points.at(-1)[0];
    const way = along(to) - along(from[side]) || 1;
    return points.map(([at, spot]) => { high = Math.max(high, Math.min(spot, at > lead + DUEL ? to : meet)); return [at / end, (along(high) - along(from[side])) / way]; });
}

/** One act: the others come home one by one, then the two in front fight it out. */
function planAct(legs, duel, startBeat, longest, wait = 0) {
    const isIn = (leg) => duel && (leg.key === duel.a || leg.key === duel.b);
    const others = legs.filter((leg) => !isIn(leg));
    let timed = timeLegs(duel ? others : legs, startBeat, longest, Math.max(...legs.map((leg) => leg.pull), 0));
    timed = spaceOut(timed);
    const home = Math.max(startBeat, ...timed.map((leg) => leg.endBeat));
    if (!duel) return { legs: timed, end: home };
    const lead = Math.max(others.length ? home - startBeat + 4.5 : 0, duel.from.a === duel.from.b ? Math.min(longest, 7) : 0) + wait;
    const open = startBeat + lead;
    const reached = Math.max(duel.from.a, ...others.map((leg) => leg.to));
    let end = open + DUEL;
    ['b', 'a'].forEach((side) => {
        const leg = legs.find((l) => l.key === duel[side]);
        if (!leg || (side === 'b' && duel.standing)) return;
        const rest = leg.to > duel.meet ? clamp(2 + (leg.to - duel.meet) / 10, 2.5, 6) : 0;
        const run = finish({ ...leg, step: timed.length, pace: 1, gait: 'run', side: side === 'a' ? 1 : -1, solo: duel.standing }, startBeat, open + DUEL + rest);
        timed.push({ ...run, course: duelCourse(duel, side, { to: leg.to, lead, rest, others: reached }) });
        end = Math.max(end, run.endBeat);
    });
    return { legs: timed, end, open };
}

/** When one party passes another for good (moving or standing): [{ at, by, over }]. */
export function findOvertakes(legs, standing = []) {
    const found = [];
    const others = [...legs, ...standing.map((s) => ({ ...s, from: s.at, to: s.at, at: 0, duration: 1, step: 0 }))];
    legs.forEach((a) => others.forEach((b) => {
        if (a.key === b.key || a.from >= b.from - 0.05 || a.to <= b.to + 0.05) return;
        for (let ms = a.arrives; ms > a.at; ms -= 40) {
            if (spotAt(a, ms) <= spotAt(b, ms)) { found.push({ at: ms, by: a.key, over: b.key }); return; }
        }
    }));
    return found.sort((x, y) => x.at - y.at);
}

/**
 * @param {{ key, from, to, up, moved }[]} entries everyone, on the 0–200 scale (raceMemory.mjs)
 * @param {{ kind: 'whole'|'since', hero: string, endView: 'land'|'sky', style?: string, own?: { key, style }|null }} options
 *   style and own as raceMemory.mjs#raceStory tells them: how the hero is celebrated, and whose own moment follows
 */
export function planJourney(entries, { kind = 'whole', hero = null, endView = 'land', style = 'first', own = null } = {}) {
    const whole = kind === 'whole';
    const road = entries
        .filter((e) => whole || (e.moved && e.from < 100))
        .map((e) => ({ key: e.key, from: whole ? 0 : e.from, to: Math.min(100, e.to), pull: whole ? e.to : e.to - e.from }))
        .filter((leg) => whole || leg.to - leg.from >= 0.05)
        .sort((a, b) => a.pull - b.pull);
    const climb = entries
        .filter((e) => e.up && (whole || e.moved))
        .map((e) => { const from = Math.max(100, whole ? 0 : e.from); return { key: e.key, from, to: Math.max(from, e.to), pull: e.to - from }; })
        .sort((a, b) => a.pull - b.pull);
    const duel = findDuel(entries, whole);
    const over = new Set(entries.filter((e) => e.up).map((e) => e.key));
    if (whole && duel?.act !== 'road' && over.size > 1) {
        // They all step beyond: on the road they stay together, so it tells nothing.
        const pull = Math.max(...road.map((leg) => leg.pull));
        road.filter((leg) => over.has(leg.key)).forEach((leg) => { leg.pull = pull; leg.group = true; });
        road.sort((a, b) => a.pull - b.pull);
    }
    const startView = road.length || endView === 'land' ? 'land' : 'sky';
    const known = Math.min(100, Math.max(0, ...entries.map((e) => e.to)));
    const knownBefore = whole ? 0 : Math.min(100, Math.max(0, ...entries.map((e) => e.from)));

    // ── Act one: the road ──
    // Every milestone of the road, always all five: how far anyone has come is for the race to tell.
    const milestones = whole ? MILESTONES.map((id, i) => {
        const from = 3 + i * PRESENT;
        const shown = i ? from + TRAVEL : from;
        return { id, gate: GATES[i], from: GATES[Math.max(0, i - 1)], beat: shown, at: beat(shown), sets: beat(from), travel: beat(TRAVEL) };
    }) : [];
    const lineUpBeat = whole ? 3 + MILESTONES.length * PRESENT + 1.5 : null;
    const entering = (place) => lineUpBeat + 1.5 + place * Math.min(0.8, 6 / Math.max(1, road.length));
    const readyBeat = whole ? Math.ceil(entering(road.length - 1) + 3) : null;
    const goBeat = whole ? readyBeat + 4 : road.length > 1 ? 6 : 5;
    const furthest = Math.max(0, ...road.map((leg) => leg.to - leg.from));
    const longest = whole ? (furthest > 0 ? 5 + Math.round((furthest / 100) * 13) : 1) : clamp(5 + Math.round((furthest / 100) * 13), 5, 16);
    const roadDuel = duel?.act === 'road' ? duel : null;
    // The news of a milestone is read in peace: when the two in front reach one just as their duel
    // would begin, the duel waits a little.
    const collides = (act) => roadDuel && act.legs.some((leg) => leg.side && GATES.slice(1, 4).some((gate) => (
        leg.from < gate && leg.to >= gate && spotAt(leg, beat(act.open - NEWS)) < gate && spotAt(leg, beat(act.open)) >= gate
    )));
    let roadAct = road.length ? planAct(road, roadDuel, goBeat, longest) : null;
    for (let wait = 1; roadAct && wait <= 5 && collides(roadAct); wait += 1) {
        const later = planAct(road, roadDuel, goBeat, longest, wait);
        if (wait < 5 || !collides(later)) roadAct = later;
        else roadAct = planAct(road, roadDuel, goBeat, longest);
    }
    let runs = roadAct?.legs || [];
    if (whole) {
        // The line-up tells nobody who is ahead: it follows the parties' keys, not their places.
        const places = runs.map((run) => run.key).sort();
        const grid = startGrid(runs.length);
        runs = runs.map((run) => {
            const place = places.indexOf(run.key);
            return { ...run, place, start: grid[place], enters: beat(entering(place)) };
        });
    }
    runs = runs.map((run) => ({ ...run, through: over.has(run.key) && run.to >= 100 }));
    const roadEnd = roadAct?.end || 0;
    let duelBeat = roadAct?.open ?? null;

    // The first party over each gate that nobody had reached when the class last looked; and each party's own new realm.
    const gates = [];
    runs.forEach((run) => GATES.slice(1, 4).filter((gate) => run.from < gate && run.to >= gate).forEach((gate) => {
        let ms = run.at;
        while (ms < run.arrives && spotAt(run, ms) < gate) ms += 20;
        gates.push({ gate, realm: REALM_AT[gate], key: run.key, at: Math.min(ms, run.arrives), first: false });
    }));
    gates.sort((a, b) => a.at - b.at);
    GATES.slice(1, 4).forEach((gate) => { const front = gates.find((g) => g.gate === gate); if (front && gate > knownBefore) front.first = true; });

    // ── Act two: beyond the Portal ──
    const views = [];
    let view = startView;
    const turnTo = (next, at) => { if (next !== view) { views.push({ view: next, at: beat(at), beat: at }); view = next; } };
    let climbs = [];
    let last = roadEnd;
    let climbBeat = null;
    let entrance = null;
    if (climb.length) {
        // Fresh through the Portal: each bursts out of its light into the sky, in no telling order.
        const fresh = climb.filter((leg) => leg.from <= 100).map((leg) => leg.key).sort();
        const sets = runs.length ? roadEnd + (fresh.length ? 4.5 : 3) : view === 'land' ? 4 : 2;
        turnTo('sky', sets);
        const opens = sets + (views.length ? 3.5 : 1.5);
        const each = Math.min(RISE, 14 / Math.max(1, fresh.length));
        if (fresh.length) {
            entrance = {
                at: beat(sets), beat: sets, warp: views.length > 0, opens: beat(opens), opensBeat: opens,
                rises: fresh.map((key, place) => ({ key, place, of: fresh.length, beat: opens + 1 + place * each, at: beat(opens + 1 + place * each), duration: beat(2.6) }))
            };
        }
        climbBeat = Math.ceil(entrance ? entrance.rises.at(-1).beat + 5.5 : opens);
        const highest = Math.max(...climb.map((leg) => leg.to - leg.from));
        const beats = clamp(4 + Math.round((highest / 100) * 10), 4, 14);
        const skyAct = planAct(climb, duel?.act === 'sky' ? duel : null, climbBeat, beats);
        climbs = skyAct.legs;
        duelBeat = skyAct.open ?? duelBeat;
        last = skyAct.end;
    }
    // The finale is where its hero stands.
    const heroUp = over.has(hero) && climbs.some((leg) => leg.key === hero);
    const heroView = heroUp ? 'sky' : runs.some((run) => run.key === hero) ? 'land' : view;
    let finaleBeat = last;
    if (heroView !== view) { turnTo(heroView, last + 4); finaleBeat = Math.ceil(last + 8); }
    let rest = whole ? 9 : 7;
    // Then the class in view has its own moment, where it stands.
    let ownBeat = null;
    const ownUp = own && entries.some((e) => e.key === own.key && e.up);
    if (own) {
        const away = view !== (ownUp ? 'sky' : 'land');
        turnTo(ownUp ? 'sky' : 'land', finaleBeat + 5);
        ownBeat = Math.ceil(finaleBeat + (away ? 9 : 6));
        rest = ownBeat - finaleBeat + 8;
    }
    let endBeat = finaleBeat + rest;
    if (endView !== view) { turnTo(endView, finaleBeat + rest); endBeat += 3; }

    const roadStand = entries.filter((e) => !runs.some((run) => run.key === e.key)).map((e) => ({ key: e.key, at: Math.min(100, e.from) }));
    const skyStand = entries.filter((e) => e.up && !climbs.some((leg) => leg.key === e.key)).map((e) => ({ key: e.key, at: e.to }));
    const overtakes = whole ? [] : [...findOvertakes(runs, roadStand), ...findOvertakes(climbs, skyStand)]
        // The duel tells its own.
        .filter((o) => !duel || o.by !== duel.a || o.over !== duel.b);
    return {
        duel: duel && { ...duel, beat: duelBeat, at: beat(duelBeat), endBeat: duelBeat + DUEL, end: beat(duelBeat + DUEL) },
        kind, startView, endView, milestones, entrance, lineUpBeat, lineUp: lineUpBeat === null ? null : beat(lineUpBeat), runs, climbs, gates, overtakes, views, known, knownBefore, heroView,
        readyBeat, ready: readyBeat === null ? null : beat(readyBeat), steady: readyBeat === null ? null : beat(readyBeat + STEADY), goBeat, go: beat(goBeat), roadEndBeat: roadEnd, roadEnd: beat(roadEnd),
        climbBeat, climb: climbBeat === null ? null : beat(climbBeat), climbEndBeat: climbs.length ? last : null,
        style, own: own && { ...own, up: Boolean(ownUp), beat: ownBeat, at: beat(ownBeat) },
        finaleBeat, finale: beat(finaleBeat), total: beat(endBeat)
    };
}

/**
 * The lines to call out during the race, never two at once: overtakes, new realms and
 * parties stepping through the Portal, the class in view first when they collide.
 */
export function raceCalls(plan, entries) {
    const by = new Map(entries.map((e) => [e.key, e]));
    const mine = (key) => (by.get(key)?.mine ? 2 : 0);
    const calls = [
        ...plan.overtakes.map((o) => ({ at: o.at, weight: 2 + mine(o.by) + mine(o.over), kind: 'overtake', by: o.by, over: o.over })),
        ...plan.gates.filter((g) => plan.kind === 'since' || g.first).map((g) => ({ at: g.at, weight: (g.first ? 3 : 1) + mine(g.key), kind: 'realm', by: g.key, realm: g.realm })),
        ...plan.runs.filter((run) => run.through).map((run) => ({ at: run.arrives, weight: 4 + mine(run.key), kind: 'portal', by: run.key }))
    ].filter((call) => !plan.duel || call.at <= plan.duel.at - BEAT * NEWS || call.at > plan.duel.end + BEAT)
        .sort((a, b) => b.weight - a.weight || a.at - b.at);
    const room = BEAT * 5;
    const kept = [];
    calls.forEach((call) => { if (kept.every((other) => Math.abs(other.at - call.at) >= room) && Math.abs(plan.finale - call.at) >= room / 2) kept.push(call); });
    return kept.sort((a, b) => a.at - b.at);
}

// ── The music, in D ───────────────────────────────────────────────────────
const CHORDS = [
    { low: 'D2', pad: ['D4', 'F#4', 'A4'], run: ['D5', 'A5', 'F#5', 'A5'] },
    { low: 'A1', pad: ['C#4', 'E4', 'A4'], run: ['C#5', 'A5', 'E5', 'A5'] },
    { low: 'B1', pad: ['D4', 'F#4', 'B4'], run: ['D5', 'B5', 'F#5', 'B5'] },
    { low: 'G1', pad: ['D4', 'G4', 'B4'], run: ['D5', 'B5', 'G5', 'B5'] }
];
/** The racing song: [beat, note, beats]. */
const SONG = [
    [0, 'D5', 1.5], [1.5, 'E5', 0.5], [2, 'F#5', 1], [3, 'A5', 1],
    [4, 'A5', 1.5], [5.5, 'G5', 0.5], [6, 'E5', 2],
    [8, 'F#5', 1.5], [9.5, 'G5', 0.5], [10, 'A5', 1], [11, 'B5', 1],
    [12, 'B5', 1], [13, 'A5', 1], [14, 'G5', 1], [15, 'E5', 1]
];
const GATE_CHORDS = {
    bronze: ['D4', 'F#4', 'A4'], silver: ['G4', 'B4', 'D5'], gold: ['A4', 'C#5', 'E5'], crystal: ['B4', 'D5', 'F#5'], portal: ['D5', 'F#5', 'A5']
};
const CLIMB = ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6', 'B6', 'D7', 'E7', 'F#7', 'A7', 'B7', 'D8'];
const CALLS = ['D6', 'E6', 'F#6', 'A6', 'B6', 'D7', 'E7', 'F#7'];

/** How each place sounds, from its own beat: always bright, never the same tune twice. */
const HONOURS = {
    // Another party's win: a short salute.
    leader: [
        [0, 'boom', 'D2', 1, 0.9], [0, 'cymbal', null, 2, 0.45], [0, 'brass', ['D4', 'F#4', 'A4'], 0.4, 0.7], [0.5, 'brass', ['F#4', 'A4', 'D5'], 1.8, 0.75],
        [0.5, 'bell', 'D6', 0.9, 0.45], [0.75, 'bell', 'F#6', 0.9, 0.45], [1, 'bell', 'A6', 1.2, 0.45]
    ],
    // Silver: a harp runs up and a horn answers, in G and home to D.
    second: [
        [0, 'whoosh', null, 0.8, 0.4], [0, 'boom', 'G1', 0.9, 0.7], [0, 'brass', ['D4', 'G4', 'B4'], 1.9, 0.45],
        [0, 'mallet', 'G5', 0.5, 0.5], [0.25, 'mallet', 'B5', 0.5, 0.5], [0.5, 'mallet', 'D6', 0.5, 0.52], [0.75, 'mallet', 'G6', 0.8, 0.55],
        [1, 'horn', 'B4', 0.45, 0.6], [1.5, 'horn', 'D5', 0.45, 0.65], [2, 'horn', 'F#5', 1.8, 0.7],
        [2, 'boom', 'D2', 1, 0.8], [2, 'cymbal', null, 2, 0.35], [2, 'brass', ['D4', 'F#4', 'A4'], 2.4, 0.6],
        [2.25, 'bell', 'A6', 0.9, 0.42], [2.75, 'bell', 'F#6', 0.9, 0.38], [3.25, 'bell', 'A6', 0.9, 0.4], [3.75, 'bell', 'D7', 1.4, 0.42]
    ],
    // Bronze: a merry skip on the wood, a warm horn low down.
    third: [
        [0, 'boom', 'A1', 0.6, 0.7], [0, 'horn', 'A4', 0.6, 0.6], [0.75, 'horn', 'B4', 0.2, 0.55], [1, 'horn', 'A4', 0.45, 0.6], [1.5, 'horn', 'F#4', 0.45, 0.6], [2, 'horn', 'D5', 1.6, 0.68],
        [0, 'block', 'D5', 0.1, 0.4], [0.5, 'block', 'A5', 0.1, 0.35], [0.75, 'block', 'A5', 0.1, 0.35], [1, 'block', 'D5', 0.1, 0.4], [1.5, 'block', 'A5', 0.1, 0.35], [1.75, 'block', 'A5', 0.1, 0.35],
        [0, 'brass', ['C#4', 'E4', 'A4'], 1.8, 0.4], [2, 'brass', ['D4', 'F#4', 'A4'], 2.2, 0.52], [2, 'boom', 'D2', 0.9, 0.8],
        [2, 'mallet', 'D5', 0.4, 0.45], [2.5, 'mallet', 'F#5', 0.4, 0.45], [3, 'mallet', 'A5', 0.4, 0.45], [3.5, 'mallet', 'D6', 0.9, 0.48]
    ],
    // The road goes on: steady steps under a tune that keeps climbing.
    onward: [
        ...[0, 1, 2, 3].map((n) => [n, 'boom', n % 2 ? 'A1' : 'D2', 0.4, 0.42 + n * 0.06]),
        [0, 'brass', ['G3', 'B3', 'D4'], 1.9, 0.34], [2, 'brass', ['A3', 'C#4', 'E4'], 1.9, 0.38], [4, 'brass', ['D4', 'F#4', 'A4'], 2.4, 0.46], [4, 'boom', 'D2', 1, 0.7],
        ...['D5', 'E5', 'G5', 'B5', 'A5', 'C#6', 'E6', 'A6'].map((note, i) => [i / 2, 'mallet', note, 0.6, 0.3 + i * 0.025]),
        [4, 'bell', 'F#6', 1, 0.4], [4.5, 'bell', 'A6', 1, 0.4], [5, 'bell', 'D7', 1.4, 0.42]
    ]
};

/** Every note of the show in order: { at (ms), voice, note, length (seconds), strength (0–1) }. */
export function journeyNotes(plan) {
    const notes = [];
    const whole = plan.kind === 'whole';
    const s = (beats) => (beats * BEAT) / 1000;
    const add = (at, voice, note, beats, strength) => notes.push({ at: Math.round(at * BEAT), voice, note, length: s(beats), strength });
    const roll = (from, count, top) => { for (let i = 0; i < count; i += 1) add(from + i / 8, 'snare', null, 0.08, 0.08 + (i / count) ** 2 * top); };
    // The race: a gallop on the drum, light feet on the wood.
    const gallop = (from, to, strong) => {
        const bars = Math.floor(to - from);
        for (let i = 0; i < bars; i += 1) {
            const chord = CHORDS[Math.floor(i / 4) % 4];
            const at = from + i;
            const grow = strong + (1 - strong) * (i / Math.max(1, bars));
            add(at, 'boom', chord.low, 0.4, 0.75 * grow);
            add(at + 0.5, 'snare', null, 0.08, 0.3 * grow);
            add(at + 0.75, 'snare', null, 0.08, 0.4 * grow);
            if (i % 4 === 0 && (i || !whole)) add(at, 'brass', chord.pad, Math.min(3.8, bars - i), 0.26 * grow);
            for (let k = 0; k < 4; k += 1) add(at + k / 4, 'block', k % 2 ? 'G5' : 'D5', 0.1, (k % 2 ? 0.16 : 0.26) * grow);
            for (let k = 0; k < 2; k += 1) add(at + k / 2, 'mallet', chord.run[(i * 2 + k) % 4], 0.4, 0.28 * grow);
        }
    };
    if (whole) {
        // Dusk: a low drum far off and a roll that swells.
        add(0, 'boom', 'D1', 1, 0.6);
        add(0, 'brass', ['D3', 'A3'], 2, 0.3);
        roll(0.5, 12, 0.4);
        // The light climbs the road: a run of bells, a chord as each realm wakes.
        let rung = 0;
        plan.milestones.forEach((stop, n) => {
            const chord = GATE_CHORDS[stop.id];
            const last = n === plan.milestones.length - 1;
            // Quick steps up while the light travels, then a chord to stand still on.
            for (let i = 0; n && i < TRAVEL * 4; i += 1) { add(stop.beat - TRAVEL + i / 4, 'bell', CLIMB[Math.min(CLIMB.length - 1, Math.floor(rung / 2))], 0.4, 0.24); rung += 1; }
            add(stop.beat, 'boom', 'D2', 0.8, 0.8);
            add(stop.beat, 'brass', chord, 3.2, last ? 0.55 : 0.42);
            if (last) add(stop.beat, 'cymbal', null, 2, 0.45);
            chord.forEach((note, i) => add(stop.beat + i / 4, 'bell', note.replace(/\d/, (d) => Number(d) + 1), 1, 0.45));
            [1.5, 2, 2.5].forEach((at, i) => add(stop.beat + at, 'mallet', chord[i], 0.5, 0.22));
        });
        // The clouds close again. Everyone comes in to a side drum, one note each as they find their place.
        add(plan.lineUpBeat, 'whoosh', null, 1.4, 0.35);
        for (let at = Math.ceil(plan.lineUpBeat + 1); at < plan.readyBeat - 0.5; at += 1) { add(at, 'boom', 'D2', 0.3, 0.35); add(at, 'snare', null, 0.1, 0.3); add(at + 0.5, 'snare', null, 0.08, 0.18); add(at + 0.75, 'snare', null, 0.08, 0.2); }
        plan.runs.forEach((run) => add(run.enters / BEAT + 2, 'mallet', CLIMB[run.place % 8], 0.5, 0.45));
        // Ready, steady, go!
        [0, 1].forEach((i) => { add(plan.readyBeat + i * STEADY, 'boom', 'D2', 0.6, 0.8); add(plan.readyBeat + i * STEADY, 'bell', 'A5', 0.6, 0.6); });
    } else {
        // "Meanwhile…": three rising bells over a soft chord.
        add(0, 'boom', 'D2', 0.8, 0.6);
        add(0, 'brass', ['D4', 'A4'], 2, 0.3);
        ['A5', 'D6', 'F#6'].forEach((note, i) => add(0.25 + i * 0.25, 'bell', note, 0.9, 0.4 + i * 0.08));
    }
    if (plan.runs.length) {
        roll(plan.goBeat - 1, 8, 0.4);
        add(plan.goBeat, 'whoosh', null, 0.8, whole ? 0.6 : 0.4);
        add(plan.goBeat, 'bell', ['D6', 'F#6', 'A6'], 1.2, whole ? 0.7 : 0.5);
        if (whole) { add(plan.goBeat, 'cymbal', null, 2, 0.7); add(plan.goBeat, 'brass', ['D4', 'F#4', 'A4', 'D5'], 0.9, 0.8); }
        gallop(plan.goBeat, plan.duel?.act === 'road' ? plan.duel.beat : plan.roadEndBeat, 0.6);
        SONG.forEach(([at, note, beats]) => {
            if (plan.goBeat + at + beats <= (plan.duel?.act === 'road' ? plan.duel.beat : plan.roadEndBeat)) add(plan.goBeat + at, 'horn', note.replace(/\d/, (n) => n - 1), beats * 0.85, 0.42);
        });
        if (plan.duel?.act === 'road') gallop(plan.duel.endBeat, plan.roadEndBeat, 1);
    }
    // Through the Portal and up the Way: high, light and wide.
    plan.views.forEach(({ beat: at, view }) => {
        if (view === 'sky' && plan.entrance) return;
        add(at, 'whoosh', null, 1.6, 0.5);
        const run = ['D5', 'A5', 'D6', 'F#6', 'A6', 'D7'];
        (view === 'sky' ? run : [...run].reverse()).forEach((note, i) => add(at + i / 4, 'bell', note, 0.9, 0.3));
    });
    if (plan.entrance) {
        const { beat: white, opensBeat, warp, rises } = plan.entrance;
        if (warp) {
            // Into the light: everything rises and swells, one breath of quiet, and the sky opens.
            for (let i = 0; i < 16; i += 1) add(white - 2.5 + i / 8, 'bell', CLIMB[i], 0.5, 0.12 + i * 0.025);
            roll(white - 2, 16, 0.45);
            add(white - 1, 'whoosh', null, 1.6, 0.75);
            add(white, 'boom', 'D1', 1.6, 1);
        }
        add(opensBeat - 1.5, 'cymbal', null, 3, 0.6);
        add(opensBeat - 1.5, 'brass', ['D4', 'A4', 'E5'], 2.2, 0.5);
        add(opensBeat + 0.75, 'brass', ['E4', 'B4', 'F#5'], 2.2, 0.45);
        rises.forEach((rise, n) => {
            add(rise.beat, 'whoosh', null, 0.8, 0.65);
            add(rise.beat, 'boom', 'D2', 0.6, 0.7);
            ['A5', 'D6', 'F#6', 'A6', 'D7'].forEach((note, i) => add(rise.beat + i / 8, 'bell', note, 0.6, 0.35));
            add(rise.beat + 1, 'brass', CHORDS[n % 4].pad, 1.2, 0.5);
            add(rise.beat + 1, 'bell', ['D6', 'F#6', 'A6'], 1.2, 0.55);
        });
    }
    if (plan.climbs.length) {
        const bars = Math.floor(plan.climbEndBeat - plan.climbBeat);
        for (let i = 0; i < bars; i += 1) {
            const chord = CHORDS[Math.floor(i / 2) % 4];
            const at = plan.climbBeat + i;
            // Hushed while the two in front fight it out.
            if (plan.duel?.act === 'sky' && at > plan.duel.beat - 1 && at < plan.duel.endBeat) continue;
            if (i % 2 === 0) { add(at, 'brass', chord.pad, Math.min(1.9, bars - i), 0.3); add(at, 'boom', chord.low, 0.6, 0.5); }
            for (let k = 0; k < 4; k += 1) add(at + k / 4, 'mallet', CLIMB[Math.min(CLIMB.length - 4, Math.floor(i / 2) + [0, 2, 3, 2][k])], 0.4, 0.3);
            add(at + 0.5, 'bell', CLIMB[Math.min(CLIMB.length - 1, 5 + i)], 0.8, 0.26);
        }
    }
    // The duel: a heart beats under a chord that creeps upwards, the clock ticks, a roll swells,
    // everything holds its breath, and then one of them goes on.
    if (plan.duel) {
        const { beat: open, endBeat: shut, tie } = plan.duel;
        const span = shut - open;
        for (let i = 0; i < span; i += 1) {
            const grow = 0.5 + 0.5 * (i / span);
            add(open + i, 'boom', 'D1', 0.3, grow);
            add(open + i + 0.34, 'boom', 'D1', 0.3, 0.6 * grow);
            const ticks = i < span / 2 ? 2 : 4;
            for (let k = 0; k < ticks && !(i === span - 1 && k >= ticks / 2); k += 1) add(open + i + k / ticks, 'block', k % 2 ? 'A5' : 'E5', 0.08, 0.2 + 0.3 * (i / span));
        }
        [[0, ['D3', 'A3'], 3], [3, ['D#3', 'A#3'], 3], [6, ['E3', 'B3'], 2.5], [8.5, ['F3', 'C4'], 1.75]].forEach(([at, chord, beats], i) => add(open + at, 'brass', chord, beats, 0.3 + i * 0.07));
        for (let i = 0; i < 22; i += 1) add(shut - 3.25 + i / 8, 'snare', null, 0.07, 0.06 + (i / 22) ** 2 * 0.55);
        add(shut, 'boom', 'D2', 0.8, 1);
        if (!tie) { add(shut, 'whoosh', null, 0.9, 0.7); add(shut, 'cymbal', null, 2, 0.55); add(shut, 'brass', ['D4', 'A4', 'D5'], 1.2, 0.7); }
    }
    // A new realm; one party past another; a party at its place.
    plan.gates.filter((g) => g.first || !whole).forEach(({ realm, at, first }) => add(at / BEAT, 'bell', { silver: ['G5', 'B5', 'D6'], gold: ['A5', 'C#6', 'E6'], crystal: ['B5', 'D6', 'F#6'] }[realm], 1.2, first ? 0.55 : 0.35));
    plan.overtakes.forEach(({ at }) => { add(at / BEAT, 'whoosh', null, 0.5, 0.5); ['A5', 'D6', 'A6'].forEach((note, i) => add(at / BEAT + i / 8, 'mallet', note, 0.4, 0.6)); });
    [...plan.runs, ...plan.climbs].forEach((leg) => {
        const at = leg.arrives / BEAT;
        if (at >= plan.finaleBeat - 0.01) return;
        const call = CALLS[Math.min(CALLS.length - 1, leg.step)];
        add(at, 'bell', call, 0.8, 0.5);
        add(at + 0.25, 'bell', CALLS[Math.min(CALLS.length - 1, leg.step + 2)], 0.8, 0.4);
    });
    // The hero's moment: a roll, then the fanfare (a shorter one when little has changed).
    const honour = (from, style) => HONOURS[style]?.forEach(([at, voice, note, beats, strength]) => add(from + at, voice, note, beats, strength));
    const sorted = () => notes.filter((note) => note.at >= 0).sort((a, b) => a.at - b.at);
    if (plan.own) honour(plan.own.beat, plan.own.style);
    const end = plan.finaleBeat;
    if (HONOURS[plan.style]) { honour(end, plan.style); return sorted(); }
    if (plan.duel?.endBeat !== end) roll(end - 1.5, 12, whole ? 0.6 : 0.35);
    add(end, 'boom', 'D2', 1.2, 1);
    add(end, 'cymbal', null, 3, whole ? 0.9 : 0.6);
    if (whole) {
        add(end, 'brass', ['D4', 'F#4', 'A4'], 0.45, 0.85);
        add(end + 0.5, 'brass', ['D4', 'F#4', 'A4'], 0.2, 0.75);
        add(end + 0.75, 'brass', ['E4', 'G4', 'B4'], 0.2, 0.8);
    } else add(end + 0.5, 'brass', ['A3', 'E4', 'A4'], 0.4, 0.7);
    add(end + 1, 'brass', ['F#4', 'A4', 'D5', 'F#5'], whole ? 2.6 : 1.8, whole ? 1 : 0.8);
    add(end + 1, 'boom', 'D1', 1.4, 0.9);
    ['D6', 'F#6', 'A6', 'D7', 'F#7', 'A7'].forEach((note, i) => add(end + 1 + i / 4, 'bell', note, 1, 0.5));
    return sorted();
}
