import test from 'node:test';
import assert from 'node:assert/strict';
import {
    clockLabel, columnsFor, dayRoad, foldName, gridStep, lessonNow, matchesName, nextLessonDays,
    nextLessonLabel, typeAhead, unfurlFrames
} from '../features/classSkyCore.mjs';

test('a lesson is soon, live with minutes left, or done', () => {
    assert.deepEqual(lessonNow(960, 1020, 950), { status: 'soon', left: 10, progress: 0 });
    assert.deepEqual(lessonNow(960, 1020, 1005), { status: 'live', left: 15, progress: 0.75 });
    assert.equal(lessonNow(960, 1020, 1021).status, 'done');
    assert.equal(lessonNow(null, null, 1000).status, 'today');
    assert.equal(lessonNow(960, null, 1000).status, 'today');
});

test('the sun sits on the live lesson, between lessons, or past the last one', () => {
    const lessons = [{ id: 'a', start: 960, end: 1020 }, { id: 'b', start: 1080, end: 1140 }];
    const at = (now) => dayRoad(lessons, now);
    assert.deepEqual(at(970).beads.map((b) => b.x), [25, 75]);
    assert.equal(at(970).sun, 25);
    assert.equal(at(1050).sun, 50);
    assert.ok(at(900).sun < 25 && at(900).sun >= 0);
    assert.ok(at(1200).sun > 75 && at(1200).sun <= 100);
    assert.deepEqual(dayRoad([], 900), { beads: [], sun: null });
});

test('the next lesson is looked up only until every class has one', () => {
    let asked = 0;
    const from = new Date(2026, 11, 24);
    const found = nextLessonDays(['a', 'b'], (d) => {
        asked++;
        if (d.getDate() === 25) return [{ id: 'a' }, { id: 'other' }];
        return d.getDate() === 27 ? [{ id: 'a' }, { id: 'b' }] : [];
    }, from);
    assert.equal(asked, 3);
    assert.equal(found.get('a').date.getDate(), 25);
    assert.equal(found.get('b').date.getDate(), 27);
    assert.equal(nextLessonDays(['a'], () => [], from, 5).size, 0);
});

test('next lesson words', () => {
    const from = new Date(2026, 11, 24, 23, 30);
    assert.equal(nextLessonLabel(new Date(2026, 11, 25, 12), 1020, from), 'Tomorrow 17:00');
    assert.equal(nextLessonLabel(new Date(2026, 11, 28, 12), 1020, from), 'Mon 17:00');
    assert.equal(nextLessonLabel(new Date(2027, 0, 7, 12), 1020, from), 'Thu 7 Jan 17:00');
    assert.equal(nextLessonLabel(new Date(2026, 11, 28, 12), null, from), 'Mon');
    assert.equal(clockLabel(545), '09:05');
});

test('names are found without accents, in Greek too', () => {
    assert.equal(foldName('Οι Ήρωες'), 'οι ηρωεσ');
    assert.ok(matchesName(foldName('The B Ghosts League B'), 'gho b'));
    assert.ok(!matchesName(foldName('The B Ghosts'), 'crown'));
    const names = ['The A Crowns', 'The B Explorers', 'The B Ghosts'].map(foldName);
    assert.equal(typeAhead(names, 'g'), 2);
    assert.equal(typeAhead(names, 'xpl'), 1);
    assert.equal(typeAhead(names, 'zz'), -1);
    assert.equal(typeAhead(names, ''), -1);
});

test('arrow keys walk the grid and leave it only at the top', () => {
    assert.equal(gridStep(0, 'ArrowRight', 2, 5), 1);
    assert.equal(gridStep(0, 'ArrowDown', 2, 5), 2);
    assert.equal(gridStep(3, 'ArrowDown', 2, 5), 4, 'a short last row still catches the step');
    assert.equal(gridStep(4, 'ArrowDown', 2, 5), 4);
    assert.equal(gridStep(1, 'ArrowUp', 2, 5), -1);
    assert.equal(gridStep(4, 'Home', 2, 5), 0);
    assert.equal(gridStep(0, 'End', 2, 5), 4);
    assert.equal(columnsFor(5, 1366), 2);
    assert.equal(columnsFor(11, 1366), 3);
    assert.equal(columnsFor(11, 1024), 2);
});

test('the sheet starts as the pill, ends exactly in place and barely overshoots', () => {
    const open = unfurlFrames({ fromX: 0.3 });
    assert.equal(open[0].x, 0.3);
    assert.ok(open[0].y > 0 && open[0].y < 0.1);
    assert.deepEqual([open.at(-1).x, open.at(-1).y], [1, 1]);
    assert.ok(open.every((f) => f.x > 0 && f.y > 0 && f.x < 1.04 && f.y < 1.06));
    assert.ok(open.some((f) => f.y > 1.005), 'it swings a little');
    const shut = unfurlFrames({ fromX: 0.3, closing: true });
    assert.deepEqual([shut[0].x, shut[0].y], [1, 1]);
    assert.ok(shut.every((f, i) => !i || (f.x <= shut[i - 1].x && f.y <= shut[i - 1].y)));
    assert.ok(Math.abs(shut.at(-1).x - 0.3) < 1e-9);
});
