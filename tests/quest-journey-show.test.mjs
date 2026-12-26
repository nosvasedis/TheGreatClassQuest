import test from 'node:test';
import assert from 'node:assert/strict';
import { BEAT, findOvertakes, journeyNotes, planJourney, raceCalls, raceCurve, shareAt, startGrid } from '../features/questWorld/journeyPlan.mjs';
import { pointAtProgress } from '../features/questWorld/worldGeometry.mjs';
import { lastSeen, raceStory, rememberSeen, whatHappened } from '../features/questWorld/raceMemory.mjs';

const party = (key, reach, more = {}) => ({ key, name: key.toUpperCase(), reach, up: reach >= 101, stars: reach, rank: 1, mine: false, ...more });
const seenFrom = (at, reaches) => ({ at, parties: Object.fromEntries(Object.entries(reaches).map(([k, r]) => [k, { reach: r, stars: r, rank: 1 }])) });
const show = (parties, seen, endView = 'land') => {
    const news = whatHappened(parties, seen);
    if (news.kind === 'none') return { news };
    const story = raceStory(news);
    return { news, story, plan: planJourney(news.entries, { kind: news.kind, hero: story.hero, endView, style: story.style, own: story.own }) };
};
const box = () => { const map = new Map(); return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), map }; };

/** What must hold for any race at all. */
function checkPlan({ news, story, plan }, endView) {
    const legs = [...plan.runs, ...plan.climbs];
    assert.ok(legs.length > 0 && legs.some((leg) => leg.key === story.hero), 'its hero is in the race');
    plan.runs.forEach((run) => assert.ok(run.from >= 0 && run.to <= 100 && run.duration > 0 && run.arrives <= plan.roadEnd + 1 && run.arrives <= plan.finale + 1));
    plan.climbs.forEach((leg) => assert.ok(leg.from >= 100 && leg.to >= leg.from && leg.at >= plan.roadEnd && leg.arrives <= plan.finale + 1));
    // Every party that moved ends exactly where it stands.
    news.entries.filter((e) => e.moved).forEach((e) => {
        const own = legs.filter((leg) => leg.key === e.key);
        assert.ok(own.length, `${e.key} moved but does not run`);
        assert.ok(Math.abs(own.at(-1).to - e.to) < 0.3);
        if (own.length === 2) assert.ok(own[0].through && own[0].arrives <= own[1].at, 'through the Portal first, then up');
    });
    // The view follows the act, ends where the class belongs, and the hero is on screen at the finale.
    let view = plan.startView;
    let atFinale = view;
    plan.views.forEach((turn) => { assert.notEqual(turn.view, view); view = turn.view; if (turn.at <= plan.finale) atFinale = view; });
    assert.equal(view, endView);
    assert.equal(atFinale, plan.heroView);
    if (plan.climbs.length) assert.ok(plan.startView === 'sky' || plan.views.some((turn) => turn.view === 'sky' && turn.at < plan.climb));
    assert.ok(plan.total < 75000, `too long: ${plan.total}`);
    // Time to breathe: every milestone and every arrival can be read before the next thing happens.
    plan.milestones.forEach((stop, i) => assert.ok((plan.milestones[i + 1]?.at ?? plan.lineUp) - stop.at >= 2000));
    if (plan.kind === 'whole') assert.ok(plan.runs.every((run) => run.enters > plan.lineUp && run.enters + 2 * BEAT <= plan.ready));
    if (plan.duel) assert.ok(plan.duel.end - plan.duel.at >= 5000);
    // Whoever is fresh through the Portal bursts into the sky before anyone climbs, in an order that tells nothing.
    const fresh = plan.climbs.filter((leg) => leg.from <= 100).map((leg) => leg.key).sort();
    assert.deepEqual((plan.entrance?.rises || []).map((rise) => rise.key), fresh);
    plan.entrance?.rises.forEach((rise) => assert.ok(rise.at >= plan.entrance.opens && rise.at + rise.duration <= plan.climb));
    const notes = journeyNotes(plan);
    assert.ok(notes.every((n, i) => n.length > 0 && n.strength > 0 && n.strength <= 1 && n.at < plan.total && (!i || n.at >= notes[i - 1].at)));
    assert.ok(notes.filter((n) => n.note).every((n) => [n.note].flat().every((name) => /^[A-G]#?\d$/.test(name))));
    // Nobody ever runs backwards or past their place; the duel stays open until its last beat.
    legs.forEach((leg) => { for (let t = 0; t < 1; t += 0.01) assert.ok(shareAt(leg, t + 0.01) >= shareAt(leg, t) - 1e-9); assert.ok(Math.abs(shareAt(leg, 1) - 1) < 1e-9 && shareAt(leg, 0) === 0); });
    const { duel } = plan;
    if (duel) {
        const act = duel.act === 'sky' ? plan.climbs : plan.runs;
        const spot = (key, ms) => { const leg = act.find((l) => l.key === key); return leg ? leg.from + (leg.to - leg.from) * shareAt(leg, Math.min(1, (ms - leg.at) / leg.duration)) : duel.meet; };
        assert.ok(act.filter((leg) => !leg.side).every((leg) => leg.arrives <= duel.at + 1), 'the others are home before it begins');
        assert.ok(spot(duel.a, duel.end - BEAT * 0.7) <= spot(duel.b, duel.end - BEAT * 0.7), 'the one who will lose is in front at the last');
        assert.ok(Math.abs(spot(duel.a, duel.end) - duel.meet) < 0.3 && Math.abs(spot(duel.b, duel.end) - duel.meet) < 0.3);
        if (plan.kind === 'whole') for (let ms = duel.at; ms <= duel.end; ms += 100) assert.ok(Math.abs(spot(duel.a, ms) - spot(duel.b, ms)) < 3, 'neck and neck');
        assert.ok(plan.total > duel.end);
    }
    const calls = raceCalls(plan, news.entries);
    assert.ok(calls.every((call, i) => !i || call.at - calls[i - 1].at >= BEAT * 3));
    // News of a milestone has been read before the duel begins, and none comes while it lasts.
    if (duel) assert.ok(calls.every((call) => call.at + BEAT * 5 <= duel.at || call.at >= duel.end), 'a call runs into the duel');
}

test('a first look: everyone starts together at their real pace, the leader comes in last', () => {
    const result = show([party('a', 90), party('b', 10), party('c', 50), party('d', 85)], null);
    checkPlan(result, 'land');
    const { plan, story } = result;
    assert.deepEqual(plan.runs.map((r) => [r.key, r.gait]), [['b', 'walk'], ['c', 'jog'], ['d', 'run'], ['a', 'run']]);
    assert.ok(plan.runs.every((r) => r.at === plan.go && r.enters + 2 * BEAT <= plan.ready + BEAT && r.arrives <= plan.runs.at(-1).arrives));
    // The whole road is presented, however far anyone has come.
    assert.deepEqual(plan.milestones.map((s) => [s.id, s.gate]), [['bronze', 0], ['silver', 30], ['gold', 60], ['crystal', 85], ['portal', 100]]);
    assert.equal(show([party('a', 12)], null).plan.milestones.length, 5);
    assert.equal(story.ending, 'A leads the way!');
});

test('the class beyond the Portal is in the race: it runs the road, steps through first and wins above', () => {
    const { plan, story, news } = show([party('a', 140), party('b', 95), party('c', 40, { mine: true })], null);
    checkPlan({ plan, story, news }, 'land');
    assert.equal(story.ending, 'A leads the way!');
    const a = plan.runs.find((r) => r.key === 'a');
    assert.ok(a.through && plan.duel.act === 'road' && plan.duel.meet === 95, 'level with the next one until that one stops, then on through the Portal');
    assert.deepEqual(plan.climbs.map((l) => [l.key, l.from, l.to]), [['a', 100, 140]]);
    assert.deepEqual(plan.views.map((v) => v.view), ['sky', 'land']);
    // The class in view stands up there itself: the show ends with it.
    assert.deepEqual(show([party('a', 140, { mine: true }), party('b', 95)], null, 'sky').plan.views.map((v) => v.view), ['sky']);
});

test('later looks show only what moved', () => {
    const now = [party('a', 60), party('b', 42), party('c', 30)];
    assert.equal(show(now, seenFrom(1, { a: 60, b: 42, c: 30 })).news.kind, 'none');
    assert.equal(show(now, seenFrom(1, { a: 60, b: 41.9, c: 30 })).news.kind, 'none');
    // Only the rivals moved; the class in view did not.
    const rivals = show([party('a', 60), party('b', 42), party('c', 30, { mine: true })], seenFrom(1, { a: 55, b: 42, c: 30 }));
    checkPlan(rivals, 'land');
    assert.deepEqual(rivals.plan.runs.map((r) => [r.key, r.from, r.to]), [['a', 55, 60]]);
    assert.equal(rivals.story.ending, 'A +5★');
    // Stars taken back, or a bigger goal: no walk of shame, and no race for that alone.
    assert.equal(show(now, seenFrom(1, { a: 70, b: 42, c: 30 })).news.kind, 'none');
    assert.equal(show(now, seenFrom(1, { a: 70, b: 40, c: 30 })).news.entries[0].from, 60);
    // A class that has just joined the league runs from the start.
    assert.deepEqual(show(now, seenFrom(1, { a: 60, b: 42 })).plan.runs.map((r) => [r.key, r.from]), [['c', 0]]);
});

test('overtakes and a new leader are seen and said', () => {
    const { plan, story, news } = show([party('a', 60), party('b', 70, { mine: true }), party('c', 30)], seenFrom(1, { a: 58, b: 50, c: 30 }));
    checkPlan({ plan, story, news }, 'land');
    assert.deepEqual([plan.duel.a, plan.duel.b, plan.duel.meet, plan.duel.standing, plan.duel.tie], ['b', 'a', 60, false, false]);
    assert.equal(story.ending, 'B takes the lead!');
    // Further down the field an overtake is simply called out.
    const lower = show([party('a', 90), party('b', 50), party('c', 40)], seenFrom(1, { a: 90, b: 30, c: 40 }));
    assert.deepEqual(lower.plan.overtakes.map((o) => [o.by, o.over]), [['b', 'c']]);
    assert.ok(!lower.plan.duel && raceCalls(lower.plan, lower.news.entries).some((c) => c.kind === 'overtake'));
    assert.deepEqual(findOvertakes([{ key: 'x', from: 10, to: 20, at: 0, duration: 1000, arrives: 1000, step: 0 }], [{ key: 'y', at: 20 }]), []);
});

test('every way through the Portal and beyond it', () => {
    const cases = {
        'stepped through since': [[party('a', 120), party('b', 60)], { a: 80, b: 60 }, [['a', 80, 100]], [['a', 100, 120]]],
        'climbed higher, rivals still': [[party('a', 150), party('b', 60)], { a: 120, b: 60 }, [], [['a', 120, 150]]],
        'climbed and a rival walked': [[party('a', 150), party('b', 70)], { a: 120, b: 60 }, [['b', 60, 70]], [['a', 120, 150]]],
        'two beyond, one passes the other': [[party('a', 150), party('b', 130)], { a: 110, b: 130 }, [], [['a', 110, 150]]],
        'waiting at the gate, now open': [[party('a', 112), party('b', 60)], { a: 100, b: 60 }, [], [['a', 100, 112]]],
        'the last star, inside the Portal': [[party('a', 100), party('b', 60)], { a: 90, b: 60 }, [['a', 90, 100]], []],
        'at the Palace': [[party('a', 200), party('b', 200)], { a: 190, b: 95 }, [['b', 95, 100]], [['a', 190, 200], ['b', 100, 200]]]
    };
    for (const [name, [now, seen, road, climb]] of Object.entries(cases)) {
        for (const endView of ['land', 'sky']) {
            const result = show(now, seenFrom(1, seen), endView);
            checkPlan(result, endView);
            assert.deepEqual(result.plan.runs.map((r) => [r.key, r.from, r.to]), road, name);
            assert.deepEqual(result.plan.climbs.map((r) => [r.key, r.from, r.to]).sort(), climb, name);
        }
    }
    const passing = show(cases['two beyond, one passes the other'][0], seenFrom(1, { a: 110, b: 130 }));
    assert.deepEqual([passing.plan.duel.act, passing.plan.duel.a, passing.plan.duel.standing], ['sky', 'a', true]);
    // A dead heat, and two beyond who climb together from the start.
    const heat = show([party('a', 70), party('b', 70), party('c', 20)], null);
    checkPlan(heat, 'land');
    assert.ok(heat.plan.duel.tie && heat.plan.runs.filter((l) => l.side).every((l) => l.arrives === heat.plan.finale));
    assert.equal(heat.story.ending, 'A and B lead the way!');
    const above = show([party('a', 150), party('b', 130), party('c', 60)], null);
    checkPlan(above, 'land');
    assert.equal(above.plan.duel.act, 'sky');
    assert.equal(passing.story.ending, 'A takes the lead!');
    // Back below the goal: it simply stands on the road again.
    assert.equal(show([party('a', 98)], seenFrom(1, { a: 105 })).news.kind, 'none');
});

test('nobody jumps: the pace on the map changes softly, also where one realm ends', () => {
    [show([party('a', 95), party('b', 88), party('c', 62), party('d', 33), party('e', 8)], null), show([party('a', 76), party('b', 40)], seenFrom(1, { a: 20, b: 38 }))].forEach(({ plan }) => plan.runs.forEach((leg) => {
        // A few steps are over before a pace can be seen.
        if (leg.to - leg.from < 10) return;
        const step = 100 / leg.duration;
        const spot = (t) => pointAtProgress(leg.from + (leg.to - leg.from) * shareAt(leg, Math.min(1, t)));
        const pace = [];
        for (let t = 0; t < 1; t += step) {
            // The distance really run, round the bends too.
            let run = 0;
            for (let k = 0; k < 20; k += 1) { const [p, q] = [spot(t + (step * k) / 20), spot(t + (step * (k + 1)) / 20)]; run += Math.hypot(q.x - p.x, q.y - p.y); }
            pace.push(run);
        }
        const mean = pace.reduce((sum, v) => sum + v, 0) / pace.length;
        assert.ok(pace[0] < mean && pace.at(-1) < mean, `${leg.key} sets off and stops softly`);
        pace.forEach((v, i) => assert.ok(!i || Math.abs(v - pace[i - 1]) < mean * 0.5, `${leg.key} jerks at ${i}`));
    }));
});

test('any league, any history: the race holds together', () => {
    let seed = 7;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const reach = () => { const r = Math.round(random() * 2100) / 10; return r > 100 && r < 101 ? 100 : Math.min(200, r); };
    for (let i = 0; i < 1500; i += 1) {
        const count = 1 + Math.floor(random() * 12);
        const mine = Math.floor(random() * (count + 1));
        const now = Array.from({ length: count }, (_, k) => party(`p${k}`, random() < 0.1 ? 0 : reach(), { mine: k === mine }));
        const seen = random() < 0.3 ? null : seenFrom(1, Object.fromEntries(now.filter(() => random() < 0.9).map((p) => [p.key, random() < 0.4 ? p.reach : reach()])));
        const endView = now[mine]?.up ? 'sky' : 'land';
        const result = show(now, seen, endView);
        if (result.news.kind !== 'none') checkPlan(result, endView);
    }
});

test('each class has its own memory, and looking at home does not use up its race', () => {
    const store = box();
    const at = (day, hour) => new Date(2026, 11, day, hour);
    const lesson = { id: 'c1', lesson: true };
    const home = { id: 'c1', lesson: false };
    const mon = [party('a', 40), party('b', 20)];
    assert.equal(lastSeen(lesson, 'A', { now: at(1, 17), box: store }), null);
    assert.ok(rememberSeen(lesson, 'A', mon, { now: at(1, 17), box: store }));
    // The teacher prepares at home and sees the news there once...
    const tue = [party('a', 45), party('b', 20)];
    assert.equal(whatHappened(tue, lastSeen(home, 'A', { now: at(2, 20), box: store })).kind, 'since');
    rememberSeen(home, 'A', tue, { now: at(2, 20), box: store });
    assert.equal(whatHappened(tue, lastSeen(home, 'A', { now: at(2, 21), box: store })).kind, 'none');
    // ...and the class still gets its race in the lesson, once.
    const seen = lastSeen(lesson, 'A', { now: at(3, 17), box: store });
    const news = whatHappened(tue, seen);
    assert.equal(news.kind, 'since');
    assert.equal(raceStory(news, at(3, 17)).title, 'Since Tuesday');
    rememberSeen(lesson, 'A', tue, { now: at(3, 17), box: store });
    assert.equal(whatHappened(tue, lastSeen(lesson, 'A', { now: at(3, 18), box: store })).kind, 'none');
    assert.equal(raceStory(whatHappened([party('a', 50)], lastSeen(lesson, 'A', { now: at(3, 18), box: store })), at(3, 18)).title, 'Since your last look');
    // Another class of the league has seen nothing yet; a new month starts afresh.
    assert.equal(lastSeen({ id: 'c2', lesson: true }, 'A', { now: at(3, 18), box: store }), null);
    assert.equal(lastSeen(lesson, 'A', { now: new Date(2027, 0, 8), box: store }), null);
    // Scores that have not loaded yet never wipe the memory; a broken store is no memory.
    assert.equal(rememberSeen(lesson, 'A', [party('a', 0), party('b', 0)], { now: at(3, 19), box: store }), false);
    assert.equal(lastSeen(lesson, 'A', { now: at(3, 19), box: { getItem: () => '{oops' } }), null);
});

test('a race goes only forwards, and the starting line fits on the map', () => {
    for (let step = 0; step < 6; step += 1) {
        assert.equal(raceCurve(0, step), 0);
        assert.ok(Math.abs(raceCurve(1, step) - 1) < 1e-9);
        for (let t = 0; t < 1; t += 0.02) assert.ok(raceCurve(t + 0.02, step) > raceCurve(t, step));
    }
    for (let count = 1; count <= 15; count += 1) {
        const grid = startGrid(count);
        assert.ok(grid.every(({ x, y }) => x >= 40 && x <= 330 && y >= 640 && y <= 850));
        assert.equal(new Set(grid.map(({ x, y }) => `${x},${y}`)).size, count);
    }
});

test('every place has its own ending: words, look and music, never unkind', () => {
    const field = (mine) => [90, 70, 50, 30, 10].map((reach, i) => party('abcde'[i], reach, { mine: 'abcde'[i] === mine }));
    const told = Object.fromEntries('abcde'.split('').map((key) => [key, show(field(key), null)]));
    Object.values(told).forEach((result) => checkPlan(result, 'land'));
    assert.deepEqual([told.a.story.style, told.a.story.top, told.a.story.own], ['first', 'First place!', null]);
    assert.equal(told.a.story.sub, 'B needs 20★ to catch you');
    assert.deepEqual('bcde'.split('').map((key) => { const { style, own } = told[key].story; return [style, own.key, own.style, own.top]; }), [
        ['leader', 'b', 'second', 'Second place!'], ['leader', 'c', 'third', 'Third place!'], ['leader', 'd', 'onward', 'The road goes on!'], ['leader', 'e', 'onward', 'The road goes on!']
    ]);
    assert.equal(told.b.story.own.sub, '20★ more and you catch A!');
    // The winner's salute first, then its own moment, each with its own tune.
    const tune = ({ plan }) => { const from = (plan.own || { at: plan.finale }).at; return JSON.stringify(journeyNotes(plan).filter((n) => n.at >= from).map((n) => [n.at - from, n.voice, n.note])); };
    assert.equal(new Set(['a', 'b', 'c', 'd'].map((key) => tune(told[key]))).size, 4);
    assert.ok(told.b.plan.own.at - told.b.plan.finale >= 2500 && told.b.plan.total - told.b.plan.own.at >= 3000);
    // Nobody's class in view; no stars yet; level with another.
    assert.deepEqual([show(field(null), null).story.style, show(field(null), null).story.own], ['first', null]);
    assert.equal(show([party('a', 20), party('b', 0, { mine: true })], null).story.own.top, 'Your road starts here!');
    assert.equal(show([party('a', 70), party('b', 40, { mine: true }), party('c', 40)], null).story.own.sub, 'Side by side with C!');
    // Since the last look: up a place is named, down a place is only a reason to run.
    assert.equal(show([party('a', 90), party('b', 60, { mine: true }), party('c', 50)], seenFrom(1, { a: 90, b: 40, c: 50 })).story.top, 'Up to second place!');
    const passed = show([party('a', 70), party('b', 60, { mine: true })], seenFrom(1, { a: 50, b: 60 })).story;
    assert.deepEqual([passed.ending, passed.own.style, passed.own.top], ['A takes the lead!', 'onward', 'The race is on!']);
    // The winner stands in the sky, the class in view on the road: the map comes back down for it.
    const below = show([party('a', 140), party('b', 60, { mine: true })], null);
    assert.ok(below.plan.heroView === 'sky' && below.plan.own.up === false && below.plan.views.at(-1).view === 'land' && below.plan.views.at(-1).at < below.plan.own.at);
});

test('the race never runs on a frame loop, which weak computers cannot afford', async () => {
    const { readFile } = await import('node:fs/promises');
    const source = await readFile(new URL('../features/questWorld/journeyShow.js', import.meta.url), 'utf8');
    assert.match(source, /setInterval\(\(\) => step\(performance\.now\(\)\), 40\)/);
    assert.doesNotMatch(source, /requestAnimationFrame\(step\)/);
});

test('the capped map does not manufacture a tie or hide a real rank change', async () => {
    const { skyNews } = await import('../features/questWorld/travel/travelMilestones.mjs');
    const before = [party('a', 200, { logicalReach: 230, rank: 1, stars: 230 }), party('b', 200, { logicalReach: 210, rank: 2, stars: 210, mine: true })];
    const whole = show(before, null, 'sky');
    assert.equal(whole.story.ending, 'A leads the way!');
    assert.equal(whole.story.own.top, 'Second place!');
    assert.ok(whole.plan.climbs.every((c) => c.to === 200));
    assert.equal(whole.plan.duel.tie, false); assert.equal(whole.plan.duel.a, 'a');
    const store = box(), now = new Date(2026, 11, 26, 17), viewer = { id: 'b', lesson: true };
    rememberSeen(viewer, 'A', before, { now, box: store });
    const after = [before[0], { ...before[1], logicalReach: 240, stars: 240, rank: 1 }]; after[0] = { ...after[0], rank: 2 };
    const seen = lastSeen(viewer, 'A', { now, box: store });
    const news = skyNews(whatHappened(after, seen), 101); assert.equal(news.kind, 'since');
    const story = raceStory(news, now); assert.equal(story.hero, 'b'); assert.equal(story.ending, 'B takes the lead!'); assert.equal(story.top, 'First place!');
    const course = planJourney(news.entries, { kind: 'since', hero: story.hero, endView: 'sky' });
    assert.ok(course.climbs.every((c) => c.to === 200 && c.from === 200 && Number.isFinite(c.duration)));
    const tied = [{...before[0], logicalReach: 240, rank: 1}, after[1]];
    assert.equal(show(tied, null, 'sky').story.top, 'First place, together!');
});
