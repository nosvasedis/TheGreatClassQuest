import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { buildKeepers, completedThisMonth, orderThroughPortal } from '../features/crystalPortalCore.mjs';
import { endHtml, guardianSceneHtml, guardianWords, pipsHtml, riddleHtml } from '../features/portalGuardianView.mjs';
import { crowdLayout, RING, runeSpots, STAGE_LIGHTS, stageLayout, stageLight } from '../features/portalStage/portalStageCore.mjs';
import { portalBeats, portalNotes } from '../features/portalStage/portalTimeline.mjs';
import { buildPortalStory, isGrowthClass, marchingHeroes, normalizeCrossing, portalMomentKey } from '../features/portalStoryCore.mjs';
import { mapTitleHtml, monthSprigSvg } from '../features/questArt/mapTitle.mjs';
import { PORTAL_SWIRL, REALM_CRESTS, TOKEN_RIMS } from '../features/questArt/questCrests.mjs';
import { rankCrestSvg } from '../features/questRankCrest.mjs';
import { evaluatePortal, guardianTestFor, lanternNeed, lanternsToLight, newAtLevel, portalSpoilsGold, portalStatusLine, QUEST_RANKS, rankForLevel, runesForLevel, virtueNeed } from '../features/questRanksCore.mjs';
import { MONTH_LOOKS, monthLookFor } from '../features/questWorld/monthLook.mjs';
import { classPhoto, monthNotes } from '../features/questWorld/partyBook.mjs';
import { CORD_PIECES, CORD_TIME, cordSvg, createCord } from '../features/questWorld/scrollCord.mjs';
import { OPEN_RADIUS, ROLLED_RADIUS, SCROLL_BOX, scrollRolls } from '../features/questWorld/scrollGeometry.mjs';
import { bloomDistance, CLOSING, closingAt, OPENING, openingAt, whenAt } from '../features/questWorld/scrollShow.mjs';
import { WORLD_H, WORLD_W } from '../features/questWorld/worldGeometry.mjs';
import { buildJournalYear, buildRealmStamp, journalTotals, monthKeysSince, realmArrivalsOn, realmDiaryLine, realmsReachedAt, unstampedRealms } from '../features/realmMomentsCore.mjs';
import { buildRealmStory, dayInWords, frameOn, LAST_LOOK, progressAt, realmClock, realmNotes, SET_OFF_MS, walkFrames, whenAtProgress, worldCues } from '../features/realmStoryCore.mjs';
import { describeQuestRaceGaps, describeQuestRaceLine, getQuestNextStop, starsToReachPercent } from '../features/teamQuestRace.mjs';
import { countQuestStations, describeQuestStanding, furthestStationIndex } from '../features/teamQuestStanding.mjs';
import { questHeaderHtml, questSwitchHtml } from '../ui/tabs/questHeader.mjs';
import { GATHERS, hemPath, hemY, SWAGS } from '../ui/tabs/valance.mjs';
import { calculateMonthlyClassGoalForDate, calculateMonthlyDaysLostForDate, getClassMonthlyQuestStars, getMonthlyGoalModifierForDate, getMonthlyLessonBalanceForDate, setSchoolLessonRhythm } from '../utils.js';
import { buildSchoolCalendar } from '../utils/schoolCalendar.mjs';
import { readFileSync } from './helpers/source.mjs';

describe('Team quest monthly stars', () => {
const students = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

test("last month's monthlyStars are not counted before the lazy monthly reset", () => {
    const scores = [
        { id: 'a', monthlyStars: 50, lastMonthlyResetDate: '2026-09-01' },
        { id: 'b', monthlyStars: 4, lastMonthlyResetDate: '2026-10-01' },
        { id: 'c', monthlyStars: 3, lastMonthlyResetDate: '2026-10-01' }
    ];
    const result = getClassMonthlyQuestStars({}, students, scores, new Date(2026, 9, 2));
    assert.equal(result.studentStars, 7);
    assert.equal(result.totalStars, 7);
});

test('student stars reset this month count and untagged legacy docs still count', () => {
    const scores = [
        { id: 'a', monthlyStars: 5, lastMonthlyResetDate: '2026-10-01' },
        { id: 'b', monthlyStars: 2 },
        { id: 'c', monthlyStars: 100, lastMonthlyResetDate: '2026-08-01' }
    ];
    const result = getClassMonthlyQuestStars({}, students, scores, new Date(2026, 9, 2));
    assert.equal(result.studentStars, 7);
});

test('the Team Quest class bonus is still added on top of the monthly student stars', () => {
    const scores = [{ id: 'a', monthlyStars: 50, lastMonthlyResetDate: '2026-09-01' }];
    const result = getClassMonthlyQuestStars({ teamQuestBonuses: { '2026-10': 3 } }, [{ id: 'a' }], scores, new Date(2026, 9, 2));
    assert.equal(result.studentStars, 0);
    assert.equal(result.classBonus, 3);
    assert.equal(result.totalStars, 3);
});
});

describe('Team quest race', () => {
const league = [
    { id: 'fox', name: 'Fox Scouts', rank: 1, progress: 91.7, currentMonthlyStars: 132, goals: { diamond: 144 } },
    { id: 'dragon', name: 'Dragon Riders', rank: 2, progress: 65.9, currentMonthlyStars: 108, goals: { diamond: 164 } },
    { id: 'owl', name: 'Owl Scholars', rank: 3, progress: 64.1, currentMonthlyStars: 118, goals: { diamond: 184 } }
];

test('next stop names the next realm and the stars still needed', () => {
    assert.deepEqual(
        { id: getQuestNextStop(20, 20, 100).id, stars: getQuestNextStop(20, 20, 100).starsNeeded },
        { id: 'silver', stars: 10 }
    );
    assert.equal(getQuestNextStop(64.1, 118, 184).label, 'Crystal Realm');
    assert.equal(getQuestNextStop(64.1, 118, 184).starsNeeded, 39);
    assert.equal(getQuestNextStop(91.7, 132, 144).id, 'portal');
    assert.equal(getQuestNextStop(100, 150, 144).complete, true);
    assert.equal(getQuestNextStop(Number.NaN, 0, 0).id, 'silver');
});

test('stars to reach a share of the goal never go negative', () => {
    assert.equal(starsToReachPercent(50, 100, 30), 0);
    assert.equal(starsToReachPercent(29, 100, 30), 1);
    assert.equal(starsToReachPercent(0, 0, 50), 0);
});

test('race gaps measure the stars a party needs to match the one ahead', () => {
    const gaps = describeQuestRaceGaps(league);
    assert.equal(gaps.get('fox').ahead, null);
    assert.equal(gaps.get('fox').behind.id, 'dragon');
    // Dragon needs 91.7% of 164 = 150.4 → 43 more stars to draw level with Fox.
    assert.equal(gaps.get('fox').behind.starsToCatch, 43);
    assert.equal(gaps.get('dragon').ahead.starsToCatch, 43);
    // Owl is barely behind Dragon in progress: at least one star is always needed.
    assert.equal(gaps.get('owl').ahead.starsToCatch, 4);
    assert.equal(gaps.get('owl').behind, null);
});

test('race line reads naturally for leaders, chasers and lone parties', () => {
    const gaps = describeQuestRaceGaps(league);
    assert.equal(describeQuestRaceLine(gaps.get('fox')), 'Leading the league by 43★');
    assert.equal(describeQuestRaceLine(gaps.get('owl')), '4★ to catch Dragon Riders');
    assert.equal(describeQuestRaceLine(describeQuestRaceGaps([league[0]]).get('fox')), 'Blazing the trail alone');
    const close = describeQuestRaceGaps([
        { id: 'a', name: 'A', progress: 50, currentMonthlyStars: 50, goals: { diamond: 100 } },
        { id: 'b', name: 'B', progress: 49, currentMonthlyStars: 49, goals: { diamond: 100 } }
    ]);
    assert.match(describeQuestRaceLine(close.get('a')), /only 1★ away/);
});

test('the phone race unfolds the whole party with escaped names', async () => {
    // The phone view brings its own stylesheet; Node only needs the markup.
    registerHooks({ load: (url, context, next) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context)) });
    const { renderTeamQuestPhoneHtml } = await import('../ui/tabs/teamQuestPhone.js');
    const heroes = Array.from({ length: 11 }, (_, i) => ({ id: `h${i}`, name: `Hero${i} Lane`, stars: 11 - i }));
    const html = renderTeamQuestPhoneHtml([
        ...league.map((entry) => ({ ...entry, heroes, topSkill: 'focus', weeklyStars: 3, totalGold: 10, adventureCount: 2 })),
        { id: 'x', name: '<script>alert(1)</script>', rank: 4, progress: 5, currentMonthlyStars: 5, goals: { diamond: 100 }, heroes: [] }
    ], { monthName: 'September', leagueName: 'A', activeClassId: 'owl', openIds: new Set(['owl']) });
    heroes.forEach((hero) => assert.match(html, new RegExp(hero.name.split(' ')[0])));
    assert.doesNotMatch(html, /<script>alert/);
    assert.match(html, /&lt;script&gt;/);
    assert.match(html, /data-chronicle-open="owl"/);
});
});

