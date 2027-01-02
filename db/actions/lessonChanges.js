// /db/actions/lessonChanges.js — a lesson that didn't happen, and its make-up lesson.
// Loaded on demand by the Lesson Change slip (ui/modals/lessonChange.js). Rules in
// features/lessonChangesCore.mjs. Everything is a schedule_overrides doc, so stars, absences,
// homework due dates and the Team Quest goal all follow utils.doesClassMeetOnDate.
import { db, doc, collection, writeBatch, serverTimestamp } from '../../firebase.js';
import * as state from '../../state.js';
import { showToast, showUndoToast } from '../../ui/effects.js';
import { withSchoolYear } from '../../utils/schoolYear.js';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';
import { datesMatch, doesClassMeetOnDate, calculateMonthlyClassGoalForDate, getMonthlyLessonBalanceForDate } from '../../utils.js';
import { makeupOrigin, isLessonAhead, findCancellation, findOneTime, findMakeupFor, dmyToIso, lessonDayLabel, reasonInfo, overridesAfterLessonChange, monthsTouchedByLessonChange } from '../../features/lessonChangesCore.mjs';
import { moveTestInHistory } from '../../features/scheduledTestsCore.mjs';

const overridesPath = () => `${PUBLIC_DATA_PATH}/schedule_overrides`;
const me = () => ({ uid: state.get('currentUserId'), name: state.get('currentTeacherName') });

function overrides() {
    return state.get('allScheduleOverrides') || [];
}

function classEndDates() {
    return state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};
}

/** Would the class have a lesson on this date if nothing were changed by hand? */
export function hasRegularLesson(classId, dmy) {
    const withoutThisDay = overrides().filter((o) => !(o.classId === classId && o.date === dmy));
    return doesClassMeetOnDate(classId, dmy, state.get('allSchoolClasses') || [], withoutThisDay, state.get('schoolHolidayRanges') || [], classEndDates());
}

/** Absence marks this teacher may clear for that class on that day. */
function attendanceOn(classId, dmy) {
    const uid = state.get('currentUserId');
    return (state.get('allAttendanceRecords') || []).filter((r) =>
        r.classId === classId && r.date === dmy && (r.markedBy?.uid === uid || r.createdBy?.uid === uid));
}

/** Star awards already written for that class on that day (they stay; the slip warns). */
export function starLogsOn(classId, dmy) {
    return (state.get('allAwardLogs') || []).filter((l) => l.classId === classId && datesMatch(l.date, dmy));
}

/** The class's Quest Board assignment whose test falls on that day. */
export function testOn(classId, dmy) {
    const uid = state.get('currentUserId');
    return (state.get('allQuestAssignments') || [])
        .filter((a) => a.classId === classId && a.createdBy?.uid === uid && a.testData?.date && datesMatch(a.testData.date, dmy))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))[0] || null;
}

/** The test a change carries along: the missed lesson's, or one set for the make-up day being moved. */
function testToMove(classId, missedDate, makeupDate) {
    if (!missedDate) return null;
    const booked = makeupDate ? findMakeupFor(classId, missedDate, overrides()) : null;
    return testOn(classId, missedDate) || (booked && booked.date !== makeupDate ? testOn(classId, booked.date) : null);
}

/** What saving the slip will touch, for its "What changes" list. */
/**
 * Each month the change touches: its Team Quest goal and lessons now and after saving.
 * Same goal sum as the Team Quest tab (utils.calculateMonthlyClassGoal), for that month.
 */
