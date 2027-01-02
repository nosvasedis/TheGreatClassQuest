import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildQuestAscent, crossedPortalInMonth, hasNextQuestMonth, nextMonthKeyOf } from '../features/ceremonyAscentCore.mjs';
import { buildCeremonySnapshot, chooseRisingStar, isCeremonyMonth, resolvePendingCeremonyMonth } from '../features/ceremonyDomain.js';
import { buildHeroMarks, earlierSchoolMonths } from '../features/ceremonyMarksCore.mjs';
import { buildMonthHonours, buildMonthMoments, inMonth, isCelebratedSeal, momentDate } from '../features/ceremonyMomentsCore.mjs';
import { classesWithAwardedStars, netStarsByClass } from '../features/ceremonyStarCheck.js';
import { ceremonyChapterKeys, finalCrownStandings, rescueYearSummary, wheelYearSummary } from '../features/grandCeremonyCore.mjs';
import { arenaLight, arenaPaintWidth, flameTable, hexRgb, mixHex, tiedLayout, VIOLET_FLAME } from '../utils/ceremonyArtCore.mjs';

describe('Ceremony art', () => {
test('colours are read in both spellings and fall back to white', () => {
    assert.deepEqual(hexRgb('#ea580c'), [234, 88, 12]);
    assert.deepEqual(hexRgb('#fa0'), [255, 170, 0]);
    for (const bad of ['', null, 'gold', '#12']) assert.deepEqual(hexRgb(bad), [255, 255, 255]);
});

test('blending starts at the first colour and ends at the second', () => {
    assert.equal(mixHex('#000000', '#ffffff', 0), '#000000');
    assert.equal(mixHex('#000000', '#ffffff', 1), '#ffffff');
    assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
});

test('each month lights its own arena and the Hero\'s Challenge is always violet', () => {
    const month = { sky: ['#000', '#111', '#224466', '#335577'], flame: ['#0ea5e9', '#38bdf8', '#f0f9ff'], moon: ['#fff', '#dbeafe'] };
    assert.deepEqual(arenaLight(month).flame, month.flame);
    assert.notEqual(arenaLight(month).torch, arenaLight(null).torch);
    assert.deepEqual(arenaLight(month, 'violet'), arenaLight(null, 'violet'));
    assert.deepEqual(arenaLight(month, 'violet').flame, [...VIOLET_FLAME]);
});

test('a flame runs from clear to its solid white-hot heart', () => {
    const t = flameTable(['#ea580c', '#f59e0b', '#fef3c7']);
    assert.equal(t.length, 1024);
    assert.equal(t[3], 0);
    assert.deepEqual([...t.slice(-4)], [254, 243, 199, 255]);
    for (let i = 1; i < 256; i += 1) assert.ok(t[i * 4 + 3] >= t[(i - 1) * 4 + 3]);
});

test('the arena is never painted wider than the picture or the weak-PC limit', () => {
    assert.equal(arenaPaintWidth({ width: 1366 }), 1366);
    assert.equal(arenaPaintWidth({ width: 3840, dpr: 2 }), 1920);
    assert.equal(arenaPaintWidth({ width: 1920, lite: true }), 1366);
    assert.equal(arenaPaintWidth({ width: 0 }), 320);
});

test('a shared place of any size fits in at most three rows', () => {
    assert.deepEqual(tiedLayout(2), { cols: 2, rows: 1, dense: false });
    assert.deepEqual(tiedLayout(12), { cols: 6, rows: 2, dense: true });
    for (let n = 1; n <= 40; n += 1) {
        const { cols, rows } = tiedLayout(n);
        assert.ok(rows <= 3 && cols * rows >= n && cols * (rows - 1) < n, String(n));
    }
    assert.equal(tiedLayout(null).cols, 1);
});
});

