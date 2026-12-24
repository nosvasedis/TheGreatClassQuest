import test from 'node:test';
import assert from 'node:assert/strict';
import { classDay, classDayLine, classDayShort, goodNightLine, lessonForMoment, oathTime, oathTimeLabel, planOathTime } from '../features/oathCalendar.mjs';
import { createOathDraft } from '../features/emberOathCore.mjs';
import { buildSchoolCalendar, findClosureRange, weekdayOfIso, addDaysIso } from '../utils/schoolCalendar.mjs';

const { ranges } = buildSchoolCalendar([], { now: new Date(2026, 11, 1) });
/** A class on the real Greek calendar of 2026-2027. weekdays: 0 Sunday to 6 Saturday. */
function calendar(weekdays, { cancelled = [], extra = [], lastDay = '2027-06-18' } = {}) {
    const scheduled = (iso) => weekdays.includes(weekdayOfIso(iso));
    const closure = (iso) => findClosureRange(iso, ranges);
    return { perWeek: weekdays.length, scheduled, closure,
        meets: (iso) => !cancelled.includes(iso) && (extra.includes(iso) || (scheduled(iso) && !closure(iso) && iso <= lastDay)) };
}
/** A promise exactly as it is stored: its due date is still start + whole weeks. */
const oath = (startDate, weeks = 2, count = weeks === 1 ? 2 : 3) => ({ startDate, dueDate: addDaysIso(startDate, weeks * 7), target: { count }, status: 'active' });
const WED_FRI = [3, 5];

test('Christmas: a promise made on 16 December waits for January and never looks late', () => {
    const cal = calendar(WED_FRI), promise = oath('2026-12-16');
    const time = oathTime(promise, '2026-12-16', cal);
    // 18 and 23 December, then 8 and 13 January.
    assert.equal(time.until, '2027-01-13');
    assert.equal(time.left, 5, 'today and four more');
    const during = classDay('2027-01-02', cal);
    assert.equal(during.kind, 'resting');
    assert.equal(classDayLine(during), 'Resting for the Christmas holidays, back on Friday 8 January.');
    const inBreak = oathTime(promise, '2027-01-02', cal);
    assert.equal(inBreak.over, false);
    assert.equal(oathTimeLabel(inBreak, during), '2 lessons left');
    assert.equal(oathTimeLabel(oathTime(promise, '2027-01-13', cal), classDay('2027-01-13', cal)), 'Last lesson today');
    assert.equal(oathTimeLabel(oathTime(promise, '2027-01-14', cal), classDay('2027-01-14', cal)), 'Its lessons are complete');
});

test('the days around a break say so, once each', () => {
    const cal = calendar(WED_FRI);
    assert.equal(classDay('2026-12-16', cal).kind, 'lesson');
    assert.equal(classDayLine(classDay('2026-12-16', cal)), '');
    assert.equal(classDayLine(classDay('2026-12-23', cal)), 'Last lesson before the Christmas holidays. The embers wait until Friday 8 January.');
    assert.equal(classDayLine(classDay('2027-01-08', cal)), 'Welcome back from the Christmas holidays. Every ember is still warm.');
    assert.equal(classDay('2026-12-17', cal).kind, 'between');
});

test('a promise made the day before a break begins to count after it', () => {
    const cal = calendar(WED_FRI);
    const time = oathTime(oath('2026-12-23', 1), '2026-12-23', cal);
    assert.equal(time.until, '2027-01-13');
    assert.equal(time.left, 3);
});

test('Easter: two weeks of rest move the end by two weeks', () => {
    const cal = calendar([2, 4]); // Orthodox Easter is 2 May 2027: closed 26 April to 9 May
    const time = oathTime(oath('2027-04-22', 1), '2027-04-28', cal);
    assert.equal(time.until, '2027-05-13');
    assert.equal(time.left, 2);
    assert.match(classDayLine(classDay('2027-04-28', cal)), /^Resting for the Easter holidays, back on Tuesday 11 May/);
});

