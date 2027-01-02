import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { bookSealIds, buildSealBook, buildSealBookView, collectNewSeals, evaluateSeals, newSealPresses, PERSONAL_SLOTS, sealArtHtml, sealDateKey, sealReason, SEALS, sealsPressedOn, SHARED_SEALS } from '../features/heroSealsCore.mjs';
import { partySealsHtml } from '../features/questWorld/partyBook.mjs';
import { sealStonesHtml, standClear, stoneSpot } from '../features/questWorld/sealStones.mjs';
import { pointAtProgress } from '../features/questWorld/worldGeometry.mjs';
import { sealOutlook, sealsWithinReach } from '../features/sealProgressCore.mjs';
import { sealsOnRoad, sealStones, starsByDay } from '../features/sealRoadCore.mjs';
import { classSheetHtml, pressingSheetHtml } from '../features/sealSceneView.mjs';

describe('Hero seals', () => {
const award = (date, reason, stars = 1) => ({ date, reason, stars });

test('every seal is complete and every shared seal exists', () => {
    for (const s of Object.values(SEALS)) {
        assert.ok(s.id && s.name && /^#[0-9a-f]{6}$/i.test(s.tint) && s.how && s.told, s.id);
    }
    SHARED_SEALS.forEach((id) => assert.ok(SEALS[id], id));
    assert.equal(SHARED_SEALS.length, 10);
});

test('sealDateKey reads the app\'s date shapes', () => {
    assert.equal(sealDateKey('04-10-2026'), '2026-10-04');
    assert.equal(sealDateKey('2026-10-04'), '2026-10-04');
    assert.equal(sealDateKey({ seconds: new Date(2026, 9, 4, 12).getTime() / 1000 }), '2026-10-04');
    assert.equal(sealDateKey(''), '');
});

test('the book branches per child and stays stable', () => {
    const a = buildSealBook({ studentId: 'a1', heroClass: 'Guardian', guildId: 'owl_wisdom', trials: [{ pct: 95 }, { pct: 91 }] });
    assert.equal(a.path, 'path_guardian');
    assert.equal(a.guild, 'guild_owl_wisdom');
    assert.equal(a.quill, 'quill_golden');
    assert.equal(a.hearth, 'hearth_full_moon');
    assert.notEqual(a.wild1, a.wild2);
    assert.deepEqual(buildSealBook({ studentId: 'a1', heroClass: 'Guardian', guildId: 'owl_wisdom', trials: [{ pct: 95 }] }), a);

    const b = buildSealBook({ studentId: 'b2', recentAbsences: 3, occasions: ['03-12'], hasOccasion: true, usesTrials: false });
    assert.equal(b.path, 'path_choose');
    assert.equal(b.guild, 'guild_sorted');
    assert.equal(b.quill, 'quill_star');
    assert.equal(b.hearth, 'hearth_return');
    assert.equal(b.wild1, 'wild_candle');

    // Different children draw different wild seals somewhere in a class.
    const draws = new Set(Array.from({ length: 12 }, (_, i) => buildSealBook({ studentId: `kid${i}` }).wild1));
    assert.ok(draws.size >= 3);
    assert.equal(bookSealIds(a).length, SHARED_SEALS.length + PERSONAL_SLOTS.length);
});

test('a stored book keeps drawn slots, identity slots follow the child, earned seals never move', () => {
    const stored = { path: 'path_choose', quill: 'quill_rising', hearth: 'hearth_return', guild: 'guild_sorted', wild1: 'wild_chain', wild2: 'wild_generous' };
    const next = buildSealBook({ studentId: 'x', heroClass: 'Sage', guildId: 'dragon_flame', trials: [{ pct: 99 }] }, stored);
    assert.equal(next.path, 'path_sage');
    assert.equal(next.guild, 'guild_dragon_flame');
    assert.equal(next.quill, 'quill_rising');
    assert.equal(next.hearth, 'hearth_return');
    assert.equal(next.wild1, 'wild_chain');
    const kept = buildSealBook({ studentId: 'x', heroClass: 'Sage', earned: { path_choose: { date: '2026-09-10' } } }, stored);
    assert.equal(kept.path, 'path_choose');
});

test('virtues, the Four Winds and the guild month', () => {
    const awards = [
        award('2026-09-08', 'respect'), award('2026-09-10', 'teamwork', 2), award('2026-10-01', 'creativity'),
        award('2026-10-02', 'focus'), award('2026-10-03', 'respect'), award('2026-10-03', 'teamwork', 3), award('2026-10-04', 'focus', 4),
    ];
    const ids = ['virtue_respect', 'virtue_creativity', 'virtue_teamwork', 'virtue_focus', 'four_winds', 'guild_owl_wisdom', 'wild_bright_day'];
    const out = evaluateSeals(ids, { today: '2026-10-04', awards, guildId: 'owl_wisdom' });
    assert.equal(out.virtue_respect.date, '2026-09-08');
    assert.equal(out.virtue_creativity.date, '2026-10-01');
    assert.equal(out.four_winds.date, '2026-10-03');
    assert.equal(out.guild_owl_wisdom.date, '2026-10-04');
    assert.equal(out.wild_bright_day.date, '2026-10-03');
    // Younger leagues need 8 stars.
    const young = evaluateSeals(['guild_owl_wisdom'], { today: '2026-10-04', awards, guildId: 'owl_wisdom', young: true });
    assert.equal(young.guild_owl_wisdom.date, '2026-10-04');
    const short = awards.slice(0, -1);
    assert.equal(evaluateSeals(['guild_owl_wisdom'], { today: '2026-10-04', awards: short, guildId: 'owl_wisdom' }).guild_owl_wisdom, undefined);
    assert.equal(evaluateSeals(['guild_owl_wisdom'], { today: '2026-10-04', awards: [...short, award('2026-10-04', 'focus', 2)], guildId: 'owl_wisdom', young: true }).guild_owl_wisdom.date, '2026-10-04');
    assert.equal(evaluateSeals(['guild_owl_wisdom'], { today: '2026-10-04', awards: [...short, award('2026-10-04', 'focus', 2)], guildId: 'owl_wisdom' }).guild_owl_wisdom, undefined);
});

test('Steadfast needs ten lessons in a row; an absence restarts the count', () => {
    const lessons = Array.from({ length: 14 }, (_, i) => `2026-09-${String(i + 1).padStart(2, '0')}`);
    assert.equal(evaluateSeals(['steadfast'], { today: '2026-09-30', lessons }).steadfast.date, '2026-09-10');
    const out = evaluateSeals(['steadfast'], { today: '2026-09-30', lessons, absences: ['2026-09-05'] });
    assert.equal(out.steadfast, undefined);
    // Today's lesson only counts with a star that proves the child was there.
    const ten = lessons.slice(0, 10);
    assert.equal(evaluateSeals(['steadfast'], { today: '2026-09-10', lessons: ten }).steadfast, undefined);
    assert.equal(evaluateSeals(['steadfast'], { today: '2026-09-10', lessons: ten, awards: [award('2026-09-10', 'focus')] }).steadfast.date, '2026-09-10');
});

test('personal best needs two earlier results of that kind', () => {
    const trials = [
        { date: '2026-09-01', type: 'test', pct: 70 }, { date: '2026-09-08', type: 'dictation', pct: 60 },
        { date: '2026-09-15', type: 'test', pct: 72 }, { date: '2026-09-22', type: 'test', pct: 71 },
        { date: '2026-09-29', type: 'test', pct: 82 },
    ];
    assert.equal(evaluateSeals(['personal_best'], { today: '2026-10-04', trials }).personal_best.date, '2026-09-29');
    assert.equal(evaluateSeals(['quill_rising'], { today: '2026-10-04', trials }).quill_rising.date, '2026-09-29');
    assert.equal(evaluateSeals(['quill_bright'], { today: '2026-10-04', trials }).quill_bright, undefined);
    const golden = [90, 95, 80, 91, 92, 99].map((pct, i) => ({ date: `2026-09-0${i + 1}`, type: 'test', pct }));
    assert.equal(evaluateSeals(['quill_golden'], { today: '2026-10-04', trials: golden }).quill_golden.date, '2026-09-06');
});

test('hearth seals: welcome home and a full month', () => {
    const lessons = ['2026-09-01', '2026-09-03', '2026-09-08', '2026-09-10', '2026-09-15', '2026-10-01', '2026-10-03'];
    const back = evaluateSeals(['hearth_return'], { today: '2026-10-04', lessons, absences: ['2026-09-03'], awards: [award('2026-09-08', 'focus')] });
    assert.equal(back.hearth_return.date, '2026-09-08');
    const noStar = evaluateSeals(['hearth_return'], { today: '2026-10-04', lessons, absences: ['2026-09-03'], awards: [award('2026-09-10', 'focus')] });
    assert.equal(noStar.hearth_return, undefined);
    assert.equal(evaluateSeals(['hearth_full_moon'], { today: '2026-10-04', lessons }).hearth_full_moon.date, '2026-09-15');
    // The current month never counts, nor a month joined part-way.
    assert.equal(evaluateSeals(['hearth_full_moon'], { today: '2026-09-20', lessons }).hearth_full_moon, undefined);
    assert.equal(evaluateSeals(['hearth_full_moon'], { today: '2026-10-04', lessons, joinedMonth: '2026-09' }).hearth_full_moon, undefined);
});

test('attendance seals count only lessons the Quest kept', () => {
    // The year opened on 18 September; the class's first record is on 1 October.
    const sept = ['2026-09-18', '2026-09-21', '2026-09-23', '2026-09-25', '2026-09-28', '2026-09-30'];
    const oct = ['2026-10-01', '2026-10-05', '2026-10-07', '2026-10-09', '2026-10-12', '2026-10-14', '2026-10-16', '2026-10-19', '2026-10-21', '2026-10-23', '2026-10-26', '2026-10-28', '2026-10-30'];
    const lessons = [...sept, ...oct];
    const base = { today: '2026-11-02', lessons, trackedFrom: '2026-10-01', openingDay: '2026-09-18' };
    // September had no records at all: not a whole month, and no part of a streak.
    assert.equal(evaluateSeals(['hearth_full_moon'], { ...base, today: '2026-10-04' }).hearth_full_moon, undefined);
    assert.equal(evaluateSeals(['steadfast'], { ...base, today: '2026-10-09' }).steadfast, undefined);
    assert.equal(evaluateSeals(['steadfast'], base).steadfast.date, '2026-10-23');
    assert.equal(evaluateSeals(['hearth_full_moon'], base).hearth_full_moon.date, '2026-10-30');
    // Even with September records, a year opened after the first week leaves September partial.
    assert.equal(evaluateSeals(['hearth_full_moon'], { ...base, today: '2026-10-04', trackedFrom: '2026-09-18' }).hearth_full_moon, undefined);
    // An absence before the first record does not make a "welcome home".
    const back = evaluateSeals(['hearth_return'], { ...base, absences: ['2026-09-21'], awards: [award('2026-09-23', 'focus')] });
    assert.equal(back.hearth_return, undefined);
});

test('candle star lands on the first lesson on or after the special day', () => {
    const lessons = ['2026-03-10', '2026-03-12', '2026-03-17'];
    const facts = { today: '2026-04-01', lessons, occasions: ['03-11'] };
    assert.equal(evaluateSeals(['wild_candle'], { ...facts, awards: [award('2026-03-12', 'focus')] }).wild_candle.date, '2026-03-12');
    assert.equal(evaluateSeals(['wild_candle'], { ...facts, awards: [award('2026-03-17', 'focus')] }).wild_candle, undefined);
});

test('boons, champions, oaths, chains and status seals', () => {
    const lessons = ['2026-09-01', '2026-09-03', '2026-09-08', '2026-09-10', '2026-09-15', '2026-09-17'];
    const out = evaluateSeals(
        ['open_hand', 'wild_generous', 'wild_kindred', 'quiz_champion', 'oathkeeper', 'wild_chain', 'path_sage', 'wild_story_hero', 'wild_familiar', 'wild_collector', 'wild_early_light', 'wild_training'],
        {
            today: '2026-10-04', lessons,
            awards: [...lessons.slice(1).map((d) => award(d, 'focus')), award('2026-09-20', 'torn_map', 0.5)],
            boonsGiven: ['2026-09-20', '2026-09-03', '2026-09-10'], boonsReceived: ['2026-09-17'],
            championDates: ['2026-09-25'], oathKeptDates: ['2026-09-30'], firstStarDates: ['2026-09-10'],
            heroClass: 'Sage', heroLevel: 1, heroOfDayWins: 2, familiarAlive: true, inventoryCount: 3,
        },
    );
    assert.equal(out.open_hand.date, '2026-09-03');
    assert.equal(out.wild_generous.date, '2026-09-20');
    assert.equal(out.wild_kindred.date, '2026-09-17');
    assert.equal(out.quiz_champion.date, '2026-09-25');
    assert.equal(out.oathkeeper.date, '2026-09-30');
    assert.equal(out.wild_chain.date, '2026-09-17');
    assert.equal(out.path_sage.date, '2026-10-04');
    assert.ok(out.wild_story_hero && out.wild_familiar && out.wild_collector && out.wild_early_light);
    assert.equal(out.wild_training.date, '2026-09-20');
    // A path seal belongs to its own path only.
    assert.equal(evaluateSeals(['path_guardian'], { today: '2026-10-04', heroClass: 'Sage', heroLevel: 3 }).path_guardian, undefined);
});

test('presses: only new ones, late when caught up from the past', () => {
    const proven = { virtue_focus: { date: '2026-09-01', note: 'First Focus star' }, steadfast: { date: '2026-10-04', note: 'x' } };
    const presses = newSealPresses(['virtue_focus', 'steadfast'], proven, {}, { today: '2026-10-04', found: 5, catchingUp: true });
    assert.equal(presses.virtue_focus.late, true);
    assert.equal(presses.steadfast.late, undefined);
    assert.deepEqual(Object.keys(newSealPresses(['virtue_focus'], proven, { virtue_focus: { date: 'x' } })), []);
    assert.equal(newSealPresses(['virtue_focus'], proven, {}, { today: '2026-10-04' }).virtue_focus.late, undefined);
});

test('book view, notices and the diary', () => {
    const student = { id: 's1', name: 'Maria Papadopoulou', heroClass: 'Guardian', guildId: 'owl_wisdom' };
    const heroSeals = {
        book: buildSealBook({ studentId: 's1', heroClass: 'Guardian', guildId: 'owl_wisdom' }),
        earned: {
            virtue_respect: { date: '2026-09-02', found: 10, note: 'First Respect star' },
            personal_best: { date: '2026-10-04', found: 30, note: 'Test personal best' },
            path_guardian: { date: '2026-10-04', found: 20, note: 'Hero Path level 1' },
            four_winds: { date: '2026-09-28', found: 10, late: true },
        },
    };
    const view = buildSealBookView({ student, heroSeals });
    assert.equal(view.total, 16);
    assert.equal(view.earnedCount, 4);
    assert.equal(view.latest.id, 'personal_best');
    assert.equal(view.personal.length, 6);
    assert.match(view.personal.find((s) => s.id === 'path_guardian').reason, /Maria walks the Guardian path/);

    const notices = collectNewSeals([{ student, heroSeals }, { student: { id: 's2', name: 'Nikos' }, heroSeals: { earned: {} } }], 15);
    assert.equal(notices.length, 1);
    assert.deepEqual(notices[0].seals.map((s) => s.id), ['personal_best', 'path_guardian']);

    const diary = sealsPressedOn([{ name: 'Maria', heroSeals }], '2026-10-04');
    assert.deepEqual(diary.map((d) => d.seal), ['Unbroken Shield']);
    assert.equal(sealsPressedOn([{ name: 'Maria', heroSeals }], '2026-09-28').length, 0);
});

test('reasons never mention a level or a mark', () => {
    ['quill_rising', 'quill_bright', 'quill_golden'].forEach((id) => {
        assert.doesNotMatch(sealReason('quill', id, { name: 'Ana' }), /\d|low|high|weak|strong/i);
    });
});

test('art: every seal has its wax and its impression', () => {
    for (const id of Object.keys(SEALS)) {
        for (const file of [id, `${id}-blind`]) assert.ok(existsSync(new URL(`../assets/hero-seals/${file}.avif`, import.meta.url)), file);
    }
    const html = sealArtHtml('quiz_champion', { size: 64 });
    assert.match(html, /is-pressed/);
    assert.match(html, /is-rare/);
    assert.match(html, /quiz_champion/);
    assert.match(sealArtHtml('steadfast', { earned: false }), /is-unpressed/);
    assert.equal(sealArtHtml('nope'), '');
});
});

describe('Seal progress', () => {
const day = (d) => `2026-10-${String(d).padStart(2, '0')}`;
const facts = (extra = {}) => ({ today: day(16), lessons: [], absences: [], awards: [], trials: [], boonsGiven: [], boonsReceived: [], occasions: [], ...extra });
const star = (d, reason = 'focus', stars = 1) => ({ date: day(d), reason, stars });

test('every seal says what comes next, and only while it waits', () => {
    const ids = Object.keys(SEALS);
    const all = sealOutlook(ids, facts());
    for (const id of ids) {
        const o = all[id];
        assert.ok(o && o.next, id);
        assert.ok(o.have >= 0 && o.have < o.need && o.near >= 0 && o.near < 1, id);
    }
    assert.equal(sealOutlook(['steadfast'], facts(), { steadfast: { date: day(2) } }).steadfast, undefined);
    assert.deepEqual(sealOutlook(['gone_seal'], facts()), {});
});

test('the four winds name exactly the virtues still missing this month', () => {
    const awards = [star(2, 'respect'), star(3, 'focus'), star(5, 'teamwork'), { date: '2026-09-30', reason: 'creativity', stars: 1 }];
    const o = sealOutlook(['four_winds'], facts({ awards })).four_winds;
    assert.deepEqual([o.have, o.need, o.next], [3, 4, 'Creativity this month']);
});

test('a run of lessons ends with an absence, and today counts only once it is settled', () => {
    const lessons = [1, 2, 5, 6, 8, 9, 12, 16].map(day);
    const at = (extra) => sealOutlook(['steadfast', 'wild_chain'], facts({ lessons, ...extra }));
    assert.equal(at().steadfast.have, 7);
    assert.equal(at({ awards: [star(16)] }).steadfast.have, 8);
    assert.equal(at({ absences: [day(6)] }).steadfast.have, 3);
    assert.equal(at({ awards: [star(9), star(12)] }).wild_chain.have, 2);
    assert.equal(at({ awards: [star(9), star(16)] }).wild_chain.have, 1);
});

test('the hint and the press agree: one step short waits, the step presses', () => {
    const guild = (n) => facts({ awards: Array.from({ length: n }, (_, i) => star(1 + i)) });
    assert.equal(sealOutlook(['guild_owl_wisdom'], guild(9)).guild_owl_wisdom.next, '1 more star this month');
    assert.ok(!evaluateSeals(['guild_owl_wisdom'], { ...guild(9), guildId: 'owl_wisdom' }).guild_owl_wisdom);
    assert.ok(evaluateSeals(['guild_owl_wisdom'], { ...guild(10), guildId: 'owl_wisdom' }).guild_owl_wisdom);
});

test('within reach: closest first, one for each hero, never marks or an absence', () => {
    const rows = [
        { student: { id: 'a', name: 'Anna' }, outlook: { steadfast: { near: 0.8 }, four_winds: { near: 0.75 } } },
        { student: { id: 'b', name: 'Basil' }, outlook: { quill_golden: { near: 0.95 }, hearth_return: { near: 0.95 }, open_hand: { near: 0.4 } } },
        { student: { id: 'c', name: 'Christa' }, outlook: { wild_chain: { near: 0.9 } } }
    ];
    assert.deepEqual(sealsWithinReach(rows).map((r) => [r.student.id, r.seal.id]), [['c', 'wild_chain'], ['a', 'steadfast']]);
    assert.equal(sealsWithinReach(rows, { limit: 1 }).length, 1);
});
});

describe('Seal scene', () => {
const group = (id, name, ids) => ({ student: { id, name }, classLabel: 'Owls', seals: ids.map((s) => ({ ...SEALS[s], dateLabel: '4 Oct' })) });
const groups = [group('a', 'Anna <i>X', ['four_winds', 'virtue_focus']), group('n', 'Nikos Georgiou', ['steadfast'])];

test('the pressing: oldest seal first, a way to every hero, and an end', () => {
    const first = pressingSheetHtml(groups, 0);
    assert.ok(first.indexOf('virtue_focus') < first.indexOf('four_winds'));
    assert.match(first, /Next: Nikos/);
    assert.doesNotMatch(first, /<i>X/);
    const last = pressingSheetHtml(groups, 1);
    assert.match(last, />Done</);
    assert.match(last, /1 new seal</);
    assert.doesNotMatch(pressingSheetHtml(groups.slice(0, 1), 0), /ssc-rail/);
});

test('the class page: another teacher sees the road, never the books', () => {
    const model = {
        name: 'Owls', logo: '🦉', month: 'October', reach: 40, stones: [], close: [], canOpen: false,
        heroes: [{ student: { id: 'a', name: 'Anna' }, count: 2, total: 16, latest: [SEALS.steadfast] }]
    };
    assert.doesNotMatch(classSheetHtml(model), /data-ssc-book/);
    assert.match(classSheetHtml({ ...model, canOpen: true }), /data-ssc-book="a"/);
});

test('another teacher’s road keeps the wax and count, never a child, portrait or private seal in markup', () => {
    const student = { id: 'private-id', name: 'Private Hero', avatar: 'https://example.invalid/private.webp' };
    const press = { studentId: student.id, name: student.name, date: '2026-10-04', sealId: 'steadfast' };
    const model = { name: 'Owls', logo: '', month: 'October', reach: 40, canOpen: false,
        stones: [{ at: 20, top: press, seals: [press, press] }],
        heroes: [{ student, count: 2, total: 16, latest: [SEALS.quill_bright] }],
        close: [{ student, seal: SEALS.virtue_focus, have: 2, need: 3, next: 'Private next step' }] };
    const html = classSheetHtml(model);
    assert.match(html, /2 seals pressed on the road in October/);
    assert.match(html, /ssc-stone/);
    assert.doesNotMatch(html, /Private|private|quill_bright|data-ssc-book|Within reach|Seal Books|2 of 16|4 Oct/);
    assert.equal(classSheetHtml({ ...model, stones: [{ at: 20, top: { sealId: 'steadfast' }, count: 2 }], heroes: [], close: [] }), html);
    const own = classSheetHtml({ ...model, canOpen: true });
    assert.match(own, /data-ssc-book="private-id"/);
    assert.match(own, /private.webp/);
    assert.match(own, /Within reach/);
});
});

describe('Seal road', () => {
const press = (date, found, extra = {}) => ({ date, found, ...extra });
const students = [{ id: 'a', name: 'Anna <b>' }, { id: 'n', name: 'Nikos Georgiou' }];
const scores = {
    a: { heroSeals: { earned: { virtue_focus: press('2026-10-02', 1), quill_bright: press('2026-10-02', 2), hearth_return: press('2026-10-05', 3), open_hand: press('2026-10-09', 4) } } },
    n: { heroSeals: { earned: { steadfast: press('2026-10-05', 5), four_winds: press('2026-10-05', 6, { late: true }), oathkeeper: press('2026-09-30', 7) } } }
};
const days = starsByDay([{ date: '02-10-2026', stars: 10, reason: 'focus' }, { date: '05-10-2026', stars: 10, reason: 'focus' }, { date: '09-10-2026', stars: 20, reason: 'respect' }]);
const road = () => sealsOnRoad({ students, scoreOf: (id) => scores[id], days, reach: 60, monthKey: '2026-10' });

test('a seal stands where the party stood that day; quiet, late and older ones stay out', () => {
    assert.deepEqual(road().map((s) => [s.sealId, s.at]), [['virtue_focus', 15], ['steadfast', 30], ['open_hand', 60]]);
    assert.deepEqual(sealsOnRoad({ students, scoreOf: () => null, days, reach: 60, monthKey: '2026-10' }), []);
});

test('older and newer award logs cannot move this month’s seal markers', () => {
    const mixed = new Map([...days, ['2026-09-30', 100], ['2026-11-01', 10]]);
    assert.deepEqual(sealsOnRoad({ students, scoreOf: (id) => scores[id], days: mixed, reach: 60, monthKey: '2026-10' }), road());
});

test('neighbours share a marker, the newest seal on top', () => {
    const stones = sealStones([{ at: 10, date: '2026-10-02', found: 1, sealId: 'x' }, { at: 13, date: '2026-10-03', found: 2, sealId: 'y' }, { at: 40, date: '2026-10-09', found: 3, sealId: 'z' }]);
    assert.deepEqual(stones.map((s) => [s.at, s.top.sealId, s.seals.length]), [[11.5, 'y', 2], [40, 'z', 1]]);
});

test('a marker steps aside for a party, and stays put when the road is free', () => {
    const stones = [{ at: 40 }];
    assert.deepEqual(standClear(stones)[0], stoneSpot(40));
    const party = pointAtProgress(40);
    const [spot] = standClear(stones, [40]);
    assert.ok(Math.hypot(spot.x - party.x, spot.y - 38 - party.y) > 90);
});

test('the map presses only news, and names are escaped', () => {
    const stones = sealStones(road());
    assert.doesNotMatch(sealStonesHtml(stones, { classId: 'c1' }), /is-new/);
    const html = sealStonesHtml(stones, { classId: 'c1', before: new Set(['a.virtue_focus', 'n.steadfast']) });
    assert.equal(html.match(/is-new/g).length, 1);
    assert.equal(html.match(/data-class-seals="c1"/g).length, 3);
    assert.doesNotMatch(html, /<b>\s*<b>/);
    assert.match(partySealsHtml(stones, 'c1'), /<b>3<\/b> Hero Seals this month/);
    assert.equal(partySealsHtml([], 'c1'), '');
});
});