describe('Ceremony ascent', () => {
test('next month key rolls over the year', () => {
    assert.equal(nextMonthKeyOf('2026-10'), '2026-11');
    assert.equal(nextMonthKeyOf('2026-12'), '2027-01');
    assert.equal(nextMonthKeyOf('bad'), null);
});

test('no next quest goal before August or the new school year', () => {
    assert.equal(hasNextQuestMonth('2026-10'), true);
    assert.equal(hasNextQuestMonth('2027-06'), true);
    assert.equal(hasNextQuestMonth('2027-07'), false);
    assert.equal(hasNextQuestMonth('2027-08'), false);
});

test('a crossing is read from the class doc or quest_history', () => {
    assert.equal(crossedPortalInMonth({ id: 'c1', portalCrossings: { '2026-10': { level: 1 } } }, '2026-10'), true);
    assert.equal(crossedPortalInMonth({ id: 'c1' }, '2026-10', [{ classId: 'c1', monthKey: '2026-10' }]), true);
    assert.equal(crossedPortalInMonth({ id: 'c1' }, '2026-10', [{ classId: 'c2', monthKey: '2026-10' }, { classId: 'c1', monthKey: '2026-09' }]), false);
});

test('a class that stepped through rises one rank with its new Portal rune and next goal', () => {
    const a = buildQuestAscent({ monthName: 'October', nextMonthName: 'November', level: 1, nextLevel: 2, crossed: true, score: 200, goal: 180, nextGoal: 205, spoilsGold: 5 });
    assert.equal(a.crossed, true);
    assert.equal(a.fromLevel, 1);
    assert.equal(a.level, 2);
    assert.equal(a.rank.name, 'Torchbearers');
    assert.equal(a.rankFrom.name, 'Wayfinders');
    assert.equal(a.newRule.name, 'Rune of the Four Virtues');
    assert.deepEqual(a.runes.map((r) => [r.id, r.isNew]), [['virtues', true]]);
    assert.equal(a.nextGoal, 205);
    assert.equal(a.goalDelta, 25);
    assert.equal(a.goalChange, 25);
    assert.equal(a.spoilsGold, 5);
    assert.equal(a.nextMonthName, 'November');
    assert.match(a.line, /Torchbearers/);
});

test('Level 6 sharpens the Guardian; Level 7+ has no new rune', () => {
    assert.equal(buildQuestAscent({ level: 5, crossed: true, nextGoal: 100 }).newRule.name, 'The Guardian grows wiser');
    const sov = buildQuestAscent({ level: 7, crossed: true, nextGoal: 100 });
    assert.equal(sov.newRule, null);
    assert.equal(sov.rank.title, 'Sovereigns ×2');
});

test('a class that did not step through keeps its rank and is shown the next one', () => {
    const a = buildQuestAscent({ monthName: 'October', nextMonthName: 'November', level: 2, nextLevel: 2, score: 120, goal: 160, nextGoal: 150, spoilsGold: 9 });
    assert.equal(a.crossed, false);
    assert.equal(a.level, 2);
    assert.equal(a.progress, 75);
    assert.equal(a.rankNext.name, 'Shieldbearers');
    assert.equal(a.newRule, null);
    assert.equal(a.spoilsGold, 0, 'no spoils without a crossing');
    assert.equal(a.goalDelta, 0, 'a smaller goal is not announced as more');
    assert.equal(a.goalChange, -10, 'the pill still says how the goal changed');
    assert.match(a.line, /Shieldbearers/);
});

test('no next goal (summer) drops the month name and uses the resting line', () => {
    const a = buildQuestAscent({ monthName: 'July', nextMonthName: 'August', level: 3, score: 10, goal: 100, nextGoal: 0 });
    assert.equal(a.nextMonthName, '');
    assert.equal(a.nextGoal, 0);
    assert.doesNotMatch(a.line, /Portal is waiting|within reach/);
});

test('young leagues get simpler words', () => {
    const a = buildQuestAscent({ level: 1, crossed: true, nextGoal: 90, young: true });
    assert.match(a.line, /^You did it!/);
});
});

