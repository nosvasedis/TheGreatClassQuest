import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { absentIdsOn, clearAllPendingAttendance, confirmAttendancePending, markAttendancePending, settleAttendancePending, withPendingAttendance } from '../features/attendancePending.mjs';
import { buildRegister, describeDay, markKey, parseDay, pickDay, withMarks } from '../features/attendanceRegisterCore.mjs';
import { crossesMonth, describeLessonChange, dmyToIso, findMakeupFor, isLessonAhead, isoToDmy, LESSON_CHANGE_REASONS, lessonDayLabel, lessonsAwaitingMakeup, lessonShortLabel, monthKeyOfDmy, monthsTouchedByLessonChange, overridesAfterLessonChange } from '../features/lessonChangesCore.mjs';
import * as lessonRules from '../features/lessonChangesCore.mjs';
import { moveTestInHistory } from '../features/scheduledTestsCore.mjs';
import { quizLessonWindow } from '../features/quizLessonWindow.mjs';
import * as core from '../features/rescue/rescueCore.mjs';
import * as dates from '../features/rescue/rescueDates.mjs';
import familyLessons from '../functions/familyLessons.cjs';
import { attendanceRegisterHtml } from '../ui/modals/attendanceView.mjs';
import * as utils from '../utils.js';
import { doesClassMeetOnDate, getClassDayChronicleInsight, getClassesOnDay, getMonthlyGoalModifierForDate, getMonthlyLessonBalanceForDate, getNextLessonDate, getPreviousLessonDate } from '../utils.js';
import { buildScheduleEmptySceneHtml, formatNextLessonLabel } from '../utils/scheduleEmptyScene.js';
import { findNextLessonDate, hasSchoolWideLessonGap, resolveScheduleEmptyState } from '../utils/scheduleEmptyState.js';
import { setSchoolCalendarSource } from '../utils/schoolCalendar.mjs';
import { isSchoolYearAwaitingOpen } from '../utils/schoolYear.js';
import { readFileSync } from './helpers/source.mjs';

describe('Attendance pending', () => {
const today = '27-10-2026';

test('an absent mark shows at once and stays until the listener brings the record', () => {
    clearAllPendingAttendance();
    const token = markAttendancePending('s1', { absent: true, date: today, classId: 'c1' });
    const shown = withPendingAttendance([]);
    assert.equal(shown.length, 1);
    assert.equal(shown[0].studentId, 's1');
    assert.equal(shown[0].date, today);

    assert.equal(confirmAttendancePending('s1', token, 1000), true);
    assert.equal(withPendingAttendance([], 2000).length, 1, 'saved but not yet heard: still away');
    const saved = [{ id: 'a', studentId: 's1', date: today }];
    assert.deepEqual(withPendingAttendance(saved, 2000), saved);
    assert.deepEqual(withPendingAttendance([], 3000), [], 'the mark is forgotten once the listener agreed');
});

test('a present mark hides the saved record until it is gone', () => {
    clearAllPendingAttendance();
    const saved = [{ id: 'a', studentId: 's1', date: today }, { id: 'b', studentId: 's2', date: today }];
    const token = markAttendancePending('s1', { absent: false, date: today });
    assert.deepEqual(withPendingAttendance(saved).map((r) => r.id), ['b']);
    confirmAttendancePending('s1', token, 0);
    assert.deepEqual(withPendingAttendance([saved[1]], 10).map((r) => r.id), ['b']);
    assert.deepEqual(withPendingAttendance(saved, 20).map((r) => r.id), ['a', 'b'], 'listener agreed earlier: pending gone');
});

test('a failed save turns the cloud back; an older token never clears a newer mark', () => {
    clearAllPendingAttendance();
    const first = markAttendancePending('s1', { absent: true, date: today });
    const second = markAttendancePending('s1', { absent: false, date: today });
    assert.equal(settleAttendancePending('s1', first), false);
    assert.equal(withPendingAttendance([{ id: 'a', studentId: 's1', date: today }]).length, 0);
    assert.equal(settleAttendancePending('s1', second), true);
    assert.equal(withPendingAttendance([]).length, 0);
});

test('a saved mark the listener never confirms is dropped after the grace period', () => {
    clearAllPendingAttendance();
    const token = markAttendancePending('s1', { absent: true, date: today });
    confirmAttendancePending('s1', token, 0);
    assert.equal(withPendingAttendance([], 16000).length, 0);
});

test('absentIdsOn lists heroes away on that date, pending marks included', () => {
    clearAllPendingAttendance();
    const records = [
        { studentId: 's1', date: '2026-11-20' },
        { studentId: 's2', date: '2026-11-19' },
        { studentId: 's3', date: '2026-11-20', status: 'present' }
    ];
    markAttendancePending('s4', { absent: true, date: '2026-11-20' });
    const ids = absentIdsOn(records, '2026-11-20');
    assert.deepEqual([...ids].sort(), ['s1', 's4']);
    clearAllPendingAttendance();
});
});

describe('Attendance register', () => {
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
});

