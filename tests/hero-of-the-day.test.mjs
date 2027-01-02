import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { crownInTransaction } from '../db/heroCrown.mjs';
import { fairStatus, freshRound, normalizeFairPicker, passTurn, pickTurn } from '../features/fairPickerCore.mjs';
import { heroFaceHtml } from '../features/heroDawn/face.mjs';
import { callingNames, gatherAround, hangLanterns, LANTERN, ringPose } from '../features/heroDawn/layout.mjs';
import { ACTS, BAR, buildShowPlan, chooseAct, FINALE, HUSH, RISE, stopAt, turnAt } from '../features/heroDawn/plan.mjs';
import { heroSeason, heroStory } from '../features/heroDawn/story.mjs';
import { drawHeroOfTheDay, luck, readHeroTurns } from '../utils/heroTurn.mjs';

describe('Hero crown', () => {
/** A tiny database with real transactions: a write to something another one changed starts it again. */
function database(seed) {
    const store = new Map(Object.entries(seed).map(([path, data]) => [path, { data, version: 1 }]));
    let pages = 0;
    async function run(work, { fail = false } = {}) {
        for (let attempt = 0; attempt < 5; attempt += 1) {
            const seen = new Map(); const writes = [];
            const result = await work({
                async get(ref) {
                    assert.equal(writes.length, 0, 'all reads come before any write');
                    await new Promise((r) => setTimeout(r, 1));
                    const row = store.get(ref.path); seen.set(ref.path, row?.version || 0);
                    return { id: ref.id, exists: () => Boolean(row), data: () => structuredClone(row?.data) };
                },
                set(ref, data, options) { writes.push([ref, data, options?.merge]); },
                update(ref, data) { assert.ok(store.has(ref.path)); writes.push([ref, data, true]); }
            });
            if (fail) throw new Error('offline');
            if ([...seen].some(([path, version]) => (store.get(path)?.version || 0) !== version)) continue;
            for (const [ref, data, merge] of writes) {
                const row = store.get(ref.path); const next = merge ? { ...row?.data } : {};
                for (const [key, value] of Object.entries(data)) next[key] = value?.add ? (next[key] || 0) + value.add : value;
                store.set(ref.path, { data: next, version: (row?.version || 0) + 1 });
            }
            return result;
        }
        throw new Error('contention');
    }
    const ref = (path) => ({ path, id: path.split('/').at(-1) });
    return {
        get: (path) => store.get(path)?.data,
        remove: (path) => store.delete(path),
        change: (path, fields) => { const row = store.get(path); Object.assign(row.data, fields); row.version++; },
        crown(children, { date = '25-12-2026', fail, draw, roster = children, cached = {} } = {}) {
            pages += 1;
            const newPageRef = ref(`logs/page${pages}`);
            return run((transaction) => crownInTransaction(transaction, {
                lessonDate: date, yearKey: '2026', yearContext: { activeYearKey: '2026', lastClosedYearKey: '2025' },
                classRef: ref('classes/c'), newPageRef, pageRefOf: (id) => ref(`logs/${id}`), scoreRefOf: (id) => ref(`scores/${id}`), studentRefOf: (id) => ref(`students/${id}`),
                present: children.map((id) => ({ id, name: id.toUpperCase(), score: cached[id] || structuredClone(store.get(`scores/${id}`)?.data) || null })),
                rosterIds: roster, buildPage: (hero, heroStudentId) => ({ hero, heroStudentId, pageStatus: 'awaiting', date }),
                newScore: (data) => data, serverTimestamp: () => 'now', increment: (add) => ({ add }), draw
            }), { fail });
        }
    };
}
const children = ['a', 'b', 'c'];
const fresh = (extra = {}) => database({ 'classes/c': { createdBy: { uid: 'teacher' } }, ...Object.fromEntries(children.map((id) => [`students/${id}`, { classId: 'c', createdBy: { uid: 'teacher' } }])), ...Object.fromEntries(children.map((id) => [`scores/${id}`, { heroOfDayWins: 0, heroOfDayWinsYearKey: '2026', ...extra[id] }])) });

test('one press writes the page, the +1 and the turn together', async () => {
    const db = fresh();
    const { heroStudentId, logId } = await db.crown(children);
    assert.equal(db.get(`logs/${logId}`).hero, heroStudentId.toUpperCase());
    assert.equal(db.get(`scores/${heroStudentId}`).heroOfDayWins, 1);
    const { heroRotation } = db.get('classes/c');
    assert.deepEqual([heroRotation.lastHeroId, heroRotation.turns[heroStudentId], heroRotation.lastCrown.logId], [heroStudentId, 1, logId]);
});

test('two computers at the same moment make one hero', async () => {
    const db = fresh();
    const [one, two] = await Promise.all([db.crown(children), db.crown(children)]);
    assert.equal([one, two].filter((r) => r.already).length, 1);
    assert.equal(one.logId, two.logId);
    assert.equal(children.reduce((sum, id) => sum + db.get(`scores/${id}`).heroOfDayWins, 0), 1);
    assert.equal((await db.crown(children, { date: '26-12-2026' })).already, undefined);
});

test('a save that fails costs nobody a turn or a Mask', async () => {
    const db = fresh({ b: { pendingHeroStatus: true } });
    await assert.rejects(db.crown(children, { fail: true }), /offline/);
    assert.equal(db.get('classes/c').heroRotation, undefined);
    assert.equal(db.get('scores/b').pendingHeroStatus, true);
    const { heroStudentId } = await db.crown(children);
    assert.equal(heroStudentId, 'b');
    assert.equal(db.get('scores/b').pendingHeroStatus, false);
});

test('a Mask stays with a child who is away', async () => {
    const db = fresh({ b: { pendingHeroStatus: true } });
    const { heroStudentId } = await db.crown(['a', 'c'], { roster: children });
    assert.notEqual(heroStudentId, 'b');
    assert.equal(db.get('scores/b').pendingHeroStatus, true);
});

test('a deleted page frees the day, and an empty classroom honours the class', async () => {
    const db = fresh();
    const { logId } = await db.crown(children);
    db.remove(`logs/${logId}`);
    assert.equal((await db.crown(children)).already, undefined);
    const empty = await db.crown([], { date: '27-12-2026', roster: children });
    assert.equal(empty.heroStudentId, null);
    assert.equal(db.get(`logs/${empty.logId}`).hero, 'The Class Team');
});

test('last year\'s crowns start again from one, and a child without a score gets one', async () => {
    const db = database({ 'classes/c': {}, 'scores/a': { heroOfDayWins: 7, heroOfDayWinsYearKey: '2025' } });
    await db.crown(['a']);
    assert.equal(db.get('scores/a').heroOfDayWins, 1);
    const { heroStudentId } = await db.crown(['new'], { date: 'x' });
    assert.equal(db.get(`scores/${heroStudentId}`).heroOfDayWins, 1);
});

test('live Mask and crown count take priority over stale local scores', async () => {
    const db = fresh({ b: { pendingHeroStatus: true } });
    const cached = { a: { pendingHeroStatus: true }, b: { pendingHeroStatus: false } };
    const out = await db.crown(children, { cached, draw: () => 0 });
    assert.equal(out.heroStudentId, 'b'); assert.equal(db.get('scores/b').pendingHeroStatus, false);
    const stale = fresh({ a: { heroOfDayWins: 3 } });
    assert.equal((await stale.crown(['a', 'b'], { cached: { a: { heroOfDayWins: 0 }, b: { heroOfDayWins: 2 } }, draw: () => 0 })).heroStudentId, 'b');
});
test('redrawing a deleted crown transfers exactly one win, restores the old Mask and turn, even with two clients', async () => {
    const db = fresh({ b: { pendingHeroStatus: true } });
    const first = await db.crown(children); assert.equal(first.heroStudentId, 'b'); db.remove(`logs/${first.logId}`);
    const args = { roster: children, draw: () => 0 };
    const [a, b] = await Promise.all([db.crown(['a', 'c'], args), db.crown(['a', 'c'], args)]);
    assert.equal(a.logId, b.logId);
    assert.deepEqual(children.map((id) => db.get(`scores/${id}`).heroOfDayWins), [1, 0, 0]);
    assert.equal(db.get('scores/b').pendingHeroStatus, true); assert.equal(db.get('classes/c').heroRotation.turns.b, 0);
    db.remove(`logs/${a.logId}`); await db.crown(children, args);
    assert.deepEqual(children.map((id) => db.get(`scores/${id}`).heroOfDayWins), [0, 1, 0]);
    assert.equal(db.get('scores/b').pendingHeroStatus, false);
});
test('same winner during redraw gets only the original win; legacy deletion never spends or grants a second crown', async () => {
    const db = fresh(); const first = await db.crown(['a']); db.remove(`logs/${first.logId}`); await db.crown(['a']);
    assert.equal(db.get('scores/a').heroOfDayWins, 1);
    const old = database({ 'classes/c': { heroRotation: { lastCrown: { date: '25-12-2026', logId: 'old' } } }, 'scores/a': { heroOfDayWins: 1 } });
    assert.equal((await old.crown(['a'])).already, true); assert.equal(old.get('scores/a').heroOfDayWins, 1);
});

test('redraw cannot touch a transferred student, reset score, new Mask or another crown', async () => {
    for (const [path, change] of [['students/b', { createdBy: { uid: 'other' } }], ['students/b', { classId: 'd' }],
        ['scores/b', { pendingHeroStatus: true }], ['scores/b', { heroOfDayWinsYearKey: '2027', heroOfDayWins: 3 }],
        ['scores/b', { lastHeroCrownLogId: 'another-class' }]]) {
        const db = fresh({ b: { pendingHeroStatus: true } }); const first = await db.crown(children);
        db.remove(`logs/${first.logId}`); db.change(path, change);
        const before = structuredClone(db.get('scores/b')); const out = await db.crown(['a', 'c'], { roster: children });
        assert.equal(out.already, true); assert.equal(out.logId, first.logId);
        assert.equal(db.get(`logs/${out.logId}`).heroStudentId, 'b');
        assert.deepEqual(db.get('scores/b'), before); assert.equal(db.get('scores/a').heroOfDayWins, 0);
    }
});
});