describe('Ceremony marks', () => {
test('earlier school months run from September to the month before', () => {
    assert.deepEqual(earlierSchoolMonths('2026-09'), []);
    assert.deepEqual(earlierSchoolMonths('2026-11'), ['2026-09', '2026-10']);
    assert.deepEqual(earlierSchoolMonths('2027-02'), ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01']);
});

test('honours, the Rising Star, a best month and a Growth Starfall become marks', () => {
    const honours = { sections: [
        { id: 'quiz', heroes: [{ id: 'a', note: 'Top of 2 quizzes' }] },
        { id: 'seals', heroes: [{ id: 'a' }, { id: 'b' }] },
        { id: 'legends', heroes: [{ id: 'c' }] }
    ] };
    const marks = buildHeroMarks({
        honours,
        heroes: [{ id: 'a', score: 20 }, { id: 'b', score: 12 }, { id: 'd', score: 3 }],
        earlierMonths: { a: [10, 14], b: [15], d: [1] },
        risingStarId: 'b',
        starfalls: { d: 2 }
    });
    assert.deepEqual(marks.get('a').map((m) => m.label), ['Quiz Champion', 'Seal Bearer', 'Best month yet']);
    assert.deepEqual(marks.get('b').map((m) => m.label), ['Rising Star', 'Seal Bearer']);
    assert.deepEqual(marks.get('c').map((m) => m.label), ['New Legend']);
    assert.deepEqual(marks.get('d').map((m) => m.label), ['2 Growth Starfalls'], 'three stars is not a best month');
});

test('no earlier month means no best month', () => {
    const marks = buildHeroMarks({ heroes: [{ id: 'a', score: 30 }], earlierMonths: {} });
    assert.equal(marks.get('a'), undefined);
});
});

describe('Ceremony moments', () => {
const month = '2026-10';
const cls = {
    id: 'c1',
    mapJournal: { '2026-10': { silver: { date: '2026-10-09' }, gold: { date: '2026-10-19' } }, '2026-09': { crystal: { date: '2026-09-28' } } },
    trainingGrounds: {
        hoard: { rounds: 4, log: [{ date: '2026-10-05', ok: true }, { date: '2026-10-05', ok: true }, { date: '2026-10-12', ok: true }, { date: '2026-09-30', ok: true }] },
        map: { rounds: 1, log: [{ date: '2026-10-07', ok: false }] }
    }
};

test('dates from every shape the app stores', () => {
    assert.equal(momentDate('05-10-2026').getMonth(), 9);
    assert.equal(momentDate({ seconds: Date.UTC(2026, 9, 12) / 1000 }).getMonth(), 9);
    assert.equal(momentDate({ toDate: () => new Date(2026, 9, 1) }).getDate(), 1);
    assert.equal(inMonth('2026-10-31', month), true);
    assert.equal(inMonth('2026-11-01', month), false);
    assert.equal(inMonth(null, month), false);
});

test('the chronicle tells only what happened that month, in story order', () => {
    const tiles = buildMonthMoments({
        monthKey: month,
        classData: cls,
        studentIds: ['s1', 's2'],
        logs: [
            { studentId: 's1', reason: 'vanishing_hoard', stars: 0.5 },
            { studentId: 's1', reason: 'scholar_s_bonus', stars: 1 },
            { studentId: 's2', reason: 'scholar_s_bonus', stars: 0.5 },
            { studentId: 'other', reason: 'scholar_s_bonus', stars: 3 }
        ],
        oaths: [
            { classId: 'c1', status: 'kept', keptAt: '2026-10-12T10:00:00Z' },
            { classId: 'c1', status: 'kept', keptAt: '2026-09-12T10:00:00Z' },
            { classId: 'c2', status: 'kept', keptAt: '2026-10-12T10:00:00Z' },
            { classId: 'c1', status: 'active' }
        ],
        bounties: [
            { classId: 'c1', source: 'quiet_dragon', status: 'completed', quietDragon: { minutes: 12 }, claimedAt: { seconds: new Date(2026, 9, 14).getTime() / 1000 } },
            { classId: 'c1', status: 'completed', title: 'Read three stories', claimedAt: '2026-10-20T10:00:00Z' },
            { classId: 'c1', status: 'active', title: 'Not yet' }
        ],
        quizzes: [{ classId: 'c1', completedAt: '2026-10-28T10:00:00Z' }, { classId: 'c1', completedAt: '2026-11-02T10:00:00Z' }],
        scores: [
            { id: 's1', heroSeals: { earned: { four_winds: { date: '2026-10-14' }, hearth_return: { date: '2026-10-16' } } } },
            { id: 's2', heroSeals: { earned: { quill_bright: { date: '2026-10-22' }, open_hand: { date: '2026-10-09', late: true } } } }
        ]
    });
    assert.deepEqual(tiles.map((t) => t.id), ['realms', 'training', 'oaths', 'dragon', 'bounties', 'starfall', 'quiz', 'seals']);
    const byId = Object.fromEntries(tiles.map((t) => [t.id, t]));
    assert.equal(byId.realms.value, 2);
    assert.match(byId.realms.title, /Golden Citadel/);
    assert.equal(byId.training.value, 2, 'one won round per game per day, October only');
    assert.equal(byId.oaths.value, 1);
    assert.equal(byId.dragon.value, 12);
    assert.equal(byId.bounties.value, 1);
    assert.equal(byId.starfall.value, 1.5, 'only this class');
    assert.equal(byId.quiz.value, 1);
    assert.equal(byId.seals.value, 1, 'no absence, academic or late seals');
});

test('a quiet month has no chronicle', () => {
    assert.deepEqual(buildMonthMoments({ monthKey: month, classData: { id: 'c1' }, studentIds: ['s1'] }), []);
    assert.deepEqual(buildMonthMoments({ monthKey: month }), []);
});

test('honours name quiz champions, seal bearers and new legends', () => {
    const students = [{ id: 's1', name: 'Maria' }, { id: 's2', name: 'Nikos' }, { id: 's3', name: 'Eleni' }];
    const { sections } = buildMonthHonours({
        monthKey: month,
        classId: 'c1',
        students,
        scores: [
            { id: 's1', heroSeals: { earned: { four_winds: { date: '2026-10-14' }, oathkeeper: { date: '2026-10-21' } } } },
            { id: 's2', heroSeals: { earned: { hearth_return: { date: '2026-10-16' } } }, legendQuest: { completedAt: '2026-10-21T10:00:00Z' } },
            { id: 's3', legendQuest: { completedAt: '2026-09-21T10:00:00Z' } }
        ],
        quizzes: [
            { classId: 'c1', completedAt: '2026-10-14T10:00:00Z', results: { rewards: { studentRewards: [{ studentId: 's3', top: true }], prize: { studentId: 's3' } } } },
            { classId: 'c1', completedAt: '2026-10-28T10:00:00Z', results: { rewards: { studentRewards: [{ studentId: 's3', top: true }, { studentId: 's2', top: true }] } } },
            { classId: 'c2', completedAt: '2026-10-28T10:00:00Z', results: { rewards: { studentRewards: [{ studentId: 's1', top: true }] } } }
        ]
    });
    assert.deepEqual(sections.map((s) => s.id), ['quiz', 'seals', 'legends']);
    assert.deepEqual(sections[0].heroes.map((h) => [h.id, h.note]), [['s3', 'Top of 2 quizzes'], ['s2', 'Top of the quiz']]);
    assert.deepEqual(sections[1].heroes.map((h) => h.id), ['s1']);
    assert.deepEqual(sections[1].heroes[0].sealIds, ['four_winds', 'oathkeeper']);
    assert.deepEqual(sections[2].heroes.map((h) => h.id), ['s2']);
});

test('seals that speak about absences or marks are never celebrated', () => {
    assert.equal(isCelebratedSeal('hearth_return', {}), false);
    assert.equal(isCelebratedSeal('quill_bright', {}), false);
    assert.equal(isCelebratedSeal('four_winds', { late: true }), false);
    assert.equal(isCelebratedSeal('four_winds', {}), true);
});

test('a garden snapshot keeps the bloom stories it was given, in order', () => {
    const spotlights = [
        { studentId: 'b', studentName: 'B', key: 'rainbow_of_strengths', title: 'Rainbow of Strengths' },
        { studentId: 'a', studentName: 'A', key: 'teamwork', title: 'Teamwork Bloom' }
    ];
    const snap = buildCeremonySnapshot({
        classId: 'c1', questLeague: 'Pre-Junior', monthKey: month,
        classResults: [{ id: 'c1', score: 5 }], studentResults: [{ id: 'a', score: 3 }, { id: 'b', score: 2 }],
        students: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], spotlights
    });
    assert.deepEqual(snap.spotlights.map((s) => s.key), ['rainbow_of_strengths', 'teamwork']);
    assert.deepEqual(snap.publicSequence.parade.map((s) => s.studentId), ['b', 'a']);
});
});