describe('Lesson changes', () => {
// The real case: a Mon/Thu class misses Monday 23 Nov 2026 and makes it up on Wednesday 25 Nov.
const cls = { id: 'c1', name: 'Bunnies', scheduleDays: ['1', '4'], timeStart: '17:00', timeEnd: '18:00' };
const other = { id: 'c2', name: 'Owls', scheduleDays: ['3'], timeStart: '17:00', timeEnd: '18:00' };
const missed = { id: 'o1', classId: 'c1', date: '23-11-2026', type: 'cancelled', reason: 'teacher' };
const makeup = { id: 'o2', classId: 'c1', date: '25-11-2026', type: 'one-time', makeupFor: '23-11-2026', timeStart: '18:30', timeEnd: '19:30' };
const overrides = [missed, makeup];

test('a lesson that did not happen and its make-up describe each other', () => {
    const off = describeLessonChange('c1', '23-11-2026', overrides);
    assert.equal(off.kind, 'cancelled');
    assert.equal(off.reason, 'teacher');
    assert.equal(off.makeupDate, '25-11-2026');
    const on = describeLessonChange('c1', '25-11-2026', overrides);
    assert.equal(on.kind, 'makeup');
    assert.equal(on.makeupFor, '23-11-2026');
    assert.equal(describeLessonChange('c1', '26-11-2026', overrides), null);
    assert.equal(findMakeupFor('c1', '23-11-2026', overrides).id, 'o2');
});

test('a make-up whose lesson was restored is just an extra lesson', () => {
    assert.equal(describeLessonChange('c1', '25-11-2026', [makeup]).kind, 'extra');
});

test('an older cancellation without a reason still reads as cancelled', () => {
    const old = describeLessonChange('c1', '23-11-2026', [{ classId: 'c1', date: '23-11-2026', type: 'cancelled' }]);
    assert.equal(old.kind, 'cancelled');
    assert.equal(old.reason, null);
});

test('lessons waiting for a make-up: newest first, school closures and made-up ones left out', () => {
    const today = new Date(2026, 10, 25);
    const list = [
        { classId: 'c1', date: '16-11-2026', type: 'cancelled', reason: 'class' },
        { classId: 'c1', date: '19-11-2026', type: 'cancelled', reason: 'school' },
        missed,
        { classId: 'c1', date: '30-11-2026', type: 'cancelled', reason: 'teacher' },
    ];
    assert.deepEqual(lessonsAwaitingMakeup('c1', list, today).map((o) => o.date), ['30-11-2026', '23-11-2026', '16-11-2026']);
    assert.deepEqual(lessonsAwaitingMakeup('c1', [...list, makeup], today).map((o) => o.date), ['30-11-2026', '16-11-2026']);
});

test('the make-up day is a real lesson day at its own time; the missed day is not', () => {
    assert.equal(doesClassMeetOnDate('c1', '23-11-2026', [cls], overrides, [], {}), false);
    assert.equal(doesClassMeetOnDate('c1', '25-11-2026', [cls], overrides, [], {}), true);
    const wed = getClassesOnDay('25-11-2026', [cls, other], overrides, {});
    const bunnies = wed.find((c) => c.id === 'c1');
    assert.equal(bunnies.timeStart, '18:30');
    assert.equal(bunnies.timeEnd, '19:30');
    assert.equal(bunnies.makeupFor, '23-11-2026');
    // The class itself is untouched.
    assert.equal(cls.timeStart, '17:00');
    assert.equal(getClassesOnDay('23-11-2026', [cls, other], overrides, {}).some((c) => c.id === 'c1'), false);
});

test('previous and next lesson skip the missed day and land on the make-up', () => {
    assert.equal(getNextLessonDate('c1', [cls], overrides, [], {}, new Date(2026, 10, 22)), '25-11-2026');
    assert.equal(getNextLessonDate('c1', [cls], [missed], [], {}, new Date(2026, 10, 22)), '26-11-2026');
});

test('the Team Quest goal: a missed lesson is lost until its make-up gives it back', () => {
    const nov = new Date(2026, 10, 1);
    const base = getMonthlyLessonBalanceForDate(cls, [], [], nov);
    const lost = getMonthlyLessonBalanceForDate(cls, [], [missed], nov);
    const back = getMonthlyLessonBalanceForDate(cls, [], overrides, nov);
    assert.equal(lost.ran, base.ran - 1);
    assert.equal(back.ran, base.ran);
    assert.equal(back.lost, 0);
});

test('the attendance register knows why and when it was made up', () => {
    const off = getClassDayChronicleInsight('c1', '23-11-2026', [cls], overrides, [], {});
    assert.deepEqual(off, { kind: 'class_cancelled', reason: 'teacher', makeupDate: '25-11-2026' });
    const on = getClassDayChronicleInsight('c1', '25-11-2026', [cls], overrides, [], {});
    assert.equal(on.kind, 'lesson');
    assert.equal(on.makeupFor, '23-11-2026');
});

test('families get dates only, nearest first', () => {
    const out = familyLessonChangesFrom([...overrides, { classId: 'c1', date: '01-01-2027', type: 'cancelled', reason: 'teacher', note: 'private' }], new Date(2026, 10, 24));
    assert.deepEqual(out, [
        { date: '2026-11-23', kind: 'cancelled', reason: 'teacher', makeupDate: '2026-11-25' },
        { date: '2026-11-25', kind: 'makeup', makeupFor: '2026-11-23', timeStart: '18:30' },
    ]);
    assert.ok(!JSON.stringify(out).includes('private'));
});

test('labels and date forms', () => {
    assert.equal(lessonDayLabel('23-11-2026'), 'Mon 23 Nov');
    assert.equal(lessonDayLabel('23-11-2026', 'el'), 'Δευτέρα 23 Νοε');
    assert.equal(dmyToIso('25-11-2026'), '2026-11-25');
    assert.equal(isoToDmy('2026-11-25'), '25-11-2026');
});

test('previous lesson from a make-up today skips the missed Monday', () => {
    // getPreviousLessonDate reads "today"; just check it never returns the cancelled day.
    const prev = getPreviousLessonDate('c1', [cls], overrides, [], {});
    assert.notEqual(prev, '23-11-2026');
});

// A lesson missed at the end of one month and made up in the next.

test('a make-up in another month: each month counts the lessons it really holds', () => {
    const dec = new Date(2026, 11, 1);
    const nov = new Date(2026, 10, 1);
    const missedNov = { classId: 'c1', date: '30-11-2026', type: 'cancelled', reason: 'teacher' };
    const makeupDec = { classId: 'c1', date: '02-12-2026', type: 'one-time', makeupFor: '30-11-2026' };
    const baseNov = getMonthlyLessonBalanceForDate(cls, [], [], nov);
    const baseDec = getMonthlyLessonBalanceForDate(cls, [], [], dec);
    const novAfter = getMonthlyLessonBalanceForDate(cls, [], [missedNov, makeupDec], nov);
    const decAfter = getMonthlyLessonBalanceForDate(cls, [], [missedNov, makeupDec], dec);
    assert.equal(novAfter.ran, baseNov.ran - 1);
    assert.equal(decAfter.ran, baseDec.ran + 1);
    // November's goal gets smaller, December's bigger (fair goals from December).
    assert.ok(getMonthlyGoalModifierForDate(cls, [], [missedNov], nov) < getMonthlyGoalModifierForDate(cls, [], [], nov));
    assert.ok(getMonthlyGoalModifierForDate(cls, [], [missedNov, makeupDec], dec) > getMonthlyGoalModifierForDate(cls, [], [], dec));
    assert.equal(crossesMonth('30-11-2026', '02-12-2026'), true);
    assert.equal(crossesMonth('23-11-2026', '25-11-2026'), false);
    assert.equal(monthKeyOfDmy('02-12-2026'), '2026-12');
    assert.equal(lessonShortLabel('30-11-2026', '02-12-2026'), 'Mon 30 Nov');
    assert.equal(lessonShortLabel('25-11-2026', '23-11-2026'), 'Wed 25');
});

test('a make-up beside the class own running lesson is a second lesson that day', () => {
    const nov = new Date(2026, 10, 1);
    const double = { classId: 'c1', date: '26-11-2026', type: 'one-time', makeupFor: '23-11-2026', timeStart: '19:00' };
    const base = getMonthlyLessonBalanceForDate(cls, [], [], nov);
    assert.equal(getMonthlyLessonBalanceForDate(cls, [], [missed, double], nov).ran, base.ran);
    // An old-style one-time on its own lesson day (no makeupFor) adds nothing, as before.
    assert.equal(getMonthlyLessonBalanceForDate(cls, [], [{ classId: 'c1', date: '26-11-2026', type: 'one-time' }], nov).ran, base.ran);
});

test('the slip can show the goal change before saving', () => {
    const after = overridesAfterLessonChange(overrides, { classId: 'c1', missedDate: '23-11-2026', reason: 'teacher', makeupDate: '02-12-2026' });
    assert.equal(after.filter((o) => o.makeupFor === '23-11-2026').length, 1);
    assert.equal(after.find((o) => o.makeupFor === '23-11-2026').date, '02-12-2026');
    assert.deepEqual(monthsTouchedByLessonChange(overrides, { classId: 'c1', missedDate: '23-11-2026', makeupDate: '02-12-2026' }), ['2026-11', '2026-12']);
});

// Exercise the real slip preview/save entry points with an in-memory batch.
function slipWorld(initial) {
    const rows = new Map(initial.map(o => [o.id, { ...o }]));
    const otherClass = { ...other, id: 'outside' };
    const tables = { allSchoolClasses: [cls, otherClass], allStudents: [{ classId: cls.id }], currentUserId: 'owner',
        allAttendanceRecords: [{ classId: cls.id, id: 'mine', date: makeup.date, markedBy: { uid: 'owner' } },
            { classId: cls.id, id: 'not-mine', date: makeup.date, markedBy: { uid: 'someone' } }],
        allQuestAssignments: [{ id: 'test-on-wed', classId: cls.id, createdBy: { uid: 'owner' }, testData: { title: 'Unit 3', date: '2026-11-25' } }] };
    const written = [], deleted = [];
    let commits = 0, ids = 0;
    const state = { get: k => k === 'allScheduleOverrides' ? [...rows.values()] : tables[k],
        getActiveSchoolYearKey: () => '2026', setAllQuestAssignments: v => { tables.allQuestAssignments = v; } };
    const deps = { ...lessonRules, ...utils, moveTestInHistory, state, db: {}, PUBLIC_DATA_PATH: 'fixture',
        withSchoolYear: v => v, serverTimestamp: () => 1, showToast() {}, collection: (_, p) => p,
        doc: (a, path, id) => ({ path: path || a, id: id || 'new-' + (++ids) }),
        writeBatch: () => ({ set: (ref, data) => written.push({ ...ref, data }), delete: ref => deleted.push(ref),
            commit: async () => { commits++;
                for (const ref of deleted) if (ref.path.endsWith('/schedule_overrides')) rows.delete(ref.id);
                for (const ref of written) if (ref.path.endsWith('/schedule_overrides')) rows.set(ref.id, { ...ref.data, id: ref.id });
            } }) };
    const src = readFileSync(new URL('../db/actions/lessonChanges.js', import.meta.url), 'utf8');
    const api = Function(...Object.keys(deps), src.replace(/^import .*?;$/gm, '').replace(/^export /gm, '') +
        '\nreturn { previewLessonChange, saveLessonChange };')(...Object.values(deps));
    return { ...api, rows, deleted, written, tables, get commits() { return commits; } };
}

test('select the make-up as missed: the original keeps exactly one replacement, including across months', async () => {
    for (const to of ['27-11-2026', '02-12-2026']) {
        const original = { ...missed, note: 'original reason', createdBy: { uid: 'someone' } };
        const unrelated = { ...makeup, id: 'other-class', classId: 'outside' };
        const w = slipWorld([original, { ...makeup, createdBy: { uid: 'owner' } }, unrelated]);
        const input = { classId: cls.id, missedDate: makeup.date, makeup: { date: to, timeStart: '18:30' } };
        const preview = w.previewLessonChange(input);
        assert.equal(preview.test.id, 'test-on-wed');
        await w.saveLessonChange(input);
        const after = [...w.rows.values()];
        assert.equal(w.commits, 1);
        assert.deepEqual(w.rows.get(missed.id), original);
        assert.deepEqual(w.rows.get(unrelated.id), unrelated);
        assert.equal(describeLessonChange(cls.id, makeup.date, after), null);
        assert.equal(describeLessonChange(cls.id, missed.date, after).makeupDate, to);
        assert.equal(describeLessonChange(cls.id, to, after).makeupFor, missed.date);
        assert.equal(after.filter(o => o.classId === cls.id && o.makeupFor === missed.date).length, 1);
        assert.deepEqual(w.deleted.filter(o => o.path.endsWith('/attendance')).map(o => o.id), ['mine']);
        assert.deepEqual(w.tables.allQuestAssignments.map(o => o.testData.date), [dmyToIso(to)]);
        assert.deepEqual(preview.goals.map(g => g.monthKey), to === '02-12-2026' ? ['2026-11', '2026-12'] : ['2026-11']);
        for (const g of preview.goals) {
            const m = new Date(g.monthKey + '-01T12:00:00');
            assert.equal(g.lessonsAfter, getMonthlyLessonBalanceForDate(cls, [], after, m).ran);
        }
        assert.equal(familyLessons.familyLessonChangesFrom(after.filter(o => o.classId === cls.id), new Date(2026, 10, 23))
            .find(o => o.date === dmyToIso(missed.date)).makeupDate, dmyToIso(to));
    }
});

test('moving an existing make-up rejects a foreign booking, self-link, or occupied day before writing', async () => {
    const day = '27-11-2026';
    for (const [source, dest, target] of [
        [{ ...makeup, createdBy: { uid: 'someone' } }, [], day],
        [makeup, [], missed.date],
        [makeup, [{ id: 'occupied', classId: cls.id, date: day, type: 'one-time' }], day],
        [makeup, [{ id: 'closed', classId: cls.id, date: day, type: 'cancelled', createdBy: { uid: 'someone' } }], day],
    ]) {
        const w = slipWorld([missed, source, ...dest]);
        await assert.rejects(w.saveLessonChange({ classId: cls.id, missedDate: makeup.date, makeup: { date: target } }));
        assert.equal(w.commits, 0); assert.equal(w.written.length + w.deleted.length, 0);
    }
});

const { familyLessonChangesFrom } = familyLessons;

test('a lesson is ahead until its own start time, then it can be one that did not happen', () => {
    const now = new Date(2026, 10, 23, 16, 0);
    assert.equal(isLessonAhead('24-11-2026', '17:00', now), true);
    assert.equal(isLessonAhead('22-11-2026', '17:00', now), false);
    assert.equal(isLessonAhead('23-11-2026', '17:00', now), true);
    assert.equal(isLessonAhead('23-11-2026', '16:00', now), false);
    // Today with no known time: it is today's lesson, not a coming one.
    assert.equal(isLessonAhead('23-11-2026', '', now), false);
    assert.equal(isLessonAhead('', '17:00', now), false);
});

test('every reason has its own words for a lesson still to come', () => {
    Object.values(LESSON_CHANGE_REASONS).forEach((r) => {
        assert.ok(r.aheadLabel && r.aheadHint);
        assert.notEqual(r.aheadLabel, r.label);
    });
});
});

