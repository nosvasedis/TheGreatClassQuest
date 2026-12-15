import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_MOVES, attackTier, moveFor, turnMs, heroBattle, attackCall, bossReaction, heroStandeeHtml, bandHeroes, paradeGroups, groupMs } from '../features/realmRaidHeroes.mjs';

const today = new Date(2026, 11, 16, 11);
const heroes = {
    s1: { name: 'Anna', heroClass: 'Guardian', avatar: 'a.png' },
    s2: { name: 'Bob', heroClass: 'Sage' },
    s3: { name: 'Cleo', heroClass: '' },
    s4: { name: 'Dimitris', heroClass: 'Paladin' }
};
// byDay: { day: { studentId: stars } } for class c1 (others: pass `more` keyed by class).
function view(byDay, league = 'A', more = {}) {
    const byDayClassHero = {};
    Object.entries(byDay).forEach(([day, heroes]) => { byDayClassHero[day] = { c1: heroes }; });
    Object.entries(more).forEach(([day, classes]) => { byDayClassHero[day] = { ...(byDayClassHero[day] || {}), ...classes }; });
    return {
        raid: { raidId: 'winter_2026', start: new Date(2026, 11, 14), phase: 'active' },
        rows: [{ classId: 'c1', name: 'Little Owls', league }, { classId: 'c2', name: 'Star Foxes', league }],
        tally: { byDayClassHero }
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

test("a class's battle only plays stars logged in that class, even before its roster loads", () => {
    const v = view({ '2026-12-16': { s1: 2 } }, 'A', { '2026-12-16': { c2: { x9: 4 } } });
    const noRoster = heroBattle(v, 'c1', { today, heroes: {} });
    assert.deepEqual(noRoster.turns.map((t) => [t.studentId, t.stars]), [['s1', 2]]);
    assert.equal(noRoster.total, 2);
    const other = heroBattle(v, 'c2', { today, heroes: {} });
    assert.equal(other.total, 4);
});

test('the projector run marches in small groups and keeps the ultimates last', () => {
    const mk = (n) => Array.from({ length: n }, (_, i) => ({ studentId: `s${i}`, stars: i + 1, tier: Math.min(4, i + 1) }));
    assert.deepEqual(paradeGroups(mk(3)).map((g) => g.length), [1, 1, 1]);
    assert.deepEqual(paradeGroups(mk(7)).map((g) => g.length), [2, 2, 3]);
    assert.deepEqual(paradeGroups(mk(11)).map((g) => g.length), [3, 3, 3, 2]);
    assert.deepEqual(paradeGroups(mk(16)).map((g) => g.length), [4, 4, 4, 4]);
    const groups = paradeGroups(mk(11));
    assert.equal(groups.flat().map((t) => t.studentId).join(), mk(11).map((t) => t.studentId).join());
    // A class of 11 (Dot's Junior A) fits in about 15-20 seconds with its finale.
    const ms = groups.reduce((sum, g) => sum + groupMs(g), 0) + 800 + 2700;
    assert.ok(ms >= 12000 && ms <= 21000, `parade lasts ${ms} ms`);
    assert.ok(groupMs([{ tier: 4 }, { tier: 1 }]) > groupMs([{ tier: 1 }, { tier: 1 }]));
});

test('the standee is the avatar as it is, with the class tool beside it (no drawn body)', () => {
    const html = heroStandeeHtml({ id: 's1', name: 'Anna', heroClass: 'Scholar', avatar: 'full.png' });
    assert.match(html, /class="rrh__card"><img src="full\.png"/);
    assert.match(html, /class="rrh__tool"/);
    assert.match(html, /class="rrh__sigil"/);
    assert.doesNotMatch(html, /rrh__body|rrh__gear|rrh__face/);
});