describe('Team quest ranking', () => {
test('Team Quest near-equal progress falls through to stars', async () => {
  const { assignUniqueTeamQuestRanks } = await import('../utils.js');

  const ranked = assignUniqueTeamQuestRanks([
    { id: 'team-1', name: 'Team 1', progress: 72.004, score: 120 },
    { id: 'team-2', name: 'Team 2', progress: 72.001, score: 135 },
    { id: 'team-3', name: 'Team 3', progress: 66, score: 150 }
  ]);

  assert.deepEqual(ranked.map((team) => team.id), ['team-2', 'team-1', 'team-3']);
  assert.deepEqual(ranked.map((team) => team.rank), [1, 2, 3]);
});

test('Team Quest equal progress and stars still produces deterministic unique ranks', async () => {
  const { assignUniqueTeamQuestRanks } = await import('../utils.js');

  const ranked = assignUniqueTeamQuestRanks([
    { id: 'beta', name: 'Beta Class', progress: 80, currentMonthlyStars: 160 },
    { id: 'alpha', name: 'Alpha Class', progress: 80, currentMonthlyStars: 160 },
    { id: 'gamma', name: 'Gamma Class', progress: 80, currentMonthlyStars: 160 }
  ]);

  assert.deepEqual(ranked.map((team) => team.name), ['Alpha Class', 'Beta Class', 'Gamma Class']);
  assert.deepEqual(ranked.map((team) => team.rank), [1, 2, 3]);
});

test('Team Quest helper keeps ceremony and leaderboard field names aligned', async () => {
  const { sortTeamQuestEntries } = await import('../utils.js');

  const ceremonyEntry = { id: 'ceremony', name: 'Ceremony Team', progress: 50, score: 91 };
  const leaderboardEntry = { id: 'leaderboard', name: 'Leaderboard Team', progress: 50, currentMonthlyStars: 92 };

  assert.equal(sortTeamQuestEntries(ceremonyEntry, leaderboardEntry), 1);
  assert.equal(sortTeamQuestEntries(leaderboardEntry, ceremonyEntry), -1);
});
});

describe('Team quest standing', () => {
const entry = (progress, portal = null, stars = progress, goal = 100) => ({ progress, currentMonthlyStars: stars, goals: { diamond: goal }, portal });

test('a party on the road stands in its realm and names the next stop', () => {
    const s = describeQuestStanding(entry(71));
    assert.equal(s.place, 'road');
    assert.equal(s.realm.label, 'Golden Citadel');
    assert.equal(s.next.label, 'Crystal Realm');
    assert.equal(s.next.starsNeeded, 14);
    assert.equal(s.phase, 'land');
});

test('stars full but sealed waits at the Portal with the Portal line', () => {
    const s = describeQuestStanding(entry(104, { open: false, completed: false, state: 'sealed', runes: [{ id: 'virtues', met: false }] }));
    assert.equal(s.place, 'sealed');
    assert.equal(s.station, 'portal');
    assert.equal(s.next.locked, true);
    assert.match(s.next.label, /rune/);
    assert.equal(s.over, 4);
});

test('past the goal and through the Portal climbs the Starward Way', () => {
    const s = describeQuestStanding(entry(163, { open: true, completed: true }));
    assert.equal(s.place, 'sky');
    assert.equal(s.station, 'sky');
    assert.equal(s.realm.label, 'The Star Crown');
    assert.equal(s.next.label, 'Aurora Bridge');
    assert.equal(s.next.starsNeeded, 12);
    assert.equal(s.phase, 'sky');
    assert.ok(s.track > 60 && s.track < 64);
    assert.equal(s.over, 63);
});

test('just through the Portal is inside it, Moonstep next', () => {
    const s = describeQuestStanding(entry(100, { open: true, completed: true }));
    assert.equal(s.place, 'inside');
    assert.equal(s.next.label, 'Moonstep');
});

test('200% and more is home in the Celestial Palace, true share kept', () => {
    const s = describeQuestStanding(entry(214, { open: true, completed: true }));
    assert.equal(s.place, 'palace');
    assert.equal(s.next, null);
    assert.equal(s.track, 100);
    assert.equal(s.over, 114);
});

test('station counts and the furthest station', () => {
    const list = [entry(10), entry(50), entry(120, { open: true, completed: true }), entry(101)].map(describeQuestStanding);
    const counts = countQuestStations(list);
    assert.equal(counts.bronze, 1);
    assert.equal(counts.silver, 1);
    assert.equal(counts.sky, 1);
    assert.equal(counts.portal, 1);
    assert.equal(furthestStationIndex(list), 5);
});
});

