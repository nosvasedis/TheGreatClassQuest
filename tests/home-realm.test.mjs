import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { balloonsAloft, farRealmHtml, placeBalloons, realmParty, routeAt, stopsCrossed, villageRealmHtml } from '../features/homeRealm.mjs';
import { keepSeen, readSeen } from '../features/homeRealmMemory.mjs';
import { untilWords } from '../features/homeSundialWords.mjs';
import { isFeastDay } from '../features/homeSchoolFacts.mjs';
import { QUEST_MAP_ZONES } from '../features/questMapZones.mjs';

const art = (name) => `/${name}.avif`;
const through = { open: true, completed: true };
const sealed = { open: false, state: 'sealed', runes: [{ id: 'a', met: false }] };
const party = (id, percent, more = {}) => realmParty({ id, name: `Class ${id}`, logo: '🦊', league: 'A', stars: percent, goal: 100, portal: percent >= 100 ? through : null, ...more });

test('a balloon stands where the class stands: always on the picture, never jumping on the way', () => {
    for (const view of ['wide', 'tall', 'near']) {
        let last = routeAt(0, view);
        for (let reach = 1; reach <= 200; reach += 1) {
            const [x, y] = routeAt(reach, view);
            assert.ok(x > 5 && x < 95 && y > 3 && y < 70, `${view} ${reach}: ${x},${y}`);
            assert.ok(Math.hypot(x - last[0], y - last[1]) < 7, `${view} ${reach} leaps`);
            last = [x, y];
        }
        assert.deepEqual(routeAt(260, view), routeAt(200, view));
    }
});

test('only a class that stepped through the Portal flies past 100%', () => {
    assert.equal(party('a', 140, { portal: sealed }).reach, 100);
    assert.equal(party('a', 140).reach, 140);
    assert.equal(party('a', 260).reach, 200);
    assert.equal(realmParty({ id: 'x', name: 'x', stars: 5, goal: 0 }).reach, 0);
});

test('what flies further away is smaller', () => {
    for (const view of ['wide', 'tall', 'near']) {
        const sizes = [0, 40, 80, 100, 150, 200].map((reach) => routeAt(reach, view)[2]);
        assert.deepEqual(sizes, [...sizes].sort((a, b) => b - a));
    }
});

test('the leaders fly, and the teacher\'s own class always does', () => {
    const all = [90, 80, 70, 60, 50, 40, 10].map((p, i) => party(`c${i}`, p, { mine: i === 6 }));
    const up = balloonsAloft(all);
    assert.equal(up.length, 5);
    assert.deepEqual(up.map((p) => p.id), ['c0', 'c1', 'c2', 'c3', 'c6']);
});

test('classes at the same place fly side by side', () => {
    const placed = placeBalloons([party('a', 50), party('b', 50), party('c', 50.4), party('d', 49)]);
    placed.forEach((p, i) => placed.slice(i + 1).forEach((q) => assert.ok(Math.abs(p.x - q.x) > 3.5 || Math.abs(p.y - q.y) > 10)));
});

test('the milestones are the map\'s own', () => {
    assert.deepEqual(stopsCrossed(25, 101).map((s) => s.id), [...QUEST_MAP_ZONES.slice(1).map((z) => z.id), 'portal']);
    assert.deepEqual(stopsCrossed(30, 59), []);
    assert.equal(stopsCrossed(150, 200).at(-1).at, 200);
});

test('banners fly over the realms somebody has reached, and the sky realm shows when it is near', () => {
    const early = villageRealmHtml({ parties: [party('a', 35), party('b', 5)], league: 'A' }, { art });
    assert.match(early, /hr-banner[^"]*is-reached"[^>]*data-realm="silver"/);
    assert.doesNotMatch(early, /is-reached"[^>]*data-realm="gold"/);
    assert.match(early, /Silver Peaks, 1 class here/);
    const far = (percent, more) => farRealmHtml({ parties: [party('a', percent, more)], shining: 3 }, { art });
    assert.match(far(35), /data-isle="asleep"/);
    assert.match(far(90), /data-isle="awake"/);
    assert.match(far(104, { portal: sealed }), /data-isle="gate"/);
    assert.match(far(130), /data-isle="open"/);
    assert.equal(far(130).match(/is-lit/g).length, 2); // 110 and 125
    assert.equal(far(104, { portal: sealed }).match(/is-lit/g), null);
    assert.doesNotMatch(far(35), /<button/); // it lies behind the land, where nothing can be pressed
});

test('an empty school still has its road, and names are escaped', () => {
    const none = villageRealmHtml({}, { art });
    assert.doesNotMatch(none, /hr-balloon/);
    assert.match(none, /Bronze Meadows, nobody here yet/);
    const odd = villageRealmHtml({ parties: [party('a', 20, { name: '<b>"x"' })] }, { art });
    assert.doesNotMatch(odd, /<b>"x"/);
});

test('a flight waits until it can be seen, and a new month starts from the green', () => {
    const kept = {}; const box = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
    const day = new Date(2026, 9, 5);
    keepSeen({ a: 20 }, day, box);
    keepSeen({ a: 20.2 }, day, box);
    assert.equal(readSeen(day, box).a, 20);
    keepSeen({ a: 24, b: 3 }, day, box);
    assert.deepEqual(readSeen(day, box), { a: 24, b: 3 });
    assert.deepEqual(readSeen(new Date(2026, 10, 1), box), {});
    assert.deepEqual(readSeen(day, { getItem: () => 'nonsense' }), {});
});

test('days to remember quietly are no feast; birthdays are', () => {
    assert.equal(isFeastDay({ day: { name: 'Polytechnic Day', scene: 'remembrance' }, soon: [{ inDays: 0, icon: '🎂' }] }), false);
    assert.equal(isFeastDay({ day: { name: 'Carnival', scene: 'kites' } }), true);
    assert.equal(isFeastDay({ soon: [{ inDays: 0, icon: '🎂' }] }), true);
    assert.equal(isFeastDay({ soon: [{ inDays: 1, icon: '🎂' }, { inDays: 0, icon: '📜' }] }), false);
});

test('the sundial says how long until the sun sets', () => {
    assert.equal(untilWords(125 * 60000), 'in 2 h 5 min');
    assert.equal(untilWords(120 * 60000), 'in 2 h');
    assert.equal(untilWords(40 * 60000), 'in 40 min');
    assert.equal(untilWords(1000), 'right now');
});

test('the realm and the sundial move by transform and opacity alone', async () => {
    for (const file of ['home_realm', 'home_sundial']) {
        const css = (await readFile(new URL(`../styles/${file}.css`, import.meta.url), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
        for (const [, name, body] of css.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)) {
            const moved = [...body.matchAll(/([a-z-]+):/g)].map((m) => m[1]).filter((p) => !['transform', 'opacity'].includes(p));
            assert.deepEqual(moved, [], `${name} in ${file}.css`);
        }
        assert.match(css, /prefers-reduced-motion: reduce/);
        assert.match(css, /data-wx-lite="1"/);
    }
});