describe('Hero dawn plan', () => {
function seeded(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const kids = (n) => Array.from({ length: n }, (_, i) => `k${i}`);
const SIZES = [1, 2, 3, 4, 6, 9, 14, 20, 25, 30];
const SCREENS = [[1366, 650], [1920, 1080], [768, 1024], [390, 844]];

test('the same way of waiting never comes twice in a row, and all three come round', () => {
    const random = seeded(4);
    const seen = new Set();
    let last = null;
    for (let i = 0; i < 300; i += 1) {
        const act = chooseAct(14, last, random);
        assert.notEqual(act, last);
        seen.add(act);
        last = act;
    }
    assert.deepEqual([...seen].sort(), [...ACTS].sort());
    for (let i = 0; i < 40; i += 1) assert.notEqual(chooseAct(3, i % 2 ? 'ray' : 'flight', random), 'carousel');
    assert.equal(chooseAct(1, 'flight', random), 'flight');
});

test('a show lasts 10 to 16 seconds, on whole bars, for any class', () => {
    for (const n of SIZES) for (const act of ACTS) for (const long of [false, true]) {
        const plan = buildShowPlan({ ids: kids(n), heroId: 'k0', act, long, random: seeded(n) });
        const crowned = RISE + plan.crownAt;
        assert.ok(crowned >= 10 && crowned <= 16, `${n} ${act}: ${crowned}`);
        assert.ok(Math.abs(plan.darkAt / BAR - plan.cells.length) < 1e-9);
        assert.ok(Math.abs(plan.crownAt - plan.darkAt - HUSH) < 1e-9);
        const times = plan.stops.map((s) => s.at);
        assert.deepEqual(times, [...times].sort((a, b) => a - b));
        assert.ok(times.every((t) => t >= 0 && t < plan.darkAt));
        assert.ok(plan.sounds.every((s) => s.at >= -0.1 && s.at < plan.darkAt));
    }
    assert.ok(FINALE.button < 5);
});

test('the wait never gives the hero away: near misses and the last light say nothing', () => {
    const random = seeded(9);
    let nearHero = 0;
    let near = 0;
    let lastHero = 0;
    let shows = 0;
    for (let i = 0; i < 3000; i += 1) {
        const plan = buildShowPlan({ ids: kids(10), heroId: 'k3', act: i % 2 ? 'flight' : 'ray', random });
        for (const stop of plan.stops) if (stop.near) { near += 1; nearHero += stop.id === 'k3'; }
        shows += 1;
        lastHero += plan.stops.at(-1).id === 'k3';
        assert.ok(plan.finalists.includes('k3'));
        assert.ok(plan.finalists.length >= 2);
    }
    assert.ok(Math.abs(nearHero / near - 0.1) < 0.02, `near misses on the hero: ${nearHero / near}`);
    assert.ok(lastHero / shows > 0.3 && lastHero / shows < 0.6, `last light on the hero: ${lastHero / shows}`);
});

test('the ring stops exactly between the hero and a neighbour, on either side', () => {
    const random = seeded(2);
    let first = 0;
    for (let i = 0; i < 600; i += 1) {
        const n = 4 + (i % 22);
        const from = random() * 5;
        const plan = buildShowPlan({ ids: kids(n), heroId: 'k1', act: 'carousel', from, random });
        assert.ok(Math.abs(turnAt(plan.turn, 0) - from) < 1e-6);
        const end = turnAt(plan.turn, plan.darkAt);
        assert.ok(Math.abs(end - Math.floor(end) - 0.5) < 1e-6);
        const pair = [plan.order[Math.floor(end) % n], plan.order[Math.ceil(end) % n]];
        assert.ok(pair.includes('k1'));
        first += pair[0] === 'k1';
        let before = -1;
        for (let t = 0; t <= plan.darkAt; t += 0.05) { const p = turnAt(plan.turn, t); assert.ok(p >= before - 1e-9); before = p; }
    }
    assert.ok(first > 240 && first < 360, `hero in front half the time: ${first}`);
});

test('every child is lit or passes the front at least once in a class of ordinary size', () => {
    for (let seed = 0; seed < 40; seed += 1) {
        const ring = buildShowPlan({ ids: kids(14), heroId: 'k2', act: 'carousel', random: seeded(seed) });
        assert.ok(turnAt(ring.turn, ring.darkAt) - ring.turn.from >= 13.5);
    }
});

test('the light is always somewhere', () => {
    const plan = buildShowPlan({ ids: kids(8), heroId: 'k7', act: 'flight', random: seeded(1) });
    for (let t = -1; t < plan.darkAt + 1; t += 0.03) {
        const s = stopAt(plan.stops, t);
        assert.ok(s.from && s.to && s.k >= 0 && s.k <= 1 && Number.isFinite(s.near));
    }
    assert.equal(stopAt([], 1), null);
});

test('lanterns stay on the screen and never cover each other, from one child to thirty', () => {
    for (const [w, h] of SCREENS) for (const n of SIZES) {
        const slots = hangLanterns(n, w, h);
        assert.equal(slots.length, n);
        slots.forEach((a, i) => {
            const half = (LANTERN.w * a.size) / 2;
            assert.ok(a.x - half >= 0 && a.x + half <= w, `${w}x${h} n=${n}`);
            assert.ok(a.y - (LANTERN.h * a.size) / 2 >= 0 && a.y + (LANTERN.h * a.size) / 2 + LANTERN.name * a.size <= h);
            slots.slice(i + 1).forEach((b) => assert.ok(Math.abs(a.x - b.x) >= LANTERN.w * a.size * 0.98 || Math.abs(a.y - b.y) >= LANTERN.h * a.size * 0.9, `${w}x${h} n=${n} overlap`));
        });
        gatherAround(n - 1, w, h).forEach((s) => assert.ok(s.x > 0 && s.x < w && s.y > 0 && s.y < h));
        assert.equal(gatherAround(n - 1, w, h).length, n - 1);
        for (let i = 0; i < n; i += 1) { const p = ringPose(i, n, w, h); assert.ok(p.x > 0 && p.x < w && p.size > 0, `${w} ${n} ${i}`); }
    }
});

test('after the crowning classmates leave the middle free on a projector', () => {
    for (const [w, h] of [[1366, 650], [1920, 1080]]) for (const n of SIZES) {
        const medal = Math.min(h * 0.62, w * 0.5) / 2;
        gatherAround(n, w, h).forEach((s) => assert.ok(Math.abs(s.x - w / 2) - (LANTERN.w * s.size) / 2 > medal * 0.9, `${w} n=${n}`));
    }
});

test('names: first names, a letter more when two share one', () => {
    const names = callingNames([{ id: 'a', name: 'Maria Papa' }, { id: 'b', name: 'Maria Vlachou' }, { id: 'c', name: 'Γιώργος Αντωνίου' }, { id: 'd', name: '' }]);
    assert.deepEqual(names, { a: 'Maria P.', b: 'Maria V.', c: 'Γιώργος', d: 'Hero' });
});

test('the story is true, kind and without numbers', () => {
    assert.equal(heroStory('Eleni', [{ reason: 'focus', stars: 1 }, { reason: 'teamwork', stars: 3 }]).text, 'Eleni shone in Teamwork today');
    assert.equal(heroStory('Eleni', [{ reason: 'story_weaver', stars: 1 }]).text, 'Eleni won a star in Story Weavers today');
    for (const awards of [[], [{ reason: 'correction', stars: -1 }], [{ reason: 'marked_present', stars: 0 }]]) assert.equal(heroStory('Eleni', awards).text, 'Today the sun rose for Eleni');
    assert.ok(!/\d/.test(heroStory('Eleni', [{ reason: 'respect', stars: 12 }]).text));
});

test('each month has its season', () => {
    assert.equal(heroSeason(11).drift, 'snow');
    assert.equal(heroSeason(3).season, 'spring');
    assert.equal(heroSeason(7).season, 'summer');
    assert.equal(heroSeason(9).drift, 'leaf');
});

test('names and pictures cannot smuggle anything into the page', () => {
    assert.ok(!heroFaceHtml({ id: 'x', name: 'x', avatar: '"><img onerror=1>' }).includes('"><img'));
    assert.ok(heroFaceHtml({ id: 'x', name: '<b>' }).includes('&lt;'));
});
});

describe('Hero turn', () => {
/** Repeatable luck, so a failing run can be run again. */
function seeded(seed) {
    let s = seed >>> 0;
    const next = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return { next, draw: (n) => Math.floor(next() * n) };
}
const ids = (n) => Array.from({ length: n }, (_, i) => `s${i}`);

function schoolYear({ size = 12, lessons = 120, absence = () => 0.08, seed = 1, joins = {}, leaves = {} }) {
    const { next, draw } = seeded(seed);
    const crowns = {};
    const history = [];
    let rotation = null;
    for (let day = 0; day < lessons; day += 1) {
        const roster = ids(size).filter((id) => (joins[id] ?? 0) <= day && (leaves[id] ?? Infinity) > day);
        const present = roster.filter((id) => next() >= absence(id, day));
        const result = drawHeroOfTheDay({ presentIds: present, rosterIds: roster, rotation, crowns, draw, yearKey: 'y' });
        history.push({ day, present, heroId: result.heroId });
        if (!result.heroId) continue;
        crowns[result.heroId] = (crowns[result.heroId] || 0) + 1;
        rotation = result.rotation;
    }
    return { crowns, history, rotation };
}

test('everyone gets a turn before anyone gets a second', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
        const { history } = schoolYear({ size: 9, lessons: 27, absence: () => 0, seed });
        for (let round = 0; round < 3; round += 1) {
            assert.equal(new Set(history.slice(round * 9, round * 9 + 9).map((h) => h.heroId)).size, 9);
        }
    }
});

test('a child who had a turn and is away is not forgotten (the old fault)', () => {
    const day1 = drawHeroOfTheDay({ presentIds: ['a', 'b', 'c'], draw: () => 0 });
    assert.equal(day1.heroId, 'a');
    const day2 = drawHeroOfTheDay({ presentIds: ['b', 'c'], rosterIds: ['a', 'b', 'c'], rotation: day1.rotation, draw: () => 0 });
    assert.equal(day2.heroId, 'b');
    for (let k = 0; k < 3; k += 1) {
        assert.equal(drawHeroOfTheDay({ presentIds: ['a', 'b', 'c'], rotation: day2.rotation, draw: (n) => k % n }).heroId, 'c');
    }
});

test('a child who misses the end of a round keeps that turn, and only that one', () => {
    let rotation = { turns: { a: 0, b: 1, c: 1, d: 1 }, lastHeroId: 'b' };
    const roster = ['a', 'b', 'c', 'd'];
    // Away for a long time: many rounds pass.
    for (let i = 0; i < 20; i += 1) rotation = drawHeroOfTheDay({ presentIds: ['b', 'c', 'd'], rosterIds: roster, rotation, draw: () => 0 }).rotation;
    const crowned = [];
    for (let i = 0; i < 12; i += 1) {
        const r = drawHeroOfTheDay({ presentIds: roster, rotation, draw: () => 0 });
        crowned.push(r.heroId); rotation = r.rotation;
    }
    assert.equal(crowned[0], 'a');
    assert.ok(crowned.filter((id) => id === 'a').length <= 5, crowned.join());
    assert.ok(crowned.every((id, i) => i === 0 || id !== crowned[i - 1]));
});

test('a child who joins late waits like the others and does not catch up', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
        const { crowns, history } = schoolYear({ size: 10, lessons: 120, absence: () => 0, seed, joins: { s9: 60 } });
        assert.ok(crowns.s9 >= 5 && crowns.s9 <= 7, String(crowns.s9));
        const after = history.slice(60, 80).filter((h) => h.heroId === 's9').length;
        assert.ok(after <= 2 + 1, String(after));
    }
});

