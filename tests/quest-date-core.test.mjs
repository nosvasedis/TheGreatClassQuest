import test from 'node:test';
import assert from 'node:assert/strict';
import { isoOf, parseIso, sameDayInMonth, monthWeeks, relativeWords, inRange, nearestLesson, quickPicks } from '../features/questDateCore.mjs';
import { trialKeyAction, UNMARKABLE_VALUE, trialRowValue } from '../features/trialLogCore.mjs';
import { owlSvg } from '../features/scholarStudyArt.mjs';
import { monthSceneHtml } from '../features/calendarScene.mjs';

const day = (iso) => parseIso(iso);
const monAndWed = (d) => [1, 3].includes(d.getDay());

test('a day survives the trip to text and back, and nonsense gives nothing', () => {
    assert.equal(isoOf(day('2026-02-09')), '2026-02-09');
    assert.equal(parseIso('9/2/2026'), null);
    assert.equal(parseIso(''), null);
});

test('stepping a month from the 31st stops at the shorter month\'s last day', () => {
    assert.equal(isoOf(sameDayInMonth(day('2027-01-31'), 1)), '2027-02-28');
    assert.equal(isoOf(sameDayInMonth(day('2027-01-15'), -1)), '2026-12-15');
});

test('a month is drawn in whole weeks from Monday, also across the clock change', () => {
    for (const iso of ['2026-10-01', '2027-02-01', '2027-03-01']) {
        const weeks = monthWeeks(day(iso));
        assert.ok(weeks.every((w) => w.length === 7 && w[0].getDay() === 1));
        assert.equal(new Set(weeks.flat().map(isoOf)).size, weeks.length * 7);
        assert.ok(weeks[0].some((d) => isoOf(d) === iso));
    }
    assert.equal(monthWeeks(day('2027-02-01')).length, 4);
});

test('days are named the way a teacher says them', () => {
    const today = day('2026-12-16');
    const say = (iso) => relativeWords(day(iso), today);
    assert.deepEqual(['2026-12-16', '2026-12-17', '2026-12-15', '2026-12-18', '2026-12-30', '2026-12-11', '2026-12-02'].map(say),
        ['today', 'tomorrow', 'yesterday', 'in 2 days', 'in 2 weeks', '5 days ago', '2 weeks ago']);
});

test('the one-tap days look ahead for a test and back for marking', () => {
    const today = day('2026-12-16'); // a Wednesday
    const list = (o) => quickPicks({ today, isLesson: monAndWed, ...o }).map((p) => `${p.label} ${isoOf(p.date)}`);
    assert.deepEqual(list({ mode: 'plan' }), ['Next lesson 2026-12-21', 'In a week 2026-12-23', 'In 2 weeks 2026-12-30']);
    assert.deepEqual(list({ mode: 'mark' }), ['Today 2026-12-16', 'Yesterday 2026-12-15', 'Last lesson 2026-12-14']);
    assert.deepEqual(list({ mode: 'plan', max: '2026-12-24' }), ['Next lesson 2026-12-21', 'In a week 2026-12-23']);
});

test('the same day is never offered twice, and a class without lessons gets no lesson button', () => {
    const today = day('2026-12-16');
    const picks = quickPicks({ mode: 'plan', today, isLesson: (d) => isoOf(d) === '2026-12-23' });
    assert.deepEqual(picks.map((p) => p.label), ['Next lesson', 'In 2 weeks']);
    assert.equal(nearestLesson(today, 1, () => false), null);
    assert.deepEqual(quickPicks({ mode: 'plan', today, isLesson: () => false }).map((p) => p.label), ['In a week', 'In 2 weeks']);
    assert.equal(inRange('2026-12-16', '', ''), true);
});

test('marking by keyboard: move, absent, could not be marked, and dictation stamps', () => {
    assert.deepEqual(trialKeyAction('Enter'), { type: 'next' });
    assert.deepEqual(trialKeyAction('ArrowUp'), { type: 'previous' });
    assert.deepEqual(trialKeyAction('a'), { type: 'absent' });
    assert.deepEqual(trialKeyAction('?'), { type: 'unmarkable' });
    assert.deepEqual(trialKeyAction('2', { stamps: 4 }), { type: 'stamp', index: 1 });
    assert.equal(trialKeyAction('5', { stamps: 4 }), null);
    assert.equal(trialKeyAction('7'), null, 'a digit on a numeric sheet is typed, not a command');
    assert.equal(trialKeyAction('Enter', { stamps: 4 }), null, 'Enter presses the focused stamp');
    assert.equal(trialRowValue({ unmarkable: true, value: '80' }), UNMARKABLE_VALUE);
});

test('the owl brings a letter or sleeps, but never both', () => {
    assert.match(owlSvg('letter'), /owl__letter/);
    assert.doesNotMatch(owlSvg('calm'), /owl__letter|owl__z/);
    assert.match(owlSvg('sleep'), /owl__z/);
    assert.doesNotMatch(owlSvg('sleep'), /owl__eyes/);
});

test('every month has a night picture of the same land, without numbers gone wrong', () => {
    for (let m = 0; m < 12; m += 1) {
        const dayPicture = monthSceneHtml(m);
        const night = monthSceneHtml(m, { night: true, progress: 7 });
        assert.match(night, /qa-scene--night/);
        assert.doesNotMatch(dayPicture, /qa-scene--night/);
        assert.doesNotMatch(night + dayPicture, /NaN|undefined/);
    }
});
