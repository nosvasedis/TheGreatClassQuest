import test from 'node:test';
import assert from 'node:assert/strict';
import {
    scholarPaperCredit, scholarTrialPath, nextScholarPath, paperDayKey,
    countMissedLessonStreak, welcomeBackStars, scholarCountVerdict
} from '../features/heroPathCore.mjs';

test('a paper earns path stars by its mark', () => {
    assert.equal(scholarPaperCredit({ type: 'test', percent: 95 }).credit, 1);
    assert.equal(scholarPaperCredit({ type: 'test', percent: 85 }).credit, 1);
    assert.equal(scholarPaperCredit({ type: 'test', percent: 70 }).credit, 0.5);
    assert.equal(scholarPaperCredit({ type: 'test', percent: 50 }).credit, 0);
    assert.equal(scholarPaperCredit({ type: 'dictation', percent: 90 }).credit, 0.5);
    assert.equal(scholarPaperCredit({ type: 'dictation', percent: 75 }).credit, 0);
});

test('unmarkable or unknown papers never count', () => {
    assert.equal(scholarPaperCredit({ type: 'test', percent: null }).credit, 0);
    assert.equal(scholarPaperCredit({ type: 'quiz', percent: 100 }).credit, 0);
});

test('a big step up above the usual earns half a star', () => {
    assert.deepEqual(scholarPaperCredit({ type: 'dictation', percent: 72 }, [55, 60, 58]), { credit: 0.5, why: 'growth' });
    // Not enough history yet.
    assert.equal(scholarPaperCredit({ type: 'dictation', percent: 72 }, [55]).credit, 0);
    // Too low a mark to call growth.
    assert.equal(scholarPaperCredit({ type: 'test', percent: 35 }, [10, 15, 20]).credit, 0);
});

test('the path is counted once per paper, in date order', () => {
    const papers = [
        { type: 'dictation', date: '20-10-2026', percent: 72 },
        { type: 'dictation', date: '06-10-2026', percent: 55 },
        { type: 'dictation', date: '13-10-2026', percent: 60 },
        { type: 'test', date: '2026-10-30', percent: 88 },
        { type: 'test', date: '30-11-2026', percent: null }
    ];
    // 55, 60 -> nothing; 72 is +14.5 over a median of 57.5 -> ½; test 88 -> 1.
    assert.deepEqual(scholarTrialPath(papers), { credit: 1.5, counted: 2 });
    assert.equal(paperDayKey('06-10-2026'), 20261006);
});

test('old Starfall progress is carried once, and a level is never taken away', () => {
    const levelFor = (s) => (s >= 16 ? 3 : s >= 10 ? 2 : s >= 5 ? 1 : 0);
    const first = nextScholarPath({ storedPathStars: 2, trialCredit: 4, currentLevel: 0, levelFor });
    assert.deepEqual(first, { carry: 2, pathStars: 6, heroLevel: 1, leveledUp: true });
    // Second count: same carry, no double counting of the papers.
    const again = nextScholarPath({ storedPathStars: 6, storedTrialCredit: 4, storedCarry: 2, trialCredit: 4.5, currentLevel: 1, levelFor });
    assert.deepEqual(again, { carry: 2, pathStars: 6.5, heroLevel: 1, leveledUp: false });
    // A mark corrected down lowers the stars but keeps the level.
    const down = nextScholarPath({ storedPathStars: 6.5, storedTrialCredit: 4.5, storedCarry: 2, trialCredit: 2, currentLevel: 1, levelFor });
    assert.equal(down.pathStars, 4);
    assert.equal(down.heroLevel, 1);
});

test('missed lessons are counted on real lesson days only', () => {
    // Lessons Mon + Thu. Today Thu 10 Dec 2026; Mon 7 Dec was a holiday (no lesson).
    const today = new Date(2026, 11, 10);
    const key = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const holiday = key(new Date(2026, 11, 7));
    const meetsOn = (d) => [1, 4].includes(d.getDay()) && key(d) !== holiday;
    const absent = new Set([key(new Date(2026, 11, 3)), key(new Date(2026, 10, 30))]);
    const missed = countMissedLessonStreak({ today, meetsOn, wasAbsentOn: (d) => absent.has(key(d)) });
    assert.equal(missed, 2);
});

test('welcome back stars follow the streak, at least one lesson', () => {
    assert.equal(welcomeBackStars(3), 2);
    assert.equal(welcomeBackStars(5), 2);
    assert.equal(welcomeBackStars(2), 1.5);
    assert.equal(welcomeBackStars(1, () => 0.9), 1);
    assert.equal(welcomeBackStars(1, () => 0.1), 0.5);
    assert.equal(welcomeBackStars(0, () => 0.9), 1);
});

test('the paper version, not a clock, decides whether a count may be saved', () => {
    assert.equal(scholarCountVerdict({ versionBefore: 3, versionNow: 3, countedVersion: 2 }), 'ok');
    // A paper was deleted on another screen after this count read the papers.
    assert.equal(scholarCountVerdict({ versionBefore: 3, versionNow: 4, countedVersion: 2 }), 'changed');
    // A count from newer papers is already saved.
    assert.equal(scholarCountVerdict({ versionBefore: 3, versionNow: 3, countedVersion: 4 }), 'older');
    // Heroes from before the version existed start at 0.
    assert.equal(scholarCountVerdict({}), 'ok');
});

test('two screens, clocks far apart: the deleted paper can never give a level', () => {
    // A store with the paper version and the saved path, as in student_scores.
    const levelFor = (s) => (s >= 4 ? 1 : 0);
    const store = { version: 1, papers: 4, path: 0, level: 0, countedVersion: 0 };
    const read = () => ({ versionBefore: store.version, credit: store.papers });
    const save = (count) => {
        const verdict = scholarCountVerdict({ versionBefore: count.versionBefore, versionNow: store.version, countedVersion: store.countedVersion });
        if (verdict !== 'ok') return verdict;
        const next = nextScholarPath({ storedPathStars: store.path, storedTrialCredit: store.path, storedCarry: 0, trialCredit: count.credit, currentLevel: store.level, levelFor });
        Object.assign(store, { path: next.pathStars, level: next.heroLevel, countedVersion: count.versionBefore });
        return verdict;
    };
    const slowScreen = read();                 // reads 4 papers' worth of stars, then stalls
    store.papers = 3; store.version += 1;      // the paper is deleted (same batch raises the version)
    assert.equal(save(read()), 'ok');          // the deleting screen counts 3
    assert.equal(save(slowScreen), 'changed'); // the stalled count is refused, whatever its clock says
    assert.equal(store.path, 3);
    assert.equal(store.level, 0);
});
