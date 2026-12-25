import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTS, BAR, FINALE, HUSH, RISE, buildShowPlan, chooseAct, stopAt, turnAt } from '../features/heroDawn/plan.mjs';
import { LANTERN, callingNames, gatherAround, hangLanterns, ringPose } from '../features/heroDawn/layout.mjs';
import { heroSeason, heroStory } from '../features/heroDawn/story.mjs';
import { heroFaceHtml } from '../features/heroDawn/face.mjs';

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