describe('Class schedule selection', () => {
async function loadModule() {
  return import('../utils.js');
}

test('findCurrentLessonClass matches unpadded lesson times', async () => {
  const { findCurrentLessonClass, isClassWindowActiveAt } = await loadModule();
  const now = new Date('2026-05-14T09:15:00');
  const classes = [
    { id: 'alpha', timeStart: '9:00', timeEnd: '10:00' },
    { id: 'beta', timeStart: '10:30', timeEnd: '11:30' },
  ];

  assert.equal(isClassWindowActiveAt('9:00', '10:00', now), true);
  assert.equal(findCurrentLessonClass(classes, now)?.id, 'alpha');
});

test('findCurrentLessonClass accepts flexible legacy time formats', async () => {
  const { findCurrentLessonClass, isClassWindowActiveAt } = await loadModule();
  const now = new Date('2026-05-14T09:15:00');
  const classes = [
    { id: 'dot', timeStart: '9.5', timeEnd: '10.0' },
    { id: 'seconds', timeStart: '09:00:00', timeEnd: '10:00:00' },
    { id: 'ampm', timeStart: '9:00am', timeEnd: '10:00am' },
  ];

  assert.equal(isClassWindowActiveAt('9.5', '10.0', now), true);
  assert.equal(isClassWindowActiveAt('09:00:00', '10:00:00', now), true);
  assert.equal(isClassWindowActiveAt('9:00am', '10:00am', now), true);
  assert.equal(findCurrentLessonClass(classes, now)?.id, 'dot');
});

test('follow schedule returns General when no lesson is in session', async () => {
  const { resolveFollowScheduleClassId } = await loadModule();
  assert.equal(resolveFollowScheduleClassId(true, null, 'pinned-class'), null);
  assert.equal(resolveFollowScheduleClassId(true, undefined, 'pinned-class'), null);
});

test('follow schedule switches to the class in session', async () => {
  const { resolveFollowScheduleClassId } = await loadModule();
  assert.equal(resolveFollowScheduleClassId(true, { id: 'alpha' }, 'pinned-class'), 'alpha');
  assert.equal(resolveFollowScheduleClassId(true, { id: 'alpha' }, 'alpha'), 'alpha');
});

test('a pinned class stays selected when follow schedule is off', async () => {
  const { resolveFollowScheduleClassId } = await loadModule();
  assert.equal(resolveFollowScheduleClassId(false, null, 'pinned-class'), 'pinned-class');
  assert.equal(resolveFollowScheduleClassId(false, { id: 'alpha' }, 'pinned-class'), 'pinned-class');
});

test('a finished lesson stays selected for 15 minutes, then General', async () => {
  const { findLessonClassWithGrace, resolveFollowScheduleClassId } = await loadModule();
  const classes = [{ id: 'alpha', timeStart: '9:00', timeEnd: '9:45' }];
  const at = (h, m) => { const d = new Date(2026, 9, 1, h, m); return d; };
  assert.equal(findLessonClassWithGrace(classes, at(9, 45))?.id, 'alpha');
  assert.equal(findLessonClassWithGrace(classes, at(9, 50))?.id, 'alpha');
  assert.equal(findLessonClassWithGrace(classes, at(10, 0))?.id, 'alpha');
  assert.equal(findLessonClassWithGrace(classes, at(10, 1)), null);
  assert.equal(resolveFollowScheduleClassId(true, findLessonClassWithGrace(classes, at(10, 1)), 'alpha'), null);
});

test('a lesson starting during the grace window takes over at once', async () => {
  const { findLessonClassWithGrace } = await loadModule();
  const classes = [
    { id: 'alpha', timeStart: '9:00', timeEnd: '9:45' },
    { id: 'beta', timeStart: '9:50', timeEnd: '10:35' },
  ];
  assert.equal(findLessonClassWithGrace(classes, new Date(2026, 9, 1, 9, 48))?.id, 'alpha');
  assert.equal(findLessonClassWithGrace(classes, new Date(2026, 9, 1, 9, 50))?.id, 'beta');
});
});