describe('Monthly goal lessons lost', () => {
// The real Greek calendar for 2026-27 (28 Oct is a Wednesday, 17 Nov a Tuesday).
const { ranges } = buildSchoolCalendar([], { now: new Date(2026, 9, 29) });
const OCT = new Date(2026, 9, 1);
const NOV = new Date(2026, 10, 1);
const tueThu = { id: 'tt', scheduleDays: ['2', '4'] };
const monWed = { id: 'mw', scheduleDays: ['1', '3'] };

test('a holiday on a day the class has no lesson does not touch its goal', () => {
    assert.deepEqual(getMonthlyLessonBalanceForDate(tueThu, ranges, [], OCT), { scheduled: 9, lost: 0, ran: 9 });
    assert.equal(getMonthlyGoalModifierForDate(tueThu, ranges, [], OCT), 1);
    assert.equal(calculateMonthlyClassGoalForDate(tueThu, 10, ranges, [], OCT), 180);
});

test('a holiday on one of its lesson days lowers the goal by that share of its lessons', () => {
    // Mon/Wed October 2026: 8 lessons, 28 Oct lost.
    assert.deepEqual(getMonthlyLessonBalanceForDate(monWed, ranges, [], OCT), { scheduled: 8, lost: 1, ran: 7 });
    assert.equal(calculateMonthlyClassGoalForDate(monWed, 10, ranges, [], OCT), Math.round(180 * 7 / 8));
    // Tue/Thu November 2026: 17 Nov is a Tuesday.
    assert.equal(calculateMonthlyDaysLostForDate(tueThu, ranges, [], NOV), 1);
    assert.equal(calculateMonthlyDaysLostForDate(monWed, ranges, [], NOV), 0);
});

test('only this class\'s own cancellations count, and a cancelled holiday counts once', () => {
    const overrides = [
        { classId: 'tt', type: 'cancelled', date: '13-10-2026' },
        { classId: 'other', type: 'cancelled', date: '15-10-2026' },
        { classId: 'mw', type: 'cancelled', date: '28-10-2026' }
    ];
    assert.equal(calculateMonthlyDaysLostForDate(tueThu, ranges, overrides, OCT), 1);
    assert.equal(calculateMonthlyDaysLostForDate(monWed, ranges, overrides, OCT), 1);
});

test('a make-up lesson gives a lost lesson back', () => {
    const makeUpOnHoliday = [{ classId: 'mw', type: 'one-time', date: '28-10-2026' }];
    assert.equal(calculateMonthlyDaysLostForDate(monWed, ranges, makeUpOnHoliday, OCT), 0);
    const makeUpOnFriday = [{ classId: 'mw', type: 'one-time', date: '30-10-2026' }];
    assert.equal(calculateMonthlyDaysLostForDate(monWed, ranges, makeUpOnFriday, OCT), 0);
    // An extra lesson with nothing lost never raises the goal above the usual one.
    const extra = [{ classId: 'tt', type: 'one-time', date: '30-10-2026' }];
    assert.equal(getMonthlyGoalModifierForDate(tueThu, ranges, extra, OCT), 1);
});

test('long breaks bottom out at 60% and June is always half', () => {
    const dec = new Date(2026, 11, 1);
    const balance = getMonthlyLessonBalanceForDate(tueThu, ranges, [], dec);
    assert.equal(balance.scheduled, 10);
    assert.equal(balance.lost, 3); // Thu 24, Tue 29, Thu 31
    const office = [{ start: '2026-12-01', end: '2026-12-31', name: 'Closed' }];
    // From December 2026 goals follow lessons that run: 7 of an average 2 × 31 / 7 = 8.857.
    assert.equal(getMonthlyGoalModifierForDate(tueThu, ranges, [], dec), 0.79);
    assert.equal(getMonthlyGoalModifierForDate(tueThu, office, [], dec), 0.6);
    assert.equal(getMonthlyGoalModifierForDate(tueThu, ranges, [], new Date(2027, 5, 1)), 0.5);
});

test('a class with no weekly days keeps the usual goal', () => {
    assert.equal(getMonthlyGoalModifierForDate({ id: 'x' }, ranges, [], OCT), 1);
});

test('from December 2026 the weekday a class meets on no longer changes its stars per lesson', () => {
    // March 2027: 31 days, five Mondays, Tuesdays and Wednesdays; four of the rest. No holidays used.
    const mar = new Date(2027, 2, 1);
    const mon = { id: 'm', scheduleDays: ['1', '3'] };
    const thu = { id: 't', scheduleDays: ['4', '5'] };
    assert.equal(getMonthlyLessonBalanceForDate(mon, [], [], mar).ran, 10);
    assert.equal(getMonthlyLessonBalanceForDate(thu, [], [], mar).ran, 8);
    const gMon = calculateMonthlyClassGoalForDate(mon, 10, [], [], mar);
    const gThu = calculateMonthlyClassGoalForDate(thu, 10, [], [], mar);
    assert.ok(gMon > gThu, 'ten lessons ask for more stars than eight');
    assert.ok(Math.abs(gMon / 10 - gThu / 8) <= 1, 'the same stars per lesson');
    // An extra (make-up) lesson with nothing lost now counts as a lesson too.
    const extra = [{ classId: 't', type: 'one-time', date: '06-03-2027' }];
    assert.equal(getMonthlyLessonBalanceForDate(thu, [], extra, mar).ran, 9);
    // The bounds: never below 60% or above 120% of the usual goal.
    const closed = [{ start: '2027-03-01', end: '2027-03-31', name: 'Closed' }];
    assert.equal(getMonthlyGoalModifierForDate(mon, closed, [], mar), 0.6);
    // Months already played keep their goals.
    assert.equal(getMonthlyGoalModifierForDate(tueThu, ranges, [], OCT), 1);
});

test('from December 2026 a goal follows lessons per week: two is the usual goal', () => {
    const apr = new Date(2027, 3, 1); // 30 days, no holidays used
    const once = { id: 'o', scheduleDays: ['2'] };
    const twice = { id: 'w', scheduleDays: ['2', '4'] };
    const thrice = { id: 'h', scheduleDays: ['1', '3', '5'] };
    const per = (c) => calculateMonthlyClassGoalForDate(c, 10, [], [], apr) / getMonthlyLessonBalanceForDate(c, [], [], apr).ran;
    assert.ok(Math.abs(per(once) - per(twice)) <= 1, 'once a week: same stars per lesson as twice');
    assert.ok(Math.abs(per(thrice) - per(twice)) <= 1, 'three times a week: the same too');
    assert.ok(calculateMonthlyClassGoalForDate(once, 10, [], [], apr) < calculateMonthlyClassGoalForDate(twice, 10, [], [], apr) * 0.6);
});

test('each school sets its own usual lessons a week', () => {
    const apr = new Date(2027, 3, 1);
    const thrice = { id: 'h', scheduleDays: ['1', '3', '5'] };
    const twice = { id: 'w', scheduleDays: ['2', '4'] };
    try {
        assert.equal(setSchoolLessonRhythm([thrice, thrice, twice]), 3);
        // In a three-a-week school, a three-a-week class gets the usual goal, a twice-a-week one two thirds.
        const g3 = calculateMonthlyClassGoalForDate(thrice, 10, [], [], apr);
        const g2 = calculateMonthlyClassGoalForDate(twice, 10, [], [], apr);
        assert.ok(Math.abs(g3 - 180) <= 8, `usual goal, got ${g3}`);
        assert.ok(Math.abs(g2 / g3 - 2 / 3) < 0.06);
        assert.equal(setSchoolLessonRhythm([]), 2, 'no classes yet: two');
    } finally {
        setSchoolLessonRhythm([]);
    }
});
});