test('over many school years with absences the crowns stay level', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
        const { crowns, history } = schoolYear({ size: 14, lessons: 112, absence: () => 0.1, seed });
        const counts = ids(14).map((id) => crowns[id] || 0);
        assert.ok(Math.max(...counts) - Math.min(...counts) <= 2, `seed ${seed}: ${counts}`);
        history.forEach((h, i) => {
            assert.ok(h.present.includes(h.heroId));
            if (i && h.present.length > 1) assert.notEqual(h.heroId, history[i - 1].heroId);
        });
    }
});

test('being away often neither gains nor loses: about as many crowns per lesson attended, never a streak', () => {
    let here = 0; let away = 0; let days = 0;
    for (let seed = 1; seed <= 200; seed += 1) {
        const { crowns, history } = schoolYear({ size: 12, lessons: 120, seed, absence: (id) => (id === 's0' ? 0.4 : 0.05) });
        away += crowns.s0 || 0; here += crowns.s5 || 0; days += 1;
        const mine = history.map((h, i) => (h.heroId === 's0' ? i : -1)).filter((i) => i >= 0);
        for (let i = 2; i < mine.length; i += 1) assert.ok(mine[i] - mine[i - 2] > 4, `three crowns close together: ${mine}`);
    }
    assert.ok(away <= here * 1.02, `${away / days} against ${here / days}`);
    assert.ok(away >= here * 0.85, `${away / days} against ${here / days}`);
});