describe('Ceremony month', () => {
test('August is never a Ceremony of the Month', () => {
  assert.equal(isCeremonyMonth('2026-08'), false);
  assert.equal(isCeremonyMonth('2025-08'), false);
  assert.equal(isCeremonyMonth('2026-07'), true);
  assert.equal(isCeremonyMonth('2026-09'), true);
  assert.equal(isCeremonyMonth('2026-06'), true);
  assert.equal(isCeremonyMonth(''), false);
  assert.equal(isCeremonyMonth(null), false);
});

test('September does not offer an August ceremony because schools are closed', () => {
  const pending = resolvePendingCeremonyMonth(new Date(2026, 8, 19));
  assert.equal(pending, null);
});

test('October offers September’s ceremony using local dates, not UTC', () => {
  const pending = resolvePendingCeremonyMonth(new Date(2026, 9, 1, 0, 30));
  assert.equal(pending.monthKey, '2026-09');
  assert.equal(pending.monthName, 'September');
});

test('early January offers December of the previous year', () => {
  const pending = resolvePendingCeremonyMonth(new Date(2027, 0, 5));
  assert.equal(pending.monthKey, '2026-12');
  assert.equal(pending.monthName, 'December');
});

test('August can still offer July’s ceremony if a teacher opens the app in summer', () => {
  const pending = resolvePendingCeremonyMonth(new Date(2026, 7, 15));
  assert.equal(pending.monthKey, '2026-07');
  assert.equal(pending.monthName, 'July');
});

test('a watched ceremony keeps its badge (greyed) only for the rest of that local day', async () => {
  const { ceremonyWatchedOnDay } = await import('../features/ceremonyDomain.js');
  const watched = new Date(2026, 10, 2, 9, 15);
  const record = { complete: true, watchedAt: watched };
  assert.equal(ceremonyWatchedOnDay(record, new Date(2026, 10, 2, 23, 59)), true);
  assert.equal(ceremonyWatchedOnDay(record, new Date(2026, 10, 3, 0, 1)), false);
  assert.equal(ceremonyWatchedOnDay({ complete: true, watchedAt: { toDate: () => watched } }, new Date(2026, 10, 2, 14)), true);
  assert.equal(ceremonyWatchedOnDay({ complete: true, watchedAt: { seconds: watched.getTime() / 1000 } }, new Date(2026, 10, 2, 14)), true);
  assert.equal(ceremonyWatchedOnDay({ complete: true }, new Date(2026, 10, 2)), false);
  assert.equal(ceremonyWatchedOnDay({ complete: false, watchedAt: watched }, new Date(2026, 10, 2)), false);
  assert.equal(ceremonyWatchedOnDay(null), false);
});
});