export function goalShiftForLessonChange({ classId, missedDate = null, reason = 'teacher', makeupDate = null }) {
    const cls = (state.get('allSchoolClasses') || []).find((c) => c.id === classId);
    if (!cls) return [];
    const students = (state.get('allStudents') || []).filter((s) => s.classId === classId).length;
    const ranges = state.get('schoolHolidayRanges') || [];
    const before = overrides();
    const after = overridesAfterLessonChange(before, { classId, missedDate, reason, makeupDate,
        missedHasRegularLesson: Boolean(missedDate && hasRegularLesson(classId, missedDate)) });
    return monthsTouchedByLessonChange(before, { classId, missedDate, makeupDate }).map((key) => {
        const [y, m] = key.split('-').map(Number);
        const month = new Date(y, m - 1, 1);
        return {
            monthKey: key,
            monthName: month.toLocaleDateString('en-GB', { month: 'long' }),
            goalBefore: calculateMonthlyClassGoalForDate(cls, students, ranges, before, month),
            goalAfter: calculateMonthlyClassGoalForDate(cls, students, ranges, after, month),
            lessonsBefore: getMonthlyLessonBalanceForDate(cls, ranges, before, month).ran,
            lessonsAfter: getMonthlyLessonBalanceForDate(cls, ranges, after, month).ran,
        };
    });
}

export function previewLessonChange({ classId, missedDate = null, makeup = null, reason = 'teacher' }) {
    return {
        goals: goalShiftForLessonChange({ classId, missedDate, reason, makeupDate: makeup?.date || null }),
        absences: missedDate ? attendanceOn(classId, missedDate).length : 0,
        stars: missedDate ? starLogsOn(classId, missedDate).length : 0,
        test: testToMove(classId, missedDate, makeup?.date || null),
        missedAlreadyCancelled: missedDate ? Boolean(findCancellation(classId, missedDate, overrides())) : false,
        makeupOnLessonDay: makeup?.date ? hasRegularLesson(classId, makeup.date) && !findCancellation(classId, makeup.date, overrides()) : false,
    };
}

/**
 * Save a lesson that didn't happen and/or its make-up.
 * @param {{ classId: string, missedDate?: string|null, reason?: 'teacher'|'class'|'school',
 *           note?: string, makeup?: { date: string, timeStart?: string, timeEnd?: string }|null,
 *           moveTest?: boolean }} input  (dates DD-MM-YYYY)
 */