test('luck is even: at the start of a round every child is as likely as any other', () => {
    const counts = {};
    for (let i = 0; i < 24000; i += 1) {
        const { heroId } = drawHeroOfTheDay({ presentIds: ids(8) });
        counts[heroId] = (counts[heroId] || 0) + 1;
    }
    for (const id of ids(8)) assert.ok(Math.abs(counts[id] - 3000) < 330, JSON.stringify(counts));
    for (let i = 0; i < 1000; i += 1) assert.ok(luck(7) < 7);
});

test('fewer crowns this year come first within a round', () => {
    for (let k = 0; k < 6; k += 1) {
        assert.equal(drawHeroOfTheDay({ presentIds: ['a', 'b', 'c'], crowns: { a: 3, b: 1, c: 2 }, draw: (n) => k % n }).heroId, 'b');
    }
});

test('the Mask goes first, waits while its owner is away, and does not cost the next turn', () => {
    const rotation = { turns: { a: 1, b: 0, c: 0 }, lastHeroId: 'a' };
    const masked = drawHeroOfTheDay({ presentIds: ['a', 'b', 'c'], rotation, maskIds: ['a'] });
    assert.deepEqual([masked.heroId, masked.usedMask, masked.rotation.turns.a], ['a', true, 1]);
    const waiting = drawHeroOfTheDay({ presentIds: ['a', 'b', 'c'], rotation, maskIds: ['b'] });
    assert.equal(waiting.rotation.turns.b, 1);
    const away = drawHeroOfTheDay({ presentIds: ['b', 'c'], rosterIds: ['a', 'b', 'c'], rotation, maskIds: ['a'] });
    assert.equal(away.usedMask, false);
    assert.notEqual(away.heroId, 'a');
    // Two masks: one today, the other stays for next time.
    assert.equal(drawHeroOfTheDay({ presentIds: ['a', 'b', 'c'], rotation, maskIds: ['b', 'c'], draw: () => 1 }).heroId, 'c');
});