describe('Ceremony rising star', () => {
const kid = (id, current, previous, extra = {}) => ({ id, name: id, current, previous, hasPrevious: true, growthStarfalls: 0, ...extra });

test('Rising Star goes to the biggest climb, not the biggest total', () => {
  const pick = chooseRisingStar([kid('ana', 30, 28), kid('bo', 14, 5), kid('cy', 20, 15)]);
  assert.equal(pick.id, 'bo');
  assert.equal(pick.gain, 9);
});

test('the Prodigy is left out so the crown reaches someone new', () => {
  const pick = chooseRisingStar([kid('ana', 40, 10), kid('bo', 14, 5)], { excludeIds: ['ana'] });
  assert.equal(pick.id, 'bo');
});

test('Growth Starfalls count, and are all that counts without a previous month', () => {
  const pick = chooseRisingStar([kid('ana', 10, 0, { hasPrevious: false, growthStarfalls: 2 }), kid('bo', 30, 0, { hasPrevious: false })]);
  assert.equal(pick.id, 'ana');
  assert.equal(pick.previous, null);
  assert.equal(pick.growth, 4);
});

test('no Rising Star when nobody grew enough', () => {
  assert.equal(chooseRisingStar([kid('ana', 10, 9), kid('bo', 5, 6)]), null);
});

test('the Rising Star rides in the public sequence of a Classic Arena snapshot', () => {
  const snap = buildCeremonySnapshot({ classId: 'c', questLeague: 'A', monthKey: '2026-10', risingStar: { id: 'bo' } });
  assert.equal(snap.publicSequence.risingStar.id, 'bo');
});
});

describe('Ceremony star check', () => {
test('a month with no award logs has nothing to celebrate', () => {
    assert.deepEqual(classesWithAwardedStars([]), []);
});

test('only classes whose surviving logs add up to real stars get a ceremony', () => {
    const logs = [
        { classId: 'a', studentId: 's1', stars: 2, appliedStarCredit: 2 },
        { classId: 'b', studentId: 's2', reason: 'wheel_curse', stars: 0, wheel: { deltaStars: -1 } },
        { classId: 'c', studentId: 's3', stars: 1, appliedStarCredit: 0 },
        { studentId: 's4', stars: 3 }
    ];
    assert.deepEqual(netStarsByClass(logs), { a: 2, b: -1 });
    assert.deepEqual(classesWithAwardedStars(logs), ['a']);
});
});