export async function saveLessonChange({ classId, missedDate = null, reason = 'teacher', note = '', makeup = null, moveTest = true }) {
    if (!classId) throw new Error('Pick a class first.');
    if (!missedDate && !makeup?.date) throw new Error('Pick the lesson that did not happen, or the make-up day.');
    if (makeup?.date && missedDate && makeup.date === missedDate) throw new Error('The make-up needs another day.');
    const list = overrides();
    const yearKey = state.getActiveSchoolYearKey();
    const batch = writeBatch(db);
    const createdBy = me();
    const origin = makeupOrigin(classId, missedDate, list);
    if (makeup?.date && origin && origin !== missedDate) {
        if (makeup.date === origin) throw new Error('To hold the original lesson instead, restore it first.');
        const old = findOneTime(classId, missedDate, list);
        if (old?.createdBy?.uid && old.createdBy.uid !== createdBy.uid) {
            throw new Error('Only the teacher who booked this make-up can move it.');
        }
        // A manually picked date must not overwrite an unrelated booking or shadow
        // another teacher's cancellation when the original make-up is removed.
        if (findOneTime(classId, makeup.date, list) || list.some((o) => o.classId === classId &&
            o.date === makeup.date && o.type === 'cancelled' && o.createdBy?.uid && o.createdBy.uid !== createdBy.uid)) {
            throw new Error('That day already has a booking or cancellation. Pick another make-up day.');
        }
    }
    const stamp = () => serverTimestamp();
    const removed = new Set();
    // Only your own overrides can be deleted (Firestore rules); another teacher's stays, and a
    // cancellation beside it still wins (utils.doesClassMeetOnDate).
    const drop = (o) => {
        if (!o?.id || removed.has(o.id) || (o.createdBy?.uid && o.createdBy.uid !== createdBy.uid)) return false;
        removed.add(o.id);
        batch.delete(doc(db, overridesPath(), o.id));
        return true;
    };
    let clearedAbsences = 0;
    let movedTest = null;

    if (missedDate) {
        const why = reasonInfo(reason) ? reason : 'teacher';
        const targets = why === 'school'
            // A closed school: every class with a lesson that day (other teachers' too, like the old register button).
            ? (state.get('allSchoolClasses') || []).filter((c) => c.id === classId || hasRegularLesson(c.id, missedDate) || findOneTime(c.id, missedDate, list)).map((c) => c.id)
            : [classId];
        for (const id of targets) {
            const oneTime = findOneTime(id, missedDate, list);
            const existing = findCancellation(id, missedDate, list);
            // An extra (or make-up) lesson that didn't run is simply taken off the calendar.
            if (oneTime) drop(oneTime);
            if (!oneTime || hasRegularLesson(id, missedDate)) {
                const same = existing && (existing.reason || '') === why && (existing.note || '') === (note || '');
                // Saved the same way already, or another teacher's cancellation that can't change.
                if (!same && (!existing || drop(existing))) {
                    batch.set(doc(collection(db, overridesPath())), withSchoolYear({
                        date: missedDate, classId: id, type: 'cancelled', reason: why,
                        ...(note ? { note: String(note).slice(0, 160) } : {}),
                        createdBy, createdAt: stamp(),
                    }, yearKey));
                }
            }
            // Nobody is absent from a lesson that didn't happen.
            attendanceOn(id, missedDate).forEach((r) => { batch.delete(doc(db, `${PUBLIC_DATA_PATH}/attendance`, r.id)); clearedAbsences += 1; });
        }
    }

    if (makeup?.date) {
        const cancelledThatDay = findCancellation(classId, makeup.date, list);
        if (cancelledThatDay) drop(cancelledThatDay);
        const oneTimeThatDay = findOneTime(classId, makeup.date, list);
        if (oneTimeThatDay) drop(oneTimeThatDay);
        // One make-up per missed lesson: moving it drops the old booking.
        const previous = missedDate ? findMakeupFor(classId, missedDate, list) : null;
        if (previous && previous.date !== makeup.date) drop(previous);
        batch.set(doc(collection(db, overridesPath())), withSchoolYear({
            date: makeup.date, classId, type: 'one-time',
            ...(origin ? { makeupFor: origin } : {}),
            ...(makeup.timeStart ? { timeStart: makeup.timeStart } : {}),
            ...(makeup.timeEnd ? { timeEnd: makeup.timeEnd } : {}),
            createdBy, createdAt: stamp(),
        }, yearKey));
    }

    // A test set for the lesson that didn't happen moves to the make-up.
    const test = moveTest && makeup?.date ? testToMove(classId, missedDate, makeup.date) : null;
    if (test) {
        // The 'already sent' mark belongs to the old doc: the moved test must reach the families too.
        const { id, familySync: _sentBefore, ...rest } = test;
        const newIsoDate = dmyToIso(makeup.date);
        const testData = { ...test.testData, date: newIsoDate };
        const testHistory = moveTestInHistory(rest.testHistory, test.testData?.date, test.testData?.title, newIsoDate);
        batch.delete(doc(db, `${PUBLIC_DATA_PATH}/quest_assignments`, id));
        const ref = doc(collection(db, `${PUBLIC_DATA_PATH}/quest_assignments`));
        const updatedDoc = { ...rest, testData, ...(testHistory.length ? { testHistory } : {}), schoolYearKey: rest.schoolYearKey || yearKey, createdBy: rest.createdBy || createdBy };
        batch.set(ref, updatedDoc);
        movedTest = { title: testData.title || 'Test', to: makeup.date, assignment: { ...updatedDoc, id: ref.id } };
    }

    await batch.commit();

    if (movedTest) {
        const next = (state.get('allQuestAssignments') || []).filter((a) => a.id !== test.id).concat(movedTest.assignment);
        state.setAllQuestAssignments(next);
        // The moved test is a new homework doc: the server sends it to the families by itself.
    }

    const bits = [];
    const start = (missedDate && findOneTime(classId, missedDate, list)?.timeStart)
        || (state.get('allSchoolClasses') || []).find((c) => c.id === classId)?.timeStart;
    const ahead = Boolean(missedDate) && isLessonAhead(missedDate, start);
    const booked = missedDate && makeup?.date ? findMakeupFor(classId, missedDate, list) : null;
    if (booked && booked.date !== makeup.date) bits.push(`make-up for ${lessonDayLabel(missedDate)} moved to ${lessonDayLabel(makeup.date)}`);
    else if (ahead && makeup?.date) bits.push(`${lessonDayLabel(missedDate)} moved to ${lessonDayLabel(makeup.date)}`);
    else {
        if (missedDate) bits.push(`${lessonDayLabel(missedDate)} ${ahead ? 'called off' : "marked as didn't happen"}`);
        if (makeup?.date) bits.push(`make-up on ${lessonDayLabel(makeup.date)}`);
    }
    if (movedTest) bits.push(`${movedTest.title} moved`);
    showToast(`${bits.join(', ')}.`.replace(/^./, (c) => c.toUpperCase()), 'success');
    return { clearedAbsences, movedTest };
}