test('a one-day closure takes one lesson, not the promise', () => {
    const cal = calendar(WED_FRI); // 28 October 2026 is a Wednesday
    assert.equal(oathTime(oath('2026-10-23', 1), '2026-10-23', cal).until, '2026-11-04');
    assert.equal(classDayLine(classDay('2026-10-28', cal)), 'Resting for Ohi Day, back on Friday 30 October.');
});

test('a cancelled lesson does not count and its make-up does', () => {
    const cal = calendar(WED_FRI, { cancelled: ['2026-11-11'], extra: ['2026-11-14'] });
    assert.equal(oathTime(oath('2026-11-06', 1), '2026-11-06', cal).until, '2026-11-14', '13 November and the make-up on Saturday 14');
    assert.equal(classDay('2026-11-11', cal).kind, 'cancelled');
    assert.match(classDayLine(classDay('2026-11-11', cal)), /^No lesson today\. The embers wait for Friday 13 November/);
    assert.equal(classDay('2026-11-14', cal).meets, true);
});

test('a class that meets once a week always has lessons enough for its embers', () => {
    const cal = calendar([1]);
    assert.deepEqual(planOathTime({ weeks: 1, embers: 2, date: '2026-11-02' }, cal), { lessons: 2, until: '2026-11-16', short: false });
    assert.equal(planOathTime({ weeks: 2, embers: 3, date: '2026-11-02' }, cal).lessons, 3);
});

test('near the end of the year a new promise asks only for the lessons that are left', () => {
    const cal = calendar(WED_FRI);
    const plan = planOathTime({ weeks: 2, embers: 3, date: '2027-06-16' }, cal);
    assert.deepEqual(plan, { lessons: 1, until: '2027-06-18', short: true });
    const draft = (lessonsOpen) => createOathDraft({ text: 'I help a friend.', weeks: 2 }, { studentId: 's', classId: 'c', teacherId: 't', schoolYearKey: 'y', date: '2027-06-16', lessonsOpen });
    assert.equal(draft(2).target.count, 2);
    assert.equal(draft(0).target.count, 1);
    assert.equal(draft(undefined).target.count, 3);
    assert.equal(classDayLine(classDay('2027-06-18', cal)), 'The last lesson of the year. A good day to keep a promise.');
    assert.equal(classDay('2027-06-25', cal).kind, 'over');
    assert.equal(oathTimeLabel(oathTime(oath('2027-06-16'), '2027-06-17', cal), classDay('2027-06-17', cal)), 'One lesson left');
});

test('on a day without a lesson a check-in belongs to the last lesson, or waits', () => {
    const cal = calendar(WED_FRI), saturday = classDay('2026-12-19', cal);
    assert.equal(lessonForMoment(oath('2026-12-16'), saturday), '2026-12-18');
    assert.equal(lessonForMoment(oath('2026-12-19'), saturday), '', 'made today: nothing to check yet');
    assert.equal(lessonForMoment(oath('2026-12-16'), classDay('2026-12-18', cal)), '2026-12-18');
});

test('a promise with missing dates never breaks a screen', () => {
    assert.equal(oathTimeLabel(oathTime({}, '2026-12-16', calendar(WED_FRI)), null), '');
});

test('the small cards say the same thing in fewer words', () => {
    const cal = calendar(WED_FRI);
    assert.deepEqual(classDayShort(classDay('2026-12-23', cal)), { hearth: 'The last fire before the Christmas holidays', oaths: 'Next lesson Fri 8 Jan' });
    assert.deepEqual(classDayShort(classDay('2026-12-28', cal)), { hearth: '', oaths: 'Resting until Fri 8 Jan' });
    assert.deepEqual(classDayShort(classDay('2026-12-16', cal)), { hearth: '', oaths: '' });
});

test('the Campfire says good night with the next real lesson', () => {
    const cal = calendar(WED_FRI);
    assert.equal(goodNightLine(classDay('2026-12-16', cal)), 'See you on Friday 18 December.');
    assert.equal(goodNightLine(classDay('2026-12-23', cal)), 'Enjoy the Christmas holidays. Our fire waits until Friday 8 January.');
    assert.equal(goodNightLine(classDay('2027-06-18', cal)), 'This was the last fire of the year. Take its warmth with you.');
    assert.equal(goodNightLine(null), '');
});
