import test from 'node:test';
import assert from 'node:assert/strict';
import {
    scholarPaperCredit, scholarTrialPath, nextScholarPath, paperDayKey,
    countMissedLessonStreak, welcomeBackStars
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
