// /features/welcomeBackAward.js — the Welcome Back tap on an absent hero's cloud (lazy).
// Stars by lessons missed in a row (features/heroPathCore.mjs), counted on the class's
// real lesson days. One Welcome Back per hero per day: a double tap, a second screen
// or a retried save lands on the same log and gives nothing twice.

import { db, doc, collection, runTransaction, serverTimestamp } from '../firebase.js';
import * as state from '../state.js';
import * as utils from '../utils.js';
import { PUBLIC_DATA_PATH } from '../utils/tenant.mjs';
import { withSchoolYear } from '../utils/schoolYear.js';
import { showToast, showWelcomeBackMessage } from '../ui/effects.js';
import { withPendingAttendance } from './attendancePending.mjs';
import { reconcileFamiliarLifecycle } from './familiars.js';
import {
    applyReasonAwardScoreTransaction,
    applyAwardOutwardSkillEffects,
    showHeroLevelUpCelebration
} from '../db/actions/stars.js';
import { countMissedLessonStreak, welcomeBackStars, WELCOME_BACK_LOOKBACK_DAYS } from './heroPathCore.mjs';

const inFlight = new Set();

/** Lessons this hero missed in a row before today, on the class's real lesson days. */
export function missedLessonsBeforeToday(student) {
    const classEndDates = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};
    const allSchoolClasses = state.get('allSchoolClasses') || [];
    const overrides = state.get('allScheduleOverrides') || [];
    const holidays = state.get('schoolHolidayRanges') || [];
    const absentDays = new Set(
        withPendingAttendance(state.get('allAttendanceRecords') || [])
            .filter((r) => r.studentId === student.id)
            .map((r) => r.date)
    );
    return countMissedLessonStreak({
        today: new Date(),
        maxDays: WELCOME_BACK_LOOKBACK_DAYS,
        meetsOn: (day) => !utils.isBeforeSchoolYearOpening(day)
            && utils.doesClassMeetOnDate(student.classId, day, allSchoolClasses, overrides, holidays, classEndDates),
        wasAbsentOn: (day) => absentDays.has(utils.getDDMMYYYY(day))
    });
}

/** `onScene` runs once the stars are saved, just as the welcome scene opens. */
export async function giveWelcomeBack(student, { onScene = null } = {}) {
    if (!student?.id) return;
    const studentId = student.id;
    if (inFlight.has(studentId)) return;
    inFlight.add(studentId);

    const firstName = String(student.name || '').split(' ')[0];
    const today = utils.getTodayDateString();
    const stars = welcomeBackStars(missedLessonsBeforeToday(student));
    const teacherId = state.get('currentUserId');
    const createdBy = { uid: teacherId, name: state.get('currentTeacherName') };

    try {
        let levelUpInfo = null;
        let alreadyGiven = false;
        await runTransaction(db, async (transaction) => {
            levelUpInfo = null;
            alreadyGiven = false;
            const scoreRef = doc(db, `${PUBLIC_DATA_PATH}/student_scores`, studentId);
            const logRef = doc(db, `${PUBLIC_DATA_PATH}/award_log`, `welcome_back_${studentId}_${today}`);
            const existing = await transaction.get(logRef);
            if (existing.exists()) {
                alreadyGiven = true;
                return;
            }
            const scoreDoc = await transaction.get(scoreRef);
            const txResult = applyReasonAwardScoreTransaction(transaction, {
                scoreRef,
                studentId,
                studentData: student,
                scoreData: scoreDoc.exists() ? scoreDoc.data() : null,
                reason: 'welcome_back',
                awardedStars: stars
            });
            levelUpInfo = txResult.levelUpInfo;

            transaction.set(logRef, withSchoolYear({
                studentId, classId: student.classId, teacherId,
                stars, reason: 'welcome_back', date: today,
                appliedStarCredit: txResult.totalStarsDelta,
                createdAt: serverTimestamp(), createdBy
            }, state.getActiveSchoolYearKey()));

            // The zero-star row that turns the cloud back to present.
            const todayStarsRef = doc(collection(db, `${PUBLIC_DATA_PATH}/today_stars`));
            transaction.set(todayStarsRef, withSchoolYear({
                studentId, stars: 0, date: today, reason: 'welcome_back', teacherId, createdBy
            }, state.getActiveSchoolYearKey()));
        });

        if (alreadyGiven) {
            showToast(`${firstName} was already welcomed back today.`, 'info');
            return;
        }
        applyAwardOutwardSkillEffects(studentId, student.classId, 'welcome_back', stars).catch((e) => console.warn('Welcome back outward skill effect failed:', e));
        onScene?.();
        await showWelcomeBackMessage(firstName, stars, student.avatar || '', studentId);
        reconcileFamiliarLifecycle(studentId, { announce: true, source: 'welcome-back' }).catch((e) => console.warn('Welcome back familiar reconciliation failed:', e));
        showHeroLevelUpCelebration(levelUpInfo);
    } catch (error) {
        console.error('Welcome back bonus failed:', error);
        showToast('Could not apply welcome back bonus.', 'error');
    } finally {
        inFlight.delete(studentId);
    }
}