describe('Stabilize lesson window', () => {
const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const cls = { id: 'a', scheduleDays: ['1', '5'], timeStart: '16:00', timeEnd: '18:00' };
const lesson = (day, hour = 17, opt = {}) => quizLessonWindow('a', { classes: [cls], now: new Date(2027, 0, day, hour), ...opt });
const closed = { first: false, within: false }, open = { first: true, within: true };
const cancel = (date, id = 'a') => ({ type: 'cancelled', classId: id, date });

test('quiz uses the first actual lesson; a second regular lesson never becomes the first', () => {
    setSchoolCalendarSource([], { now: new Date(2027, 0, 1) });
    assert.deepEqual(lesson(11), open);
    assert.deepEqual(lesson(11, 17, { classes: [{ ...cls, scheduleDays: [1, 5] }] }), open);
    assert.deepEqual(lesson(15), { first: false, within: true });
    assert.deepEqual(lesson(11, 12), { first: true, within: false });
    assert.deepEqual(lesson(4), closed); // school Christmas closure
    assert.deepEqual(lesson(8), open);
    assert.deepEqual(lesson(11, 17, { overrides: [cancel('11-01-2027')] }), closed);
    assert.deepEqual(lesson(15, 17, { overrides: [cancel('11-01-2027')] }), open);
    assert.deepEqual(lesson(15, 17, { overrides: [cancel('11-01-2027', 'b')] }), { first: false, within: true });
    assert.deepEqual(lesson(15, 17, { endDates: { a: '14-01-2027' } }), closed);
});

test('one-off weekend lesson uses its own hours; cancellation wins and undocumented hours retain legacy policy', () => {
    const overrides = [cancel('11-01-2027'), cancel('15-01-2027'), { type: 'one-time', date: '16-01-2027', classId: 'a', timeStart: '19:00', timeEnd: '20:00' }];
    assert.deepEqual(lesson(16, 17, { overrides }), { first: true, within: false });
    assert.deepEqual(lesson(16, 19, { overrides }), open);
    assert.deepEqual(lesson(16, 20, { overrides }), open);
    assert.deepEqual(lesson(16, 21, { overrides }), { first: true, within: false });
    assert.deepEqual(lesson(16, 19, { overrides: [...overrides, cancel('16-01-2027')] }), closed);
    assert.deepEqual(lesson(11, 12, { classes: [{ ...cls, timeStart: '' }] }), open);
});

function bind(source, deps, names) {
    return Function(...Object.keys(deps), source.replace(/^export /gm, '') + '\nreturn { ' + names + ' };')(...Object.values(deps));
}
test('Saturday live reads, attempts and completion use this quiz, while weekend teacher preparation reads next week', async () => {
    const guild = read('features/guildScoring.js');
    const keys = bind(guild.slice(guild.indexOf('export function getISOWeekKey'), guild.indexOf('function _getStudent')), {}, 'getISOWeekKey,getTargetWeekKey');
    const saturday = new Date(2027, 0, 16, 20);
    const live = keys.getISOWeekKey(saturday), prep = keys.getTargetWeekKey(saturday);
    assert.equal(live, '2027-W02'); assert.equal(prep, '2027-W03');
    const src = read('db/actions/quizOfTheWeek.js');
    const defs = src.slice(src.indexOf('function weekKey()'), src.indexOf('export async function saveQuizCurriculum')) +
        src.slice(src.indexOf('export async function markQuizCompleted'), src.indexOf('export async function deleteQuizForClass')) +
        src.slice(src.indexOf('export async function logQuizAttempt'), src.indexOf('export async function getQuizAttempts'));
    const writes = [], reads = [];
    const api = bind(defs, { getTargetWeekKey: () => prep, getISOWeekKey: () => live, db: null, PUBLIC_DATA_PATH: 'sandbox',
        doc: (...parts) => parts.filter(Boolean).join('/'), collection: (_, p) => p, getDoc: async (id) => { reads.push(id); return { exists: () => true, id, data: () => ({}) }; },
        setDoc: async (id, fields) => writes.push({ id, fields }), serverTimestamp: () => 1, state: { get: () => 'teacher' } },
    'getQuizForClass,getPlayableQuizForClass,logQuizAttempt,markQuizCompleted');
    await api.getQuizForClass('a'); await api.getPlayableQuizForClass('a');
    assert.deepEqual(reads, ['sandbox/quiz_of_the_week/a_' + prep, 'sandbox/quiz_of_the_week/a_' + live]);
    await api.logQuizAttempt('a', { studentId: 'hero' }, live); await api.markQuizCompleted('a', {}, live);
    assert.equal(writes[0].fields.weekKey, live); assert.equal(writes[0].id, reads[1] + '/attempts'); assert.equal(writes[1].id, reads[1]);
});

test('Great Rescue actual view waits for the overridden end, and settles at the previous lesson if the last one is cancelled', () => {
    const src = read('features/rescue/rescue.js');
    const overrides = [{ type: 'one-time', classId: 'a', date: '12-03-2027', timeEnd: '20:00' }];
    const state = { get: (name) => name === 'allScheduleOverrides' ? overrides : undefined };
    const { buildRescueView } = bind(src.slice(src.indexOf('export function buildRescueView'), src.indexOf('export function getRescueView')),
        { ...dates, ...core, state, utils, records: new Map(), currentSession: () => ({}), schoolClasses: () => [cls],
            heroCounts: () => ({ a: 2 }), isMine: () => true, wasPlayed: () => false, rescueOptions: () => ({}) }, 'buildRescueView');
    const rescue = dates.rescueWindow('carnival', 2026);
    const view = (day, hour) => buildRescueView(rescue, new Date(2027, 2, day, hour), {});
    assert.equal(view(12, 19).over, false); assert.equal(view(12, 20).over, true);
    assert.equal(view(12, 19).endsAt.getHours(), 20);
    overrides.push(cancel('12-03-2027'));
    assert.equal(view(9, 12).over, true); assert.equal(view(8, 17).over, false);
    assert.deepEqual(view(9, 12).rows[0].lessons, ['2027-03-08']);
});
});

