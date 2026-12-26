import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRegister, describeDay, markKey, parseDay, pickDay, withMarks } from '../features/attendanceRegisterCore.mjs';
import { attendanceRegisterHtml } from '../ui/modals/attendanceView.mjs';

const students = [{ id: 's1', name: 'Zoe <b>' }, { id: 's2', name: 'Alex' }];
const lesson = { kind: 'lesson' };
const day = (key, insight = { kind: 'no_class' }) => ({ key, date: parseDay(key), insight });
const month = {
    students,
    lessonDates: ['02-12-2026', '04-12-2026'],
    days: [day('01-12-2026'), day('02-12-2026', lesson), day('03-12-2026'), day('04-12-2026', lesson), day('09-12-2026', lesson), day('24-12-2026', { kind: 'school_holiday', label: 'Christmas' })],
    todayKey: '04-12-2026',
    records: [{ studentId: 's1', date: '02-12-2026' }, { studentId: 's1', date: '03-12-2026' }, { studentId: 'gone', date: '04-12-2026' }],
};

test('only absences on held lessons of heroes still in the class are counted', () => {
    const r = buildRegister(month);
    assert.deepEqual(r.rows.map((x) => [x.name, x.away, x.always]), [['Alex', 0, true], ['Zoe <b>', 1, false]]);
    assert.deepEqual(r.facts, { heroes: 2, lessons: 2, rate: 75, always: 1, daysOff: 1 });
    assert.equal(r.calendar.lead, 1, '1 December 2026 is a Tuesday');
    assert.equal(buildRegister({ ...month, sort: 'away' }).rows[0].id, 's1');
});

test('the window opens on today’s lesson, then the last lesson, and keeps a day that was picked', () => {
    assert.equal(buildRegister(month).chosen.key, '04-12-2026');
    assert.equal(pickDay(null, { ...month, todayKey: '03-12-2026' }), '04-12-2026');
    const picked = buildRegister({ ...month, selected: '02-12-2026' });
    assert.deepEqual(picked.chosen.awayHeroes.map((h) => h.id), ['s1']);
});

test('a month with no lessons has no percentage and nobody who is always here', () => {
    const r = buildRegister({ ...month, lessonDates: [], records: [] });
    assert.equal(r.facts.rate, null);
    assert.equal(r.facts.always, 0);
    assert.match(attendanceRegisterHtml(r, { editable: true, monthName: 'December 2026' }), /No lessons yet/);
});

test('days say what they are in plain words', () => {
    const today = parseDay('04-12-2026').getTime();
    assert.equal(describeDay(day('09-12-2026', lesson), today).type, 'upcoming');
    assert.equal(describeDay(day('24-12-2026', { kind: 'school_holiday', label: 'Christmas' }), today).name, 'Christmas');
    assert.match(describeDay(day('02-12-2026', { kind: 'class_cancelled', reason: 'teacher', makeupDate: '05-12-2026' }), today).line, /Made up on/);
});

test('a tap holds until the saved records agree, then it is forgotten', () => {
    const mark = (absent, savedAt) => new Map([[markKey('s1', 'd'), { studentId: 's1', date: 'd', absent, savedAt }]]);
    assert.equal(withMarks([], mark(true)).length, 1);
    assert.equal(withMarks([{ studentId: 's1', date: 'd' }], mark(false)).length, 0);
    const done = mark(true, 1000);
    assert.equal(withMarks([{ studentId: 's1', date: 'd' }], done, 1100).length, 1);
    assert.equal(done.size, 0);
    const late = mark(true, 1000);
    assert.equal(withMarks([], late, 60000).length, 0, 'a save the server never confirmed gives way');
});

test('names are escaped, and a past month has no buttons that change anything', () => {
    const html = attendanceRegisterHtml(buildRegister(month), { editable: false, monthName: 'December 2026' });
    assert.ok(!html.includes('Zoe <b>'));
    assert.ok(!html.includes('data-ar-hero'));
    assert.ok(!html.includes('data-ar-change'));
});

test('roll call shows every hero of the chosen lesson, and the month every hero of every lesson', () => {
    const roll = attendanceRegisterHtml(buildRegister({ ...month, selected: '02-12-2026' }), { editable: true, monthName: 'December 2026' });
    assert.equal((roll.match(/class="ar-hero /g) || []).length, 2);
    assert.match(roll, /aria-label="Zoe &lt;b&gt;: away"/);
    assert.ok(!roll.includes('data-ar-day="01-12-2026"'), 'a day without a lesson is not a stop on the road');
    const sheet = attendanceRegisterHtml(buildRegister(month), { editable: true, look: 'month', monthName: 'December 2026' });
    assert.equal((sheet.match(/class="ar-mark /g) || []).length, 4);
});
