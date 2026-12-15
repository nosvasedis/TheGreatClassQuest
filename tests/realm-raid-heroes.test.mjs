import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_MOVES, attackTier, moveFor, turnMs, heroBattle, attackCall, bossReaction, heroStandeeHtml, bandHeroes } from '../features/realmRaidHeroes.mjs';

const today = new Date(2026, 11, 16, 11);
const heroes = {
    s1: { name: 'Anna', heroClass: 'Guardian', avatar: 'a.png' },
    s2: { name: 'Bob', heroClass: 'Sage' },
    s3: { name: 'Cleo', heroClass: '' },
    s4: { name: 'Dimitris', heroClass: 'Paladin' }
};
function view(byDayHero, league = 'A') {
    return {
        raid: { raidId: 'winter_2026', start: new Date(2026, 11, 14), phase: 'active' },
        rows: [{ classId: 'c1', name: 'Little Owls', league }],
        tally: { byDayHero }
    };
}

test('three attacks per hero class by the day\'s stars, then the ultimate above 3', () => {
    assert.deepEqual([0.5, 1, 1.5, 2, 2.5, 3, 3.5, 6].map(attackTier), [1, 1, 2, 2, 3, 3, 4, 4]);
    for (const moves of Object.values(HERO_MOVES)) {
        assert.equal(moves.length, 4);
        assert.equal(new Set(moves).size, 4);
    }
    assert.equal(moveFor('sage', 4), 'Wish of a Thousand Stars');
    assert.equal(moveFor('nobody', 1), 'Star Strike');
    assert.ok(turnMs(4) > turnMs(3) && turnMs(3) > turnMs(2) && turnMs(2) > turnMs(1));
});

test('heroes attack weakest first so ultimates close the show; only unseen ones replay', () => {
    const v = view({ '2026-12-16': { s1: 1, s2: 4.5, s3: 2, s4: 3 } });
    const b = heroBattle(v, 'c1', { today, heroes });
    assert.equal(b.isToday, true);
    assert.deepEqual(b.turns.map((t) => [t.name, t.tier]), [['Anna', 1], ['Cleo', 2], ['Dimitris', 3], ['Bob', 4]]);
    assert.equal(b.turns[3].move, 'Wish of a Thousand Stars');
    assert.equal(b.turns[3].ultimate, true);
    assert.equal(b.turns[1].move, 'Shooting Stars');
    assert.equal(b.total, 10.5);
    const fresh = heroBattle(v, 'c1', { today, heroes, seen: { s1: 1, s2: 3, s4: 3 }, all: false });
    assert.deepEqual(fresh.turns.map((t) => t.name), ['Cleo', 'Bob']);
    assert.equal(fresh.allTurns.length, 4);
});

test('with no stars yet today the class replays its latest raid day, never one before the raid', () => {
    const b = heroBattle(view({ '2026-12-14': { s1: 2 } }), 'c1', { today, heroes });
    assert.equal(b.day, '2026-12-14');
    assert.equal(b.when, 'on Monday');
    assert.equal(heroBattle(view({ '2026-12-11': { s1: 2 } }), 'c1', { today, heroes }), null);
    assert.equal(heroBattle(view({}), 'c1', { today, heroes }), null);
    assert.equal(heroBattle(view({ '2026-12-16': { s1: 1 } }), 'nope', { today, heroes }), null);
});

test('words stay gentle and fit the league', () => {
    const young = heroBattle(view({ '2026-12-16': { s1: 1 } }, 'Junior A'), 'c1', { today, heroes });
    assert.equal(young.tier, 'young');
    const words = [young.title, young.sub, young.totalLine, attackCall({ ultimate: true }, 'young'), attackCall({ move: 'Rune Shot' }),
        ...[1, 2, 3, 4].flatMap((t) => ['young', 'mid', 'senior'].flatMap((w) => [0, 1].map((k) => bossReaction(t, w, k))))].join(' ');
    assert.doesNotMatch(words, /\b(hurt|kill|die|dead|blood|pain|destroy|ouch)\b/i);
    assert.equal(attackCall({ move: 'Rune Shot' }), 'Rune Shot!');
});

test('standees: the student\'s own avatar, or their initial, escaped', () => {
    const withPic = heroStandeeHtml({ id: 's1', name: 'Anna', heroClass: 'Guardian', avatar: 'x.png?a=1&b="2"' });
    assert.match(withPic, /rrh--guardian/);
    assert.match(withPic, /<img src="x\.png\?a=1&amp;b=&quot;2&quot;"/);
    const letter = heroStandeeHtml({ id: 's9', name: '<ïris>', heroClass: 'Sage' });
    assert.match(letter, /rrh--sage/);
    assert.match(letter, /<b style="--tone:#[0-9a-f]{6}">&lt;<\/b>/);
    assert.match(heroStandeeHtml({ name: 'Zoe' }), /rrh--adventurer/);
});

test('a band shows its brightest heroes first, then A to Z', () => {
    const students = [{ id: 'a', name: 'Zed' }, { id: 'b', name: 'Amy' }, { id: 'c', name: 'Bea' }, { id: 'd', name: 'Cal' }];
    const band = bandHeroes(students, { a: { stars: 5 }, c: { stars: 2 } });
    assert.deepEqual(band.map((s) => s.name), ['Zed', 'Bea', 'Amy']);
});