describe('Month finale', () => {
// Mondays and Thursdays. October 2026 ends on a Saturday, so Thursday the
// 29th is this class's last lesson of the month.
const allSchoolClasses = [{ id: 'class-1', name: 'Owls', scheduleDays: ['1', '4'] }];

async function loadModule() {
  return import('../features/monthFinale.js');
}

test('the last scheduled lesson of the month is the finale', async () => {
  const { isMonthFinaleLesson } = await loadModule();
  const at = (iso) => isMonthFinaleLesson('class-1', { allSchoolClasses, now: new Date(iso) });
  assert.equal(at('2026-10-29T10:00:00'), true);
  assert.equal(at('2026-10-26T10:00:00'), false, 'a lesson remains on the 29th');
  assert.equal(at('2026-10-27T10:00:00'), false, 'no lesson on a Tuesday');
  assert.equal(at('2026-10-30T10:00:00'), false, 'no lesson on the day after the finale');
});

test('cancellations and one-off lessons move the finale', async () => {
  const { isMonthFinaleLesson } = await loadModule();
  const cancelled = [{ classId: 'class-1', date: '29-10-2026', type: 'cancelled' }];
  assert.equal(isMonthFinaleLesson('class-1', { allSchoolClasses, allScheduleOverrides: cancelled, now: new Date('2026-10-26T09:00:00') }), true);
  assert.equal(isMonthFinaleLesson('class-1', { allSchoolClasses, allScheduleOverrides: cancelled, now: new Date('2026-10-29T09:00:00') }), false);

  const extra = [{ classId: 'class-1', date: '30-10-2026', type: 'one-time' }];
  assert.equal(isMonthFinaleLesson('class-1', { allSchoolClasses, allScheduleOverrides: extra, now: new Date('2026-10-29T09:00:00') }), false);
  assert.equal(isMonthFinaleLesson('class-1', { allSchoolClasses, allScheduleOverrides: extra, now: new Date('2026-10-30T09:00:00') }), true);
});

test('a holiday covering the rest of the month makes today the finale', async () => {
  const { isMonthFinaleLesson } = await loadModule();
  const schoolHolidayRanges = [{ start: '2026-10-27', end: '2026-11-03', name: 'Autumn break' }];
  assert.equal(isMonthFinaleLesson('class-1', { allSchoolClasses, schoolHolidayRanges, now: new Date('2026-10-26T09:00:00') }), true);
});

test('a sealed section hides its standings until the teacher peeks', async () => {
  const { renderStandingsSectionHtml } = await import('../ui/tabs/heroStandings.js');
  const entries = ['Maria', 'Nikos'].map((name, i) => ({
    id: `s${i}`, name, rank: i + 1, score: 10 - i, gold: 0, slot: i, fromSlot: i, fromScore: 10 - i,
    gain: 0, climb: 0, avatarHtml: '', avatarLargeHtml: '', showClass: false,
  }));
  const sealed = renderStandingsSectionHtml({ id: 'c1', title: 'Owls', entries, seal: 'sealed' }, { monthName: 'October' });
  assert.match(sealed, /hcs-section--sealed/);
  assert.match(sealed, /data-hcs-sealed-board hidden/);
  assert.match(sealed, /Final lesson of October/);

  const peeked = renderStandingsSectionHtml({ id: 'c1', title: 'Owls', entries, seal: 'open' }, { monthName: 'October' });
  assert.doesNotMatch(peeked, /data-hcs-seal\b/);
  assert.match(peeked, /data-hcs-reseal/);

  const normal = renderStandingsSectionHtml({ id: 'c1', title: 'Owls', entries }, { monthName: 'October' });
  assert.doesNotMatch(normal, /hcs-seal|hcs-reseal/);
});

test('Award Stars seals the Month chip and its cards on the finale', async () => {
  const card = await import('../features/awardCloudCard.mjs');
  const tips = await import('../features/awardStarTips.mjs');
  const view = { id: 's1', name: 'Maria', today: 1, month: 12, total: 40, gold: 0, honours: {}, boon: {} };
  const sealed = card.buildAwardCloudCardHtml({ ...view, monthSealed: true });
  assert.doesNotMatch(sealed, /id="monthly-stars-s1"/, 'live score updates have nowhere to write the count');
  assert.match(sealed, /aw-tally__item--month is-sealed/);
  assert.doesNotMatch(card.buildAwardCloudCardHtml(view), /is-sealed/);
  assert.match(card.buildAwardCloudCardHtml(view), /id="monthly-stars-s1">12</);

  const monthTip = tips.buildAwardMonthTipHtml({ name: 'Maria', sealed: true, monthName: 'October' });
  assert.match(monthTip, /Sealed until the Ceremony/);
  assert.doesNotMatch(monthTip, /in class/);

  const totalTip = tips.buildAwardTotalTipHtml({ name: 'Maria', total: 40, month: null });
  assert.doesNotMatch(totalTip, /earned this month|asky-flight/);
  assert.match(tips.buildAwardTotalTipHtml({ name: 'Maria', total: 40, month: 12 }), /earned this month/);

});

test('the finale check reads the merged school calendar from state', async () => {
  const { isMonthFinaleLesson, monthFinaleContextFrom } = await loadModule();
  const store = {
    allSchoolClasses,
    schoolHolidayRanges: [{ start: '2026-10-29', end: '2026-10-29', name: 'Closure' }],
  };
  const ctx = monthFinaleContextFrom((k) => store[k], new Date('2026-10-26T09:00:00'));
  assert.equal(isMonthFinaleLesson('class-1', ctx), true, 'a closure on the 29th makes the 26th the finale');
});

test('the Total chip seals too when a year total is only this month', async () => {
  const card = await import('../features/awardCloudCard.mjs');
  const tips = await import('../features/awardStarTips.mjs');
  const view = { id: 's1', name: 'Maria', today: 1, month: 12, total: 12, gold: 0, honours: {}, boon: {}, monthSealed: true };
  const sealed = card.buildAwardCloudCardHtml({ ...view, totalSealed: true });
  assert.doesNotMatch(sealed, /id="total-stars-s1"|id="monthly-stars-s1"/);
  assert.match(sealed, /aw-tally__item--total is-sealed/);
  assert.match(card.buildAwardCloudCardHtml(view), /id="total-stars-s1">12</);

  const tip = tips.buildAwardTotalTipHtml({ name: 'Maria', total: null, month: null, rank: { place: 1, of: 9 } });
  assert.match(tip, /Sealed until the Ceremony/);
  assert.doesNotMatch(tip, /in class|all year|asky-rank/);

});
});

