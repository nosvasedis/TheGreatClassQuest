import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { quizLessonWindow } from '../features/quizLessonWindow.mjs';
import { setSchoolCalendarSource } from '../utils/schoolCalendar.mjs';
import * as utils from '../utils.js';
import * as core from '../features/rescue/rescueCore.mjs';
import * as dates from '../features/rescue/rescueDates.mjs';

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