test('children who left drop out, a new school year starts clean, old records are read', () => {
    assert.deepEqual(readHeroTurns({ turns: { a: 2, gone: 5, b: 1 } }, ['a', 'b']).turns, { a: 1, b: 0 });
    assert.deepEqual(readHeroTurns({ turns: { a: 2, b: 1 }, lastHeroId: 'a', yearKey: '2025' }, ['a', 'b'], '2026'), { turns: { a: 0, b: 0 }, lastHeroId: null, recentIds: [] });
    assert.deepEqual(readHeroTurns({ cycleHeroIds: ['a', 'gone'], lastHeroId: 'a', cycleSize: 3 }, ['a', 'b', 'c']).turns, { a: 1, b: 0, c: 0 });
});

test('one child, two children, nobody', () => {
    assert.equal(drawHeroOfTheDay({ presentIds: ['a'], rotation: { turns: { a: 1 }, lastHeroId: 'a' } }).heroId, 'a');
    let rotation = null; const seen = [];
    for (let i = 0; i < 6; i += 1) { const r = drawHeroOfTheDay({ presentIds: ['a', 'b'], rotation }); rotation = r.rotation; seen.push(r.heroId); }
    assert.ok(seen.every((id, i) => !i || id !== seen[i - 1]));
    assert.deepEqual(drawHeroOfTheDay({ presentIds: [] }), { heroId: null, usedMask: false, rotation: null });
});
});