describe('Crystal portal', () => {
const at = (day) => new Date(2026, 9, day, 12).getTime();
const party = (id, progress, extra = {}) => ({ id, name: id, logo: '🦊', level: 2, stars: progress, goal: 100, progress, ...extra });

test('the Portal order follows the recorded time, then progress', () => {
    const order = orderThroughPortal([
        party('late', 104, { completedAt: at(9) }),
        party('early', 101, { completedAt: at(3) }),
        party('untimed', 120),
        party('short', 99)
    ], '2026-10');
    assert.deepEqual(order.map((p) => p.id), ['early', 'late', 'untimed']);
    assert.equal(order[0].first, true);
    assert.equal(order[1].first, false);
    assert.deepEqual(order.map((p) => p.order), [1, 2, 3]);
});

test('a completion from another month is not this month\'s', () => {
    assert.equal(completedThisMonth(new Date(2026, 8, 28), '2026-10'), null);
    assert.equal(completedThisMonth({ toMillis: () => at(5) }, '2026-10'), at(5));
    const order = orderThroughPortal([party('a', 100, { completedAt: new Date(2026, 8, 28) })], '2026-10');
    assert.equal(order[0].throughAt, null);
    assert.equal(order[0].first, false);
});

test('keepers count each month once and include this month live', () => {
    const keepers = buildKeepers(
        [party('a', 100), party('b', 50)],
        [{ classId: 'a', monthKey: '2026-09' }, { classId: 'a', monthKey: '2026-10' }, { classId: 'b', monthKey: '2026-09' }],
        ['2026-09', '2026-10'],
        '2026-10'
    );
    assert.equal(keepers[0].id, 'a');
    assert.equal(keepers[0].count, 2);
    assert.equal(keepers[1].count, 1);
    assert.equal(keepers[1].months[1].done, false);
});
});

describe('Realm moments', () => {
test('realms are reached at 30, 60 and 85 percent', () => {
    assert.deepEqual(realmsReachedAt(10), []);
    assert.deepEqual(realmsReachedAt(30), ['silver']);
    assert.deepEqual(realmsReachedAt(72), ['silver', 'gold']);
    assert.deepEqual(realmsReachedAt(100), ['silver', 'gold', 'crystal']);
});

test('only realms not yet stamped this month are new', () => {
    const cls = { mapJournal: { '2026-10': { silver: { date: '2026-10-03' } }, '2026-09': { gold: { date: '2026-09-20' } } } };
    assert.deepEqual(unstampedRealms(cls, 65, '2026-10'), ['gold']);
    assert.deepEqual(unstampedRealms(cls, 65, '2026-11'), ['silver', 'gold']);
    assert.deepEqual(unstampedRealms({}, 20, '2026-10'), []);
});

test('the diary line names live arrivals of that day only', () => {
    const day = new Date(2026, 9, 4, 10);
    const cls = { mapJournal: { '2026-10': {
        silver: buildRealmStamp('silver', { date: day, stars: 12.34 }),
        gold: buildRealmStamp('gold', { date: day, late: true })
    } } };
    assert.equal(cls.mapJournal['2026-10'].silver.stars, 12.3);
    assert.deepEqual(realmArrivalsOn(cls, '2026-10-04'), [{ realm: 'Silver Peaks', line: 'Today we reached the Silver Peaks' }]);
    assert.deepEqual(realmArrivalsOn(cls, '2026-10-05'), []);
    assert.equal(realmDiaryLine('crystal'), 'Today we reached the Crystal Realm');
});

test('the journal year lists every month with its stamps', () => {
    const keys = monthKeysSince(new Date(2026, 8, 1), new Date(2026, 10, 15));
    assert.deepEqual(keys, ['2026-09', '2026-10', '2026-11']);
    const rows = buildJournalYear({ mapJournal: { '2026-09': { silver: { date: '2026-09-10' }, gold: { date: '2026-09-22' } }, '2026-10': { silver: { date: '2026-10-08' } } } }, keys);
    assert.deepEqual(rows.map((r) => r.reached), [2, 1, 0]);
    assert.deepEqual(journalTotals(rows), { silver: 2, gold: 1, crystal: 0 });
    assert.deepEqual(monthKeysSince(null, new Date(2026, 9, 1)), ['2026-10']);
});
});

describe('Realm story', () => {
const roster = [{ id: 'a', name: 'Maria Papa' }, { id: 'b', name: 'Nikos' }];
const classData = { id: 'c1', name: 'Dragon Riders 5A', logo: '🐉', questLevel: 'B', mapJournal: { '2026-12': { silver: { date: '2026-12-04' } } } };
const tell = (realmId, more = {}) => buildRealmStory({ classData, roster, realmId, monthKey: '2026-12', today: '2026-12-25', goal: 200, ...more });

test('the road is told from the village, past every realm reached before', () => {
    const story = tell('gold', { pct: 63, stars: 126 });
    assert.deepEqual(story.passed.map((s) => [s.id, s.day]), [['silver', '4 December'], ['gold', '25 December']]);
    assert.equal(story.standsAt, 63);
    assert.equal(story.percent, 63);
    assert.deepEqual(story.next, { id: 'crystal', label: 'Crystal Realm', starsNeeded: 44 });
    assert.match(story.lines.legs[0], /Silver Peaks, 4 December/);
    assert.equal(tell('nowhere'), null);
    assert.equal(tell('crystal', { pct: 86, stars: 172 }).next.id, 'portal');
    assert.equal(dayInWords('nonsense'), '');
});

test('without the numbers nothing is guessed', () => {
    const story = tell('silver');
    assert.equal(story.percent, null);
    assert.equal(story.next.starsNeeded, 0);
    assert.equal(story.standsAt, 33);
});

test('a growth league hears no count', () => {
    const story = tell('gold', { classData: { ...classData, name: 'Bees', questLevel: 'Pre-Junior', mapJournal: {} }, pct: 63, stars: 126, today: '' });
    assert.equal(story.percent, null);
    assert.equal(story.next.starsNeeded, 0);
    assert.doesNotMatch(JSON.stringify([story.lines, story.headline, story.title]), /\d/);
});

test('the clock runs forward and every line stays long enough to read', () => {
    for (const id of ['silver', 'gold', 'crystal']) {
        const story = tell(id, { pct: 90, stars: 180 });
        const clock = realmClock(story);
        clock.beats.slice(1).forEach((beat, i) => assert.ok(beat.at - clock.beats[i].at >= 2900, `${id} ${beat.chapter}`));
        assert.ok(clock.end <= 28000, `${id} takes ${clock.end} ms`);
        let before = -1;
        for (let ms = 0; ms <= clock.end; ms += 50) {
            const now = progressAt(clock, ms);
            assert.ok(now >= before - 1e-9, `${id} never walks back`);
            before = now;
        }
        assert.equal(before, story.standsAt);
        const cues = worldCues(story, clock);
        cues.slice(1).forEach((cue, i) => assert.ok(cue.at >= cues[i].at));
        story.passed.forEach((stop) => assert.ok(cues.some((cue) => cue.realm === stop.id), `${id}: ${stop.id} wakes`));
        assert.ok(Math.abs(progressAt(clock, whenAtProgress(clock, 26)) - 26) < 0.5);
        const notes = realmNotes(story, clock);
        notes.forEach((note, i) => { assert.ok(note.at >= 0 && note.strength <= 1); if (i) assert.ok(note.at >= notes[i - 1].at); });
    }
});

test('the camera never shows the edge of the world, and moves without a jump', () => {
    for (const [w, h] of [[1366, 768], [1920, 1080], [390, 844], [1024, 768]]) {
        for (const id of ['silver', 'gold', 'crystal']) {
            const story = tell(id, { pct: 90, stars: 180 });
            const clock = realmClock(story);
            const frames = walkFrames(story, clock, w, h);
            assert.deepEqual(frames[0].camera, frameOn(LAST_LOOK[id], w, h), 'it opens on the picture of the card');
            assert.equal(frames[0].offset, 0);
            assert.equal(frames.at(-1).offset, 1);
            frames.forEach(({ offset, camera, token }, i) => {
                assert.ok(camera.x <= 0 && camera.y <= 0 && camera.x + WORLD_W * camera.scale >= w - 0.5 && camera.y + WORLD_H * camera.scale >= h - 0.5, `${id} ${w}×${h} frame ${i}`);
                const seen = { x: camera.x + token.x * camera.scale, y: camera.y + token.y * camera.scale };
                if (offset * clock.gather >= SET_OFF_MS) assert.ok(seen.x > 0 && seen.x < w && seen.y > 0 && seen.y < h, `${id} ${w}×${h}: the class stays in sight`);
                if (i) assert.ok(Math.hypot(camera.x - frames[i - 1].camera.x, camera.y - frames[i - 1].camera.y) < Math.max(w, h) * 0.09, `${id} ${w}×${h} jumps at ${i}`);
            });
        }
    }
    assert.equal(frameOn({ x: 0, y: 0, wide: 800 }, 1600, 900).x, 0);
});
});