/** The lesson happened after all (or will, if it is still to come): take the cancellation off (its make-up stays as an extra lesson). */
export async function restoreLesson(classId, dmy) {
    const list = overrides();
    const batch = writeBatch(db);
    let n = 0;
    const uid = state.get('currentUserId');
    list.filter((o) => o.classId === classId && o.date === dmy && o.type === 'cancelled' && (!o.createdBy?.uid || o.createdBy.uid === uid)).forEach((o) => { batch.delete(doc(db, overridesPath(), o.id)); n += 1; });
    if (!n) { showToast('Another teacher cancelled this lesson; only they can restore it.', 'info'); return false; }
    await batch.commit();
    showToast(`${lessonDayLabel(dmy)} is a lesson day again.`, 'success');
    return true;
}

/** What is already written for that day, so the x knows when to ask first. */
export function marksOnLesson(classId, dmy) {
    return { stars: starLogsOn(classId, dmy).length, absences: attendanceOn(classId, dmy).length };
}

/**
 * Take a make-up (or extra) lesson off the calendar; its missed lesson waits for a make-up again.
 * Your absence marks of that day go with it. Without any, the toast can put the lesson back.
 */
export async function removeOneTimeLesson(classId, dmy) {
    const uid = state.get('currentUserId');
    // Added twice by mistake: every copy goes.
    const all = overrides().filter((o) => o.classId === classId && o.date === dmy && o.type === 'one-time');
    const mine = all.filter((o) => !o.createdBy?.uid || o.createdBy.uid === uid);
    if (!all.length) return false;
    if (!mine.length) { showToast('Another teacher added this lesson; only they can cancel it.', 'info'); return false; }
    const makeupFor = mine.find((o) => o.makeupFor && findCancellation(classId, o.makeupFor, overrides()))?.makeupFor;
    const absences = attendanceOn(classId, dmy);
    const test = testOn(classId, dmy);
    const batch = writeBatch(db);
    mine.forEach((o) => batch.delete(doc(db, overridesPath(), o.id)));
    absences.forEach((r) => batch.delete(doc(db, `${PUBLIC_DATA_PATH}/attendance`, r.id)));
    await batch.commit();
    const name = (state.get('allSchoolClasses') || []).find((c) => c.id === classId)?.name;
    const message = [
        `${makeupFor ? 'Make-up' : 'Extra lesson'}${name ? ` for ${name}` : ''} on ${lessonDayLabel(dmy)} cancelled.`,
        makeupFor ? `${lessonDayLabel(makeupFor)} waits for a make-up again.` : '',
        test ? `The test "${test.testData.title || 'Test'}" is still set for that day.` : '',
    ].filter(Boolean).join(' ');
    if (absences.length) showToast(message, 'success');
    else showUndoToast(message, () => putOneTimeLessonBack(mine[0]), { key: `one-time-${classId}-${dmy}` });
    return true;
}

async function putOneTimeLessonBack({ id: _id, ...lesson }) {
    // Added again in the meantime: nothing to put back.
    if (findOneTime(lesson.classId, lesson.date, overrides())) return;
    const batch = writeBatch(db);
    batch.set(doc(collection(db, overridesPath())), { ...lesson, createdBy: lesson.createdBy || me(), createdAt: serverTimestamp() });
    await batch.commit();
}