describe('Fair picker', () => {
const CLASS = ['a', 'b', 'c', 'd', 'e'];

test('nobody gets a second turn until everyone here has had one', () => {
    let fair = normalizeFairPicker(null);
    const seen = [];
    for (let i = 0; i < 5; i++) {
        const r = pickTurn(fair, { presentIds: CLASS });
        seen.push(r.id);
        fair = r.next;
        assert.equal(r.freshRound, false);
    }
    assert.deepEqual([...seen].sort(), CLASS);
    const sixth = pickTurn(fair, { presentIds: CLASS });
    assert.equal(sixth.freshRound, true);
    assert.equal(sixth.next.round, 2);
    assert.notEqual(sixth.id, seen[4], 'the last child is not picked straight again');
});

test('a child who is away keeps waiting and the round does not close without them', () => {
    let fair = normalizeFairPicker(null);
    const present = ['a', 'b', 'c', 'd'];
    for (let i = 0; i < 4; i++) fair = pickTurn(fair, { presentIds: present }).next;
    const status = fairStatus(fair, { classIds: CLASS, presentIds: present });
    assert.deepEqual(status.waiting, []);
    assert.deepEqual(status.away, ['e']);
    // Next lesson, everyone is back: e is the only one still owed a turn.
    const next = pickTurn(fair, { presentIds: CLASS });
    assert.equal(next.id, 'e');
});

test('picking from one team only uses that team, and "not now" gives the turn back', () => {
    const fair = normalizeFairPicker(null);
    const r = pickTurn(fair, { presentIds: CLASS, poolIds: ['b', 'd'] });
    assert.ok(['b', 'd'].includes(r.id));
    const back = passTurn(r.next, r.id);
    assert.deepEqual(back.taken, []);
    assert.deepEqual(back.recent, []);
    assert.deepEqual(back.counts, {});
    assert.equal(pickTurn(fair, { presentIds: [] }), null);
});

test('a fresh round clears turns but keeps the round count going', () => {
    const fair = { round: 3, taken: ['a', 'b'], counts: { a: 2 } };
    const fresh = freshRound(fair);
    assert.equal(fresh.round, 4);
    assert.deepEqual(fresh.taken, []);
    assert.deepEqual(fresh.counts, { a: 2 });
});
});