describe('Quest ranks', () => {
const full = { teamwork: 99, creativity: 99, respect: 99, focus: 99 };
const heroes = (n, each) => Array.from({ length: n }, () => each);

test('ranks run from Wayfinders to Sovereigns, and Level 7+ stay Sovereigns', () => {
    assert.equal(QUEST_RANKS.length, 7);
    assert.equal(rankForLevel(1).name, 'Wayfinders');
    assert.equal(rankForLevel(6).name, 'Dragonhearts');
    assert.equal(rankForLevel(7).title, 'Sovereigns');
    assert.equal(rankForLevel(9).title, 'Sovereigns ×3');
    assert.equal(rankForLevel(0).name, 'Wayfinders');
});

test('each level adds one thing, and the runes pile up', () => {
    assert.deepEqual(runesForLevel(1).map((r) => r.id), []);
    assert.deepEqual(runesForLevel(2).map((r) => r.id), ['virtues']);
    assert.deepEqual(runesForLevel(4).map((r) => r.id), ['virtues', 'lanterns', 'guardian']);
    assert.deepEqual(runesForLevel(8).map((r) => r.id), ['virtues', 'lanterns', 'guardian', 'ownLight']);
    assert.equal(newAtLevel(1), null);
    assert.equal(newAtLevel(3).rune.id, 'lanterns');
    assert.equal(newAtLevel(6).kind, 'guardian');
    assert.equal(newAtLevel(7), null);
    assert.equal(guardianTestFor(3), null);
    assert.deepEqual(guardianTestFor(4), { questions: 3, toPass: 2 });
    assert.deepEqual(guardianTestFor(6), { questions: 4, toPass: 3 });
});

test('the spoils grow with the rank and stop at 10 Gold', () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 12].map(portalSpoilsGold), [5, 6, 7, 8, 9, 10, 10, 10]);
});

test('rune sizes follow the goal, so holidays and June shrink them too', () => {
    // 10 heroes at Level 2, full month: 18 + 2.5 = 20.5 per hero → 205.
    assert.equal(virtueNeed(205), 13);
    assert.equal(virtueNeed(103), 7);
    // 10 heroes at Level 3: 230 → 23 each → a lantern needs 6★; in June (115) 3★.
    assert.equal(lanternNeed(230, 10), 6);
    assert.equal(lanternNeed(115, 10), 3);
    assert.equal(lanternNeed(20, 10), 2);
    assert.deepEqual([1, 4, 5, 9, 10, 12].map(lanternsToLight), [1, 4, 4, 8, 8, 10]);
});

test('Level 1 opens with the stars alone', () => {
    const s = evaluatePortal({ level: 1, goal: 180, heroStars: heroes(10, 18) });
    assert.equal(s.state, 'open');
    assert.equal(s.readyToRecord, true);
    assert.equal(s.runes.length, 0);
    assert.equal(s.spoils, 5);
    assert.equal(evaluatePortal({ level: 1, goal: 180, heroStars: heroes(10, 17) }).state, 'road');
});

test('a sleeping rune keeps the Portal sealed but never touches the stars', () => {
    const s = evaluatePortal({ level: 2, goal: 205, heroStars: heroes(10, 21), virtueStars: { ...full, focus: 4 } });
    assert.equal(s.starsMet, true);
    assert.equal(s.totalStars, 210);
    assert.equal(s.state, 'sealed');
    assert.equal(s.open, false);
    assert.equal(s.runes[0].parts.find((p) => p.id === 'focus').met, false);
    assert.match(portalStatusLine(s), /1 rune still sleeps/);
    const lit = evaluatePortal({ level: 2, goal: 205, heroStars: heroes(10, 21), virtueStars: full });
    assert.equal(lit.state, 'open');
});

test('lanterns: one hero in five may rest', () => {
    const stars = [...heroes(8, 10), 0, 1];
    const s = evaluatePortal({ level: 3, goal: 230, heroStars: [...stars.slice(0, 9), 220], virtueStars: full });
    // 9 heroes at ≥6★ of 10 → lit
    assert.equal(s.runes.find((r) => r.id === 'lanterns').met, true);
    const t = evaluatePortal({ level: 3, goal: 230, heroStars: [...heroes(7, 30), 0, 0, 20], virtueStars: full });
    assert.equal(t.runes.find((r) => r.id === 'lanterns').have, 8);
    const u = evaluatePortal({ level: 3, goal: 230, heroStars: [...heroes(7, 33), 0, 0, 3], virtueStars: full });
    assert.equal(u.runes.find((r) => r.id === 'lanterns').met, false);
    assert.equal(u.state, 'sealed');
});

test('the Guardian wakes only when the stars and every other rune are ready', () => {
    const base = { level: 4, goal: 255, heroStars: heroes(10, 26), virtueStars: full };
    const waiting = evaluatePortal({ ...base, virtueStars: { ...full, respect: 0 } });
    assert.equal(waiting.guardian.awake, false);
    assert.equal(waiting.state, 'sealed');
    const awake = evaluatePortal(base);
    assert.equal(awake.state, 'guardian');
    assert.equal(awake.guardian.canTry, true);
    assert.equal(awake.readyToRecord, false);
    const tried = evaluatePortal({ ...base, guardian: { triedToday: true } });
    assert.equal(tried.guardian.canTry, false);
    assert.match(portalStatusLine(tried), /next lesson/);
    const passed = evaluatePortal({ ...base, guardian: { passed: true } });
    assert.equal(passed.state, 'open');
    assert.equal(passed.readyToRecord, true);
});

test('Level 5: the heroes\' own stars must fill 90% of the goal', () => {
    const goal = 280;
    const carried = evaluatePortal({ level: 5, goal, heroStars: heroes(10, 24), classBonus: 40, virtueStars: full, guardian: { passed: true } });
    assert.equal(carried.starsMet, true);
    assert.equal(carried.runes.find((r) => r.id === 'ownLight').met, false);
    assert.equal(carried.open, false);
    const own = evaluatePortal({ level: 5, goal, heroStars: heroes(10, 26), classBonus: 20, virtueStars: full, guardian: { passed: true } });
    assert.equal(own.open, true);
});

test('a class already through this month stays open', () => {
    const s = evaluatePortal({ level: 3, goal: 230, heroStars: heroes(10, 5), completed: true });
    assert.equal(s.state, 'open');
    assert.equal(s.readyToRecord, false);
});

test('the crest is a self-contained SVG for every rank', () => {
    for (let level = 1; level <= 8; level += 1) {
        const svg = rankCrestSvg(level, { title: 'Crest' });
        assert.match(svg, /^<svg class="qrc qrc--/);
        assert.match(svg, /role="img" aria-label="Crest"/);
    }
    const a = rankCrestSvg(2);
    const b = rankCrestSvg(2);
    assert.notEqual(a.match(/id="(qrc\d+)f"/)[1], b.match(/id="(qrc\d+)f"/)[1]);
});
});