describe('Grand ceremony', () => {
const year = '2026-2027';
const ids = ['dragon_flame', 'grizzly_might', 'owl_wisdom', 'phoenix_rising'];
const members = { dragon_flame: ['d1', 'd2'], grizzly_might: ['g1', 'g2'], owl_wisdom: ['o1', 'o2'], phoenix_rising: [] };
const sealed = (place, crowns, unity = false) => ({ place, crowns, unity, perMember: 1 });
const june = new Date(2027, 5, 18);

const scores = {
    dragon_flame: { activeSchoolYearKey: year, totalGlory: 40, sealedChapters: { m2026_09: sealed(1, 5), m2026_10: sealed(2, 3) }, chapters: { m2027_06: { glory: 10, members: { d1: 6, d2: 4 } } } },
    grizzly_might: { activeSchoolYearKey: year, totalGlory: 60, sealedChapters: { m2026_09: sealed(2, 3), m2026_10: sealed(1, 6, true) }, chapters: { m2027_06: { glory: 4, members: { g1: 4 } } } },
    owl_wisdom: { activeSchoolYearKey: year, totalGlory: 20, sealedChapters: { m2026_09: sealed(3, 2), m2026_10: sealed(3, 2) }, chapters: { m2027_06: { glory: 20, members: { o1: 10, o2: 10 } } } },
    phoenix_rising: { activeSchoolYearKey: year },
};

test('chapter keys run from the first Chapter up to the current month', () => {
    const keys = ceremonyChapterKeys(scores, year, { now: june });
    assert.equal(keys[0], 'm2026_09');
    assert.equal(keys.at(-1), 'm2027_06');
    assert.equal(ceremonyChapterKeys(scores, year, { now: june, firstKey: 'm2026_10' })[0], 'm2026_10');
});

test('the June Chapter is ranked as it stands and counts tonight; empty guilds are left out', () => {
    const rows = finalCrownStandings({ allGuildScores: scores, membersByGuild: members, guildIds: ids, schoolYearKey: year, now: june });
    assert.equal(rows.length, 3);
    // owl: 2 + 2 + June 1st (5, Unity: both have 6+) = 10; dragon 5+3+June 2nd (3, unity no: d2 has 4) = 11; grizzly 3+6+June 3rd 2 = 11 (Unity Oct)
    const by = Object.fromEntries(rows.map((r) => [r.guildId, r]));
    assert.equal(by.owl_wisdom.crowns, 2 + 2 + 6);
    assert.equal(by.dragon_flame.crowns, 5 + 3 + 3);
    assert.equal(by.grizzly_might.crowns, 3 + 6 + 2);
    const juneOwl = by.owl_wisdom.chapters.find((c) => c.key === 'm2027_06');
    assert.equal(juneOwl.provisional, true);
    assert.equal(juneOwl.unity, true);
    assert.equal(by.grizzly_might.unitySeals, 1);
    // dragon and grizzly tie on 11 Crowns: grizzly has more Glory per member (30 vs 20)
    assert.equal(rows[0].guildId, 'grizzly_might');
    assert.equal(rows[0].tieBreak, true);
    assert.equal(rows[1].guildId, 'dragon_flame');
    assert.deepEqual(rows.map((r) => r.rank), [1, 2, 3]);
    assert.deepEqual(by.dragon_flame.chapterWins, ['m2026_09']);
});

test('a past Chapter nobody sealed is ranked from its tallies', () => {
    const s = structuredClone(scores);
    s.dragon_flame.chapters.m2026_11 = { glory: 12, members: { d1: 6, d2: 6 } };
    const rows = finalCrownStandings({ allGuildScores: s, membersByGuild: members, guildIds: ids, schoolYearKey: year, now: june });
    const nov = rows.find((r) => r.guildId === 'dragon_flame').chapters.find((c) => c.key === 'm2026_11');
    assert.equal(nov.place, 1);
    assert.equal(nov.crowns, 6);
    assert.equal(nov.provisional, true);
    const empty = rows.find((r) => r.guildId === 'owl_wisdom').chapters.find((c) => c.key === 'm2026_12');
    assert.equal(empty.place, null);
    assert.equal(empty.crowns, 0);
});

test('the Wheel summary counts every guild turn, Omens, storms braved and Glory moved between guilds', () => {
    const entries = [
        { classId: 'c1', results: [
            { guildId: 'owl_wisdom', rarity: 'omen', segmentLabel: '🌠 Wishing Star', gloryDelta: 16, gloryByGuild: { owl_wisdom: 16 } },
            { guildId: 'dragon_flame', rarity: 'storm', braved: true, gloryDelta: 0 },
            { guildId: 'phoenix_rising', envoy: true, rarity: 'envoy', gloryByGuild: { owl_wisdom: -3, dragon_flame: 2 } },
        ] },
        { classId: 'c2', results: [{ guildId: 'grizzly_might', rarity: 'legendary', gloryDelta: 40 }] },
    ];
    const w = wheelYearSummary(entries, ['c1']);
    assert.equal(w.totalSpins, 3);
    assert.equal(w.wheelDays, 1);
    assert.equal(w.omens, 1);
    assert.equal(w.braved, 1);
    assert.equal(w.envoys, 1);
    assert.equal(w.gloryByGuild.owl_wisdom, 13);
    assert.equal(w.luckiestGuild.guildId, 'owl_wisdom');
    assert.equal(w.rarestFind.label, '🌠 Wishing Star');
    assert.equal(wheelYearSummary([], ['c1']).luckiestGuild, null);
});

test('a won Rescue counts once however many classes were in it, and the old raids still count', () => {
    const r = rescueYearSummary([
        { id: 'c1', realmRaids: { winter_2026: { victoryAt: 1 } }, rescues: { carnival_2026: { outcome: 'won' }, summer_2026: { outcome: 'lost' } } },
        { id: 'c2', realmRaids: { winter_2026: { victoryAt: 1 }, old: {} }, rescues: { carnival_2026: { outcome: 'won' } } },
        {}
    ]);
    assert.deepEqual(r, { victories: 2 });
    assert.deepEqual(rescueYearSummary(), { victories: 0 });
});
});