describe('Mobile home timeline', () => {
const load = () => import('../mobile/homeTimeline.mjs');
const at = (hh, mm) => new Date(2026, 8, 28, hh, mm);

test('a lesson under way is "now" with the minutes left and how far it has run', async () => {
  const { describeLessonTimeline } = await load();
  const rows = describeLessonTimeline([
    { id: 'b', timeStart: '18:00', timeEnd: '19:15' },
    { id: 'a', timeStart: '09:40', timeEnd: '10:40' },
  ], at(10, 5));
  assert.deepEqual(rows.map((r) => r.cls.id), ['a', 'b']);
  assert.equal(rows[0].status, 'now');
  assert.equal(rows[0].label, '35 min left');
  assert.ok(Math.abs(rows[0].progress - 25 / 60) < 1e-9);
  // While a lesson runs, nothing else is flagged "next".
  assert.equal(rows[1].next, false);
  assert.equal(rows[1].label, '');
});

test('between lessons the first later one is next, with a countdown; earlier ones are done', async () => {
  const { describeLessonTimeline } = await load();
  const rows = describeLessonTimeline([
    { id: 'a', timeStart: '09:40', timeEnd: '10:40' },
    { id: 'b', timeStart: '18:00', timeEnd: '19:15' },
    { id: 'c', timeStart: '19:30', timeEnd: '20:30' },
  ], at(16, 45));
  assert.deepEqual(rows.map((r) => r.status), ['past', 'later', 'later']);
  assert.equal(rows[0].label, 'Done');
  assert.equal(rows[1].next, true);
  assert.equal(rows[1].label, 'in 1 h 15');
  assert.equal(rows[2].next, false);
});

test('missing or broken times sort last and never claim to be on now', async () => {
  const { describeLessonTimeline, clockMinutes, formatSpan } = await load();
  const rows = describeLessonTimeline([{ id: 'x', timeStart: 'TBD' }, { id: 'y', timeStart: '9:00' }], at(9, 30));
  assert.deepEqual(rows.map((r) => r.cls.id), ['y', 'x']);
  assert.equal(rows[0].status, 'now'); // no end time: an hour long
  assert.equal(rows[1].status, 'later');
  assert.equal(clockMinutes('25:00'), null);
  assert.equal(formatSpan(120), '2 h');
});
});