describe('Portal stage', () => {
const roster = (n) => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, name: `Hero${String.fromCharCode(65 + (i % 26))} Last`, classId: 'c1' }));
const growthClass = { id: 'c1', name: 'Tiny Dragons', logo: '🐉', questLevel: 'Pre-Junior' };
const statusOf = (level, virtue) => evaluatePortal({ level, goal: 300, heroStars: Array(12).fill(26), virtueStars: { teamwork: virtue, creativity: 90, respect: 90, focus: 90 } });
/** What a reader sees or hears: tags and the teacher's tooltips taken out. */
const spoken = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/ title="[^"]*"/g, '').replace(/<[^>]*>/g, ' ').replace(/&#39;/g, "'");

function stories(classData, n = 12) {
    const crossing = normalizeCrossing({ crossing: { fromLevel: 3, toLevel: 4, gold: 7, heroes: n }, status: { totalStars: 310, goal: 300, runes: [{ id: 'virtues' }, { id: 'lanterns' }] } });
    return [
        buildPortalStory({ kind: 'crossing', classData, roster: roster(n), crossing, monthName: 'May' }),
        buildPortalStory({ kind: 'gate', classData, roster: roster(n), status: statusOf(2, 1), sleepingLine: 'Teamwork needs 9★ more.' }),
        buildPortalStory({ kind: 'gate', classData, roster: roster(n), status: statusOf(4, 90) })
    ];
}

test('the light follows the real sky when it is known, else the clock', () => {
    assert.equal(stageLight(12, 'golden'), 'golden');
    assert.equal(stageLight(12, 'storm'), 'day');
    for (let h = 0; h < 24; h += 1) assert.ok(STAGE_LIGHTS.includes(stageLight(h)));
    assert.equal(stageLight(23), 'night');
    assert.equal(stageLight(7), 'dawn');
});

test('the runes sit over the arch, evenly, the middle one on top', () => {
    assert.deepEqual(runeSpots(0), []);
    assert.deepEqual(runeSpots(1), [{ x: 0, y: -1.17 }]);
    for (const n of [2, 3, 4]) {
        const spots = runeSpots(n);
        assert.equal(spots.length, n);
        assert.ok(Math.abs(spots[0].x + spots[n - 1].x) < 0.01);
        spots.forEach((s) => assert.ok(Math.abs(Math.hypot(s.x, s.y) - 1.17) < 0.01));
    }
});

test('every hero of any class stands on the screen, off the emblem and off each other', () => {
    for (const [W, H] of [[1366, 768], [1024, 768], [1920, 1080], [390, 844], [360, 640]]) {
        for (const count of [1, 2, 7, 14, 23, 31]) {
            const at = stageLayout(W, H, count);
            const where = `${W}x${H}, ${count} heroes`;
            assert.equal(at.spots.length, count, where);
            assert.ok(at.size >= 16, `${where}: faces ${at.size}`);
            assert.ok(at.ring > 0 && RING.r > 0);
            at.spots.forEach((s, i) => {
                assert.ok(Math.abs(s.x) + at.size / 2 <= W / 2 + 1, `${where}: hero ${i} leaves the side`);
                assert.ok(s.y + at.size / 2 <= H, `${where}: hero ${i} leaves the bottom`);
                assert.ok(Math.hypot(s.x, s.y - at.emblemY) >= (at.size + at.emblem) * 0.45, `${where}: hero ${i} is on the emblem`);
                at.spots.slice(i + 1).forEach((o) => assert.ok(Math.hypot(s.x - o.x, s.y - o.y) >= at.size * 0.95, `${where}: two heroes share a place`));
            });
        }
    }
    assert.deepEqual(crowdLayout(0, 300, 100).spots, []);
});

test('every line of the story stays long enough to read from the back of the room', () => {
    for (const n of [1, 12, 31]) {
        for (const story of stories({ id: 'c1', name: 'Dragon Riders 5A', questLevel: 'A' }, n)) {
            const beats = portalBeats(story);
            const lines = beats.filter((b) => b.line !== null);
            beats.slice(1).forEach((b, i) => assert.ok(b.at > beats[i].at, 'beats run forward'));
            lines.forEach((b) => {
                const next = beats.find((x) => x.at > b.at && (x.line !== null || x.chapter === 'is-end'));
                assert.ok(next.at - b.at >= 2900, `${story.variant} line ${b.line} stays ${next.at - b.at} ms`);
                assert.ok(story.chapters[b.line], `${story.variant} has line ${b.line}`);
            });
            const notes = portalNotes(story, beats);
            notes.forEach((note, i) => {
                assert.ok(Number.isFinite(note.at) && note.at >= 0 && note.strength <= 1);
                if (i) assert.ok(note.at >= notes[i - 1].at, 'notes in order');
            });
        }
    }
});

test('a growth league hears the whole story without a number or a rank', () => {
    assert.ok(isGrowthClass(growthClass));
    assert.ok(!isGrowthClass({ questLevel: 'A' }));
    for (const story of stories(growthClass)) {
        assert.ok(story.growth);
        const words = [story.headline, story.title, story.subtitle, ...story.chapters].map((w) => (typeof w === 'string' ? w : JSON.stringify(w))).join(' | ');
        assert.doesNotMatch(words, /\d/, words);
        assert.doesNotMatch(words, /Level|Starseekers|Shieldbearers|rank/i, words);
    }
    const session = { classData: growthClass, status: statusOf(4, 90), questions: 3, toPass: 2, results: [true], growth: true, challenge: { text: 'Say hello!', answer: '' } };
    const seen = [guardianSceneHtml(session, { stage: '' }), riddleHtml(session), pipsHtml(session), endHtml(session, true), endHtml(session, false), ...['hello', 'right', 'wrong', 'pass', 'fail'].map((m) => guardianWords(session, m))].map(spoken).join(' ');
    assert.doesNotMatch(seen, /\d/, seen);
});

test('the riddle and the class name are escaped', () => {
    const session = { classData: { name: '<b>x</b>', logo: '🐉' }, status: statusOf(4, 90), questions: 3, toPass: 2, results: [], challenge: { text: '<img src=x>', answer: '<i>' } };
    const html = guardianSceneHtml(session, { stage: '' }) + riddleHtml(session) + endHtml(session, true);
    assert.doesNotMatch(html, /<img src=x>|<b>x<\/b>|<b><i><\/b>/);
});
});

