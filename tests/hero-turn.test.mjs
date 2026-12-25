import test from 'node:test';
import assert from 'node:assert/strict';
import { drawHeroOfTheDay, luck, readHeroTurns } from '../utils/heroTurn.mjs';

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