describe('A day without lessons', () => {
const wednesday = new Date('2026-03-11T12:00:00');
const saturday = new Date('2026-03-14T12:00:00');
const scheduledClass = {
  id: 'c1',
  status: 'active',
  scheduleDays: ['3'] // Wednesday
};
const sealed = resolveScheduleEmptyState({
  date: wednesday,
  schoolYearState: { rolloverStatus: 'september_setup', activeYearKey: '2026-2027' },
  allSchoolClasses: [scheduledClass]
});
const summer = resolveScheduleEmptyState({
  date: wednesday,
  schoolYearState: { rolloverStatus: 'active', activeYearKey: '2025-2026' },
  allSchoolClasses: [{ id: 'c3', status: 'active', scheduleDays: [] }]
});
const holiday = resolveScheduleEmptyState({
  date: wednesday,
  schoolYearState: { rolloverStatus: 'active' },
  allSchoolClasses: [scheduledClass],
  schoolHolidayRanges: [{ start: '2026-03-11', end: '2026-03-11', name: 'National Day' }]
});
const weekend = resolveScheduleEmptyState({
  date: saturday,
  schoolYearState: { rolloverStatus: 'active' },
  allSchoolClasses: [scheduledClass]
});
const camp = resolveScheduleEmptyState({
  date: new Date('2026-03-12T12:00:00'), // Thursday — no Wed class meets
  schoolYearState: { rolloverStatus: 'active' },
  allSchoolClasses: [scheduledClass]
});
const christmas = resolveScheduleEmptyState({
  date: wednesday,
  schoolYearState: { rolloverStatus: 'active' },
  allSchoolClasses: [scheduledClass],
  schoolHolidayRanges: [{ start: '2026-03-09', end: '2026-03-13', type: 'christmas' }]
});
const easter = resolveScheduleEmptyState({
  date: wednesday,
  schoolYearState: { rolloverStatus: 'active' },
  allSchoolClasses: [scheduledClass],
  schoolHolidayRanges: [{ start: '2026-03-11', end: '2026-03-11', type: 'easter' }]
});
const campHtml = buildScheduleEmptySceneHtml(camp);

test('the year waits to be opened until the Secretary opens it', () => {
  assert.equal(isSchoolYearAwaitingOpen({ rolloverStatus: 'september_setup' }), true);
  assert.equal(isSchoolYearAwaitingOpen({ rolloverStatus: 'active' }), false);
  assert.equal(isSchoolYearAwaitingOpen({
    rolloverStatus: 'preparing',
    lastClosedYearKey: '2025-2026'
  }), true);
  assert.equal(isSchoolYearAwaitingOpen({
    rolloverStatus: 'preparing',
    lastClosedYearKey: '2025-2026',
    openedAt: '2026-09-01'
  }), false);
  assert.equal(isSchoolYearAwaitingOpen({ rolloverStatus: 'preparing' }), false);
});

test('a day is free for the whole school only when no active class meets', () => {
  assert.equal(hasSchoolWideLessonGap({
    date: wednesday,
    allSchoolClasses: [scheduledClass],
    allScheduleOverrides: [],
    schoolHolidayRanges: [],
    classEndDates: {}
  }), false);
  assert.equal(hasSchoolWideLessonGap({
    date: wednesday,
    allSchoolClasses: [{ id: 'c2', status: 'archived', scheduleDays: ['3'] }],
    allScheduleOverrides: [],
    schoolHolidayRanges: [],
    classEndDates: {}
  }), true);
  assert.equal(hasSchoolWideLessonGap({
    date: wednesday,
    allSchoolClasses: [],
    allScheduleOverrides: [],
    schoolHolidayRanges: [],
    classEndDates: {}
  }), true);
});

test('the weekend card dresses for the month', async () => {
  const { buildWeekendState, WEEKEND_LOOKS } = await import('../utils/scheduleEmptyState.js');
  const { WEEKEND_LOOK_KEYS } = await import('../utils/scheduleEmptyScene.js');
  assert.equal(WEEKEND_LOOKS.length, 12);
  assert.deepEqual(WEEKEND_LOOKS.map((l) => l.look), WEEKEND_LOOK_KEYS);
  const nov = buildWeekendState(new Date(2026, 10, 1));
  assert.equal(nov.look, 'nov');
  assert.equal(nov.title, 'Weekend Break');
  assert.equal(nov.scene, 'weekend');
  const novHtml = buildScheduleEmptySceneHtml(nov);
  assert.match(novHtml, /rest-scene--wk-nov/);
  assert.doesNotMatch(novHtml, /rs-umbrella/);
  assert.match(buildScheduleEmptySceneHtml(buildWeekendState(new Date(2027, 6, 3))), /rs-umbrella/);
  assert.match(buildScheduleEmptySceneHtml({ ...nov, look: 'bogus' }), /rest-scene--wk-jul/);
  const satNov = resolveScheduleEmptyState({ date: new Date(2026, 10, 7), allSchoolClasses: [{ id: 'a', scheduleDays: ['1'] }] });
  assert.equal(satNov.look, 'nov');
});

test('the scene is drawn with its next lesson, safely, and a strange kind falls back to the camp', () => {
  assert.match(campHtml, /rest-scene--camp/);
  assert.match(campHtml, /Heroes&#39; Camp/);
  assert.match(campHtml, /rs-fire/);
  assert.match(campHtml, /Next quest/);
  assert.doesNotMatch(campHtml, /rest-scene--compact/);
  assert.match(buildScheduleEmptySceneHtml(camp, { compact: true }), /rest-scene--compact/);
  assert.doesNotMatch(buildScheduleEmptySceneHtml(sealed), /rest-scene__next/);
  assert.match(buildScheduleEmptySceneHtml({ ...holiday, title: '<b>Fête</b>' }), /&lt;b&gt;Fête&lt;\/b&gt;/);
  assert.match(buildScheduleEmptySceneHtml({ kind: 'mystery' }), /rest-scene--camp/);
});

test('the next lesson is found and named in words', () => {
  assert.equal(findNextLessonDate({ date: wednesday, allSchoolClasses: [] }), null);
  assert.equal(findNextLessonDate({ date: wednesday, allSchoolClasses: [scheduledClass], maxDays: 3 }), null);
  assert.equal(formatNextLessonLabel({ date: '2026-03-12', inDays: 1 }), 'Tomorrow');
  assert.equal(formatNextLessonLabel({ date: '2026-03-16', inDays: 2 }), 'Monday');
  assert.equal(formatNextLessonLabel({ date: '2026-03-18', inDays: 7 }), 'Wed 18 Mar');
  assert.equal(formatNextLessonLabel(null), '');
});

test('each kind of free day is recognised, with its scene and the next lesson', () => {
  assert.equal(sealed.kind, 'year_closed');
  assert.match(sealed.title, /Sealed/i);
  assert.equal(summer.kind, 'summer_break');
  assert.equal(holiday.kind, 'holiday');
  assert.equal(holiday.title, 'National Day');
  assert.equal(weekend.kind, 'weekend');
  assert.equal(camp.kind, 'heroes_camp');
  assert.equal(camp.scene, 'camp');
  assert.deepEqual(camp.nextLesson, { date: '2026-03-18', inDays: 6 });
  assert.equal(weekend.scene, 'weekend');
  assert.deepEqual(weekend.nextLesson, { date: '2026-03-18', inDays: 4 });
  assert.equal(sealed.scene, 'sealed');
  assert.equal(sealed.nextLesson, undefined);
  assert.equal(holiday.scene, 'holiday');
  assert.equal(christmas.scene, 'winter');
  assert.deepEqual(christmas.nextLesson, { date: '2026-03-18', inDays: 7 });
  assert.equal(easter.scene, 'spring');
});
});