describe('Portal story', () => {
const roster = Array.from({ length: 15 }, (_, i) => ({ id: `s${i}`, name: `Hero${String(i).padStart(2, '0')} Last`, classId: 'c1' }));
const classData = { id: 'c1', name: '5A', logo: '🐉' };

test('the local crossing keeps the levels the transaction wrote', () => {
    const c = normalizeCrossing({
        crossing: { fromLevel: 2, toLevel: 3, gold: 6, heroes: 15 },
        status: { totalStars: 290, goal: 280, runes: [{ id: 'virtues' }] }
    });
    assert.deepEqual(c, { fromLevel: 2, toLevel: 3, gold: 6, heroesPaid: 15, stars: 290, goal: 280, runeIds: ['virtues'] });
});

test('a crossing read from the class doc: from the stored level, to the doc level', () => {
    const entry = { level: 3, gold: 7, stars: 301, goal: 300, runes: ['virtues', 'lanterns'] };
    // recordPortalCrossing raised difficultyLevel from 2 to 3: display Level 4.
    const c = normalizeCrossing({ entry, classData: { difficultyLevel: 3 }, heroes: 12 });
    assert.equal(c.fromLevel, 3);
    assert.equal(c.toLevel, 4);
    assert.equal(c.heroesPaid, 12);
    assert.deepEqual(c.runeIds, ['virtues', 'lanterns']);
    // A level lowered by hand never shows the class going down.
    assert.equal(normalizeCrossing({ entry, classData: { difficultyLevel: 0 } }).toLevel, 4);
    // No Gold paid: no heroes paid.
    assert.equal(normalizeCrossing({ entry: { ...entry, gold: 0 }, classData: { difficultyLevel: 3 }, heroes: 12 }).heroesPaid, 0);
    assert.equal(normalizeCrossing({}), null);
});

test('the crossing story names the new rank, the spoils and what the next Portal asks', () => {
    const crossing = normalizeCrossing({ crossing: { fromLevel: 2, toLevel: 3, gold: 6, heroes: 15 }, status: { totalStars: 290.5, goal: 280, runes: [{ id: 'virtues' }] } });
    const story = buildPortalStory({ kind: 'crossing', classData, roster, crossing });
    assert.equal(story.variant, 'open');
    assert.equal(story.title, 'Shieldbearers');
    assert.equal(story.fromRank.id, 'torchbearers');
    assert.equal(story.toRank.displayLevel, 3);
    assert.equal(story.next.name, 'Rune of Lanterns');
    assert.equal(story.nextSpoils, 7);
    assert.equal(story.runes.length, 1);
    assert.ok(story.runes.every((r) => r.met));
    assert.match(story.chapters[0], /290\.5★ of 280★/);
    assert.match(story.chapters[5], /\+6 Gold/);
});

test('Sovereigns keep counting their crowns', () => {
    const crossing = normalizeCrossing({ crossing: { fromLevel: 7, toLevel: 8, gold: 10, heroes: 3 } });
    const story = buildPortalStory({ kind: 'crossing', classData, roster, crossing });
    assert.equal(story.title, 'Sovereigns ×2');
    assert.equal(story.next, null);
});

test('at the gate: the sleeping runes and the rank beyond the Portal', () => {
    const status = evaluatePortal({ level: 3, goal: 100, heroStars: [40, 40, 30], virtueStars: { teamwork: 9, creativity: 9, respect: 9, focus: 2 } });
    assert.equal(status.state, 'sealed');
    const story = buildPortalStory({ kind: 'gate', classData, roster, status, sleepingLine: 'Four Virtues: still to light Focus 5★.' });
    assert.equal(story.variant, 'sealed');
    assert.equal(story.toRank.id, 'starseekers');
    assert.deepEqual(story.sleeping.map((r) => r.id), ['virtues']);
    assert.equal(story.subtitle, 'Four Virtues: still to light Focus 5★.');
    assert.equal(story.spoils, 7);
});

test('the Guardian waits once every rune glows', () => {
    const status = evaluatePortal({ level: 4, goal: 100, heroStars: [40, 40, 30], virtueStars: { teamwork: 9, creativity: 9, respect: 9, focus: 9 } });
    assert.equal(status.state, 'guardian');
    const story = buildPortalStory({ kind: 'gate', classData, roster, status });
    assert.equal(story.variant, 'guardian');
    assert.deepEqual(story.guardianTest, { questions: 3, toPass: 2 });
    assert.match(story.subtitle, /2 of 3 riddles/);
});

test('every hero marches, in name order, on every laptop', () => {
    const big = Array.from({ length: 31 }, (_, i) => ({ id: `b${i}`, name: `Kid${String(i).padStart(2, '0')}` }));
    const all = marchingHeroes(big);
    assert.equal(all.shown.length, 31);
    assert.equal(all.total, 31);
    assert.equal(all.shown[0].name, 'Kid00');
    assert.equal(buildPortalStory({ kind: 'crossing', classData, roster: big, crossing: normalizeCrossing({ crossing: { fromLevel: 1, toLevel: 2 } }), lite: true }).heroes.shown.length, 31);
    // Same first name: the surname's initial tells them apart.
    const twins = marchingHeroes([{ id: 'a', name: 'Maria Papa' }, { id: 'b', name: 'Maria Kosta' }, { id: 'c', name: 'Nikos' }]);
    assert.deepEqual(twins.shown.map((h) => h.name), ['Maria K.', 'Maria P.', 'Nikos']);
    // Only picture links are kept as avatars.
    const odd = marchingHeroes([{ id: 'a', name: 'X', avatar: 'javascript:alert(1)' }, { id: 'b', name: 'Y', avatar: 'https://x.test/a.png' }]);
    assert.equal(odd.shown[0].avatar, '');
    assert.equal(odd.shown[1].avatar, 'https://x.test/a.png');
});

test('moment keys tell crossings and gates apart', () => {
    assert.notEqual(portalMomentKey('c1', '2026-10', 'crossing'), portalMomentKey('c1', '2026-10', 'gate', 'sealed|1|'));
});
});

describe('Party book', () => {
const heroes = (n) => Array.from({ length: n }, (_, i) => ({ id: `h${i}`, name: `Hero ${String.fromCharCode(90 - (i % 26))}${i}`, stars: i }));

test('everyone in the class stands in the photo, whatever its size', () => {
    for (const n of [0, 1, 3, 8, 18, 24, 31]) {
        const rows = classPhoto(heroes(n));
        assert.equal(rows.flat().length, n, `${n} heroes`);
        assert.equal(new Set(rows.flat().map((hero) => hero.id)).size, n);
        assert.ok(rows.length <= 4);
        if (n) assert.ok(Math.max(...rows.map((row) => row.length)) <= 8, `${n} fit across`);
    }
});

test('the three leaders stand front and centre; nobody else is ranked', () => {
    const rows = classPhoto(heroes(18));
    const front = rows.at(-1);
    const leads = front.filter((hero) => hero.leads);
    assert.deepEqual(leads.map((hero) => hero.stars), [16, 17, 15]);
    assert.ok(rows.slice(0, -1).flat().every((hero) => !hero.leads));
    const others = [...front.filter((hero) => !hero.leads), ...rows.slice(0, -1).reverse().flat()].map((hero) => hero.name);
    assert.deepEqual(others, [...others].sort((a, b) => a.localeCompare(b)), 'by name');
});

test('a class with no stars yet has no leaders', () => {
    assert.ok(classPhoto(heroes(5).map((hero) => ({ ...hero, stars: 0 }))).flat().every((hero) => !hero.leads));
});

test('month notes say only what is true', () => {
    assert.deepEqual(monthNotes({}), []);
    const notes = monthNotes({ topSkill: 'focus', adventureCount: 1, totalGold: 40, goalDifference: -12, portal: { spoils: 5, completed: true } });
    assert.deepEqual(notes.map((note) => note.id), ['strength', 'diary', 'gold', 'goal']);
    assert.equal(notes[1].text, 'diary adventure');
    assert.equal(notes[3].big, '−12★');
});
});

