import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGuildCrown, hallCrownChapterKey, guildCrownLine, classHasGuildMembers } from '../features/guildCrownCore.mjs';

const students = [
    { id: 'a', name: 'Anna', classId: 'c1', guildId: 'dragon_flame' },
    { id: 'b', name: 'Bill', classId: 'c1', guildId: 'dragon_flame' },
    { id: 'c', name: 'Cleo', classId: 'c2', guildId: 'dragon_flame' },
    { id: 'd', name: 'Dora', classId: 'c1', guildId: 'owl_wisdom' },
    { id: 'e', name: 'Eli', classId: 'c2', guildId: 'owl_wisdom' },
    { id: 'f', name: 'Fay', classId: 'c1', guildId: 'grizzly_might' },
    { id: 'g', name: 'Gus', classId: 'c2', guildId: 'phoenix_rising' },
];

const live = {
    dragon_flame: { chapters: { m2026_11: { glory: 30, members: { a: 12, b: 8, c: 10 } } } },
    owl_wisdom: { chapters: { m2026_11: { glory: 24, members: { d: 14, e: 10 } } } },
    grizzly_might: { chapters: { m2026_11: { glory: 4, members: { f: 4 } } } },
    phoenix_rising: { chapters: {} },
};

test('crowns the best Glory per member from live chapter data when not sealed', () => {
    const crown = buildGuildCrown({ allGuildScores: live, students, monthKey: '2026-11', schoolYearKey: '2026-2027', classId: 'c1' });
    assert.equal(crown.key, 'm2026_11');
    assert.equal(crown.monthName, 'November');
    assert.equal(crown.sealed, false);
    assert.deepEqual(crown.winners, ['owl_wisdom']); // 12 per member beats Dragon's 10
    assert.equal(crown.rows[0].guildId, 'owl_wisdom');
    assert.equal(crown.rows[1].guildId, 'dragon_flame');
    assert.equal(crown.rows.at(-1).place, null); // Phoenix earned nothing
    assert.deepEqual(crown.classHeroes.owl_wisdom.map((h) => h.name), ['Dora']);
    assert.equal(crown.rows[0].crowns, 5 + 1); // 1st + Unity Seal (both members have 6+)
});

test('sealed results win over live data and crowns add to earlier Chapters', () => {
    const sealed = {
        dragon_flame: { ...live.dragon_flame, sealedChapters: { m2026_10: { crowns: 5, place: 1 }, m2026_11: { place: 1, perMember: 10, glory: 30, crowns: 5, placeCrowns: 5 } } },
        owl_wisdom: { ...live.owl_wisdom, sealedChapters: { m2026_10: { crowns: 3, place: 2 }, m2026_11: { place: 2, perMember: 9, crowns: 3 } } },
        grizzly_might: { sealedChapters: { m2026_11: { place: 3, perMember: 4, crowns: 2 } } },
        phoenix_rising: { sealedChapters: { m2026_11: { place: null, crowns: 0 } } },
    };
    const crown = buildGuildCrown({ allGuildScores: sealed, students, monthKey: '2026-11', schoolYearKey: '2026-2027', classId: 'c1' });
    assert.equal(crown.sealed, true);
    assert.deepEqual(crown.winners, ['dragon_flame']);
    const dragon = crown.rows.find((r) => r.guildId === 'dragon_flame');
    assert.equal(dragon.crownsBefore, 5);
    assert.equal(dragon.crownsAfter, 10);
    // Every member of the watching class in the winning guild, most Glory first.
    assert.deepEqual(crown.classHeroes.dragon_flame.map((h) => h.name), ['Anna', 'Bill']);
});

test('ties share the crown', () => {
    const tie = {
        dragon_flame: { chapters: { m2026_11: { glory: 18, members: { a: 8, b: 5, c: 5 } } } },
        owl_wisdom: { chapters: { m2026_11: { glory: 12, members: { d: 7, e: 5 } } } },
    };
    const crown = buildGuildCrown({ allGuildScores: tie, students, monthKey: '2026-11', schoolYearKey: '2026-2027' });
    assert.deepEqual(crown.winners.sort(), ['dragon_flame', 'owl_wisdom']);
    assert.match(guildCrownLine(crown), /share the crown of November/);
});

test('nothing to crown outside the year, before the race or with no Glory', () => {
    assert.equal(buildGuildCrown({ allGuildScores: live, students, monthKey: '2026-07', schoolYearKey: '2026-2027' }), null);
    assert.equal(buildGuildCrown({ allGuildScores: live, students, monthKey: '2026-11', schoolYearKey: '2026-2027', firstKey: 'm2026_12' }), null);
    assert.equal(buildGuildCrown({ allGuildScores: { dragon_flame: { chapters: {} } }, students, monthKey: '2026-11', schoolYearKey: '2026-2027' }), null);
    assert.equal(buildGuildCrown({ allGuildScores: {}, students, monthKey: '2026-11', schoolYearKey: '2026-2027' }), null);
});

test('the Guild Hall crowns last month once, in the first two weeks', () => {
    assert.equal(hallCrownChapterKey(new Date(2026, 11, 1)), 'm2026_11');
    assert.equal(hallCrownChapterKey(new Date(2027, 0, 3)), 'm2026_12');
    assert.equal(hallCrownChapterKey(new Date(2026, 11, 1), 'm2026_11'), null);
    assert.equal(hallCrownChapterKey(new Date(2026, 11, 20)), null);
});

test('only a class sorted into guilds gets the Guild of the Month', () => {
    assert.equal(classHasGuildMembers(students, 'c1'), true);
    assert.equal(classHasGuildMembers(students, 'c9'), false);
    const unsorted = Array.from({ length: 10 }, (_, i) => ({ id: `u${i}`, classId: 'u', guildId: null }));
    assert.equal(classHasGuildMembers(unsorted, 'u'), false);
    // One stray student in a guild is not a sorted class.
    assert.equal(classHasGuildMembers([...unsorted.slice(1), { id: 'x', classId: 'u', guildId: 'owl_wisdom' }], 'u'), false);
    // A sorted class with two newcomers still waiting for the Sorting Quiz.
    const sorted = unsorted.map((s, i) => ({ ...s, guildId: i < 8 ? 'dragon_flame' : null }));
    assert.equal(classHasGuildMembers(sorted, 'u'), true);
});