describe('Quest header', () => {
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('the header keeps every hook the app listens to, once', () => {
    const html = read('templates/app/tabs/leaderboard.js');
    ['current-month-quest-title', 'quest-month-name', 'leaderboard-league-picker-btn', 'leaderboard-league-match-btn', 'class-history-btn']
        .forEach((id) => assert.equal(html.split(`'${id}'`).length - 1, 1, id));
    const board = questHeaderHtml({
        theme: 'x', tab: 'calendar-tab', title: 'T', month: { nameId: 'm', label: 'L' }, league: { pickerId: 'p', matchId: 'q' }, archive: { id: 'a', label: 'A', title: 'B' }
    });
    assert.match(board, /class="qh qh--x"/);
    assert.match(board, /class="league-bar__pick"/);
    assert.match(board, /id="q" class="[^"]*hidden/);
    assert.doesNotMatch(board, /undefined/);
});

test("Hero's Challenge has one header with every button in it", () => {
    const board = read('templates/app/tabs/leaderboard.js');
    ['current-month-hero-title', 'hero-month-name', 'student-leaderboard-league-picker-btn', 'student-leaderboard-league-match-btn', 'student-history-btn']
        .forEach((id) => assert.equal(board.split(`'${id}'`).length - 1, 1, id));
    ['view-by-class', 'view-by-league', 'metric-monthly', 'metric-total', 'open-prodigy-btn', 'open-trophy-room-btn']
        .forEach((id) => assert.ok(board.includes(id), id));
    const base = { theme: 'x', tab: 'calendar-tab', title: 'T', month: { nameId: 'm', label: 'L' }, league: { pickerId: 'p', matchId: 'q' }, archive: { id: 'a', label: 'A', title: 'B' } };
    assert.doesNotMatch(questHeaderHtml(base), /qh__deck|qh--decked/);
    assert.match(questHeaderHtml({ ...base, deck: '<i>d</i>' }), /qh--decked[\s\S]*qh__deck[\s\S]*<i>d<\/i>/);
    const sw = questSwitchHtml('View', [{ id: 'a1', icon: 'star', label: 'One' }, { id: 'a2', icon: 'flags', label: 'Two', more: 'Stars' }]);
    assert.equal((sw.match(/is-active/g) || []).length, 1);
    assert.match(sw, /id="a1"[^>]*aria-pressed="true"/);
    assert.match(sw, /id="a2"[^>]*aria-pressed="false"/);
});

test('each month of the school year has its own title, sprig and look', () => {
    const keys = [8, 9, 10, 11, 0, 1, 2, 3, 4, 5].map((month) => monthLookFor(new Date(2027, month, 15)));
    assert.equal(new Set(keys).size, 10);
    assert.equal(new Set(keys.map((key) => MONTH_LOOKS[key].chapter)).size, 10);
    keys.forEach((key) => {
        assert.ok(mapTitleHtml(key).includes(MONTH_LOOKS[key].chapter));
        assert.match(monthSprigSvg(key), /^<svg/);
        assert.doesNotMatch(monthSprigSvg(key), /NaN|undefined/);
    });
});

test('crests, rims and the Portal are inline drawings', () => {
    [...['bronze', 'silver', 'gold', 'crystal'].map((id) => REALM_CRESTS[id]), ...['gold', 'silver', 'bronze', 'slate'].map((id) => TOKEN_RIMS[id]), PORTAL_SWIRL.open, PORTAL_SWIRL.veiled]
        .forEach((src) => { assert.match(src, /^data:image\/svg\+xml/); assert.doesNotMatch(decodeURIComponent(src), /NaN|undefined/); });
});

test('the valance is one unbroken cloth, gathered under the sky\'s own stars', () => {
    const drape = read('ui/headerDrape.mjs');
    GATHERS.forEach((x) => assert.ok(new RegExp(`\\b${x}\\b`).test(drape), `a star at ${x}%`));
    Object.entries(SWAGS).forEach(([shape, swags]) => {
        swags.slice(1).forEach((swag, i) => assert.deepEqual(swag.slice(0, 2), swags[i].slice(4), `${shape} swag ${i + 1} starts where the last one ends`));
        assert.equal(swags[0][0], 0);
        assert.equal(swags.at(-1)[4], 1000);
        for (let x = 0; x <= 1000; x += 50) assert.equal(Math.round(hemY(shape, x)), Math.round(hemY(shape, 1000 - x)), 'both halves alike');
        assert.doesNotMatch(hemPath(shape), /NaN|undefined/);
    });
    GATHERS.forEach((x) => assert.ok(hemY('wide', x * 10) < hemY('wide', 500), 'the title rides in the deepest swag'));
});
});

describe('Quest scroll', () => {
test('the rolls start touching, end past the paper and stay on the canvas', () => {
    const shut = scrollRolls(0);
    const open = scrollRolls(1);
    assert.ok(Math.abs(shut.right - shut.left - 2 * ROLLED_RADIUS) < 1e-9);
    assert.ok(open.left < 0 && open.right > 1 && Math.abs(open.radius - OPEN_RADIUS) < 1e-9);
    assert.ok(open.left - open.radius >= SCROLL_BOX[0]);
    assert.deepEqual(scrollRolls('x'), shut);
});

test('opening is smooth, ends open with every corner in colour, and parties leave last', () => {
    for (const tier of ['full', 'lite']) {
        const c = OPENING[tier];
        let before = openingAt(0, tier);
        assert.equal(before.open, 0);
        for (let ms = 16; ms <= c.total; ms += 16) {
            const now = openingAt(ms, tier);
            assert.ok(Math.abs(now.open - before.open) < 0.03, `${tier} jumps at ${ms}`);
            assert.ok(now.bloom >= before.bloom - 1e-9);
            before = now;
        }
        const end = openingAt(c.total, tier);
        assert.ok(end.done && end.open === 1);
        assert.ok(end.bloom >= Math.max(...[[0, 0], [1, 0], [0, 0.5625], [1, 0.5625]].map(([x, y]) => bloomDistance(x, y))));
        assert.ok(c.go >= c.part + c.open, 'parties wait for the rolls to rest');
    }
});

test('the cord is pulled loose as one string: no jumps, no stretching, gone while the rolls part', () => {
    assert.match(cordSvg(), /data-cord="loop-l".*data-cord="loop-r"/s);
    const cord = createCord();
    const all = () => CORD_PIECES.flatMap((name) => cord.piece(name));
    const reach = (points) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);
    const loop = reach(cord.piece('loop-l'));
    let before = cord.end('r');
    for (let ms = 16; ms <= CORD_TIME.gone; ms += 16) {
        cord.advance(ms);
        const end = cord.end('r');
        assert.ok(Math.hypot(end.x - before.x, end.y - before.y) < 45, `the end jumps at ${ms}`);
        before = end;
        assert.ok(all().flat().every(Number.isFinite));
        assert.ok(reach(cord.piece('loop-l')) < loop * 1.35, `the string stretches at ${ms}`);
    }
    assert.equal(cord.alpha, 0);
    assert.ok(all().every(([, y]) => y > 60), 'it has dropped clear of the seal');
    for (const tier of ['full', 'lite']) {
        const c = OPENING[tier];
        assert.ok(c.pull < c.melt && c.part >= c.pull + 0.8 * CORD_TIME.slip && c.pull + CORD_TIME.gone < c.part + c.open);
    }
});

test('closing ends rolled, and a half-open scroll can be taken over', () => {
    const end = closingAt(CLOSING.total);
    assert.ok(end.done && end.open < 1e-6);
    const at = whenAt(closingAt, 'open', 0.5, CLOSING.total);
    assert.ok(Math.abs(closingAt(at).open - 0.5) < 0.03);
});
});
