// /features/scholarPath.js — keeps the Scholar's Hero Path in step with their trial papers.
// Lazy: loaded after a marking sheet is saved or a trial is deleted.
// Rules (pure, tested) live in features/heroPathCore.mjs.

import { db, doc, collection, query, where, getDocs, runTransaction, updateDoc } from '../firebase.js';
import * as state from '../state.js';
import { PUBLIC_DATA_PATH } from '../utils/tenant.mjs';
import { canUseFeature } from '../utils/subscription.js';
import { normalizeHeroClass } from './heroClassNames.mjs';
import { computeHeroLevel, getHeroReason } from './heroSkillTree.js';
import { getNormalizedPercentForScore } from './assessmentConfig.js';
import { scholarTrialPath, nextScholarPath } from './heroPathCore.mjs';

const SCHOLAR = 'Scholar';

async function papersFor(studentId) {
    const yearKey = state.getActiveSchoolYearKey();
    const snap = await getDocs(query(
        collection(db, `${PUBLIC_DATA_PATH}/written_scores`),
        where('studentId', '==', studentId),
        ...(yearKey ? [where('schoolYearKey', '==', yearKey)] : [])
    ));
    return snap.docs.map((d, i) => {
        const data = { id: d.id, ...d.data() };
        const created = data.createdAt?.toMillis?.() ?? (Number(data.createdAt?.seconds) * 1000 || i);
        return { id: d.id, type: data.type, date: data.date, percent: getNormalizedPercentForScore(data), order: created };
    });
}

/**
 * One count of one Scholar's path. The count is stamped with the moment its papers were
 * read: a count read earlier than the one already saved (an older save or delete
 * finishing late, here or on another screen) is dropped before it writes.
 * minStamp: a recount started after seeing a newer saved count (screens' clocks can
 * differ), so its papers are certainly the newer read.
 * @returns {Promise<{ wrote: boolean, stale: number, credit: number, levelUp: object|null }>}
 */
async function recountOnce(student, minStamp = 0) {
    const studentId = student.id;
    const countedAt = Math.max(Date.now(), minStamp + 1);
    const { credit } = scholarTrialPath(await papersFor(studentId));
    const reason = getHeroReason(SCHOLAR);
    const scoreRef = doc(db, `${PUBLIC_DATA_PATH}/student_scores`, studentId);
    let levelUp = null;
    let wrote = false;
    let stale = 0;
    await runTransaction(db, async (tx) => {
        levelUp = null;
        wrote = false;
        stale = 0;
        const snap = await tx.get(scoreRef);
        if (!snap.exists()) return;
        const score = snap.data();
        const savedAt = Number(score.scholarPathCountedAt) || 0;
        if (savedAt > countedAt) { stale = savedAt; return; } // a newer count is already saved
        const currentLevel = Number(score.heroLevel) || 0;
        const next = nextScholarPath({
            storedPathStars: score.starsByReason?.[reason],
            storedTrialCredit: score.scholarTrialPath,
            storedCarry: score.scholarPathCarry,
            trialCredit: credit,
            currentLevel,
            levelFor: (stars) => computeHeroLevel(SCHOLAR, stars)
        });
        const unchanged = Number(score.scholarTrialPath) === credit
            && Number(score.scholarPathCarry || 0) === next.carry
            && Math.abs((Number(score.starsByReason?.[reason]) || 0) - next.pathStars) < 0.001
            && currentLevel === next.heroLevel;
        if (unchanged) return;
        const patch = {
            [`starsByReason.${reason}`]: next.pathStars,
            scholarTrialPath: credit,
            scholarPathCarry: next.carry,
            scholarPathCountedAt: countedAt,
            heroLevel: next.heroLevel
        };
        if (next.leveledUp) {
            patch.pendingSkillChoice = true;
            levelUp = { studentId, studentName: student.name, newHeroLevel: next.heroLevel, heroClass: SCHOLAR };
        }
        tx.update(scoreRef, patch);
        wrote = true;
    });
    return { wrote, stale, credit, levelUp };
}

// One count at a time per hero on this screen, in the order they were asked for.
const queues = new Map();

function queuedRecount(student) {
    const run = async () => {
        let result = await recountOnce(student);
        // Dropped as stale: read the papers again now, after the newer count was saved.
        if (result.stale) result = await recountOnce(student, result.stale);
        let levelUp = result.levelUp;
        // After writing, read the papers once more: if they changed meanwhile (a save or a
        // delete on another screen), count again so the newest papers always have the last word.
        for (let pass = 0; result.wrote && pass < 2; pass++) {
            const { credit } = scholarTrialPath(await papersFor(student.id));
            if (credit === result.credit) break;
            result = await recountOnce(student);
            levelUp = result.levelUp || levelUp;
        }
        return levelUp;
    };
    const prior = queues.get(student.id) || Promise.resolve();
    const job = prior.catch(() => {}).then(run);
    queues.set(student.id, job);
    job.finally(() => { if (queues.get(student.id) === job) queues.delete(student.id); }).catch(() => {});
    return job;
}

/**
 * Re-counts the Scholar path of each given student from all their papers this school year.
 * Safe to call again: the count is rebuilt from the papers, never added twice.
 * @returns {Promise<Array>} level-up infos for the celebration
 */
export async function refreshScholarTrialPaths(studentIds = []) {
    if (!canUseFeature('heroProgression')) return [];
    const students = state.get('allStudents') || [];
    const targets = [...new Set(studentIds)]
        .map((id) => students.find((st) => st.id === id))
        .filter((s) => s && normalizeHeroClass(s.heroClass) === SCHOLAR);
    const levelUps = [];
    for (const student of targets) {
        try {
            const levelUp = await queuedRecount(student);
            if (levelUp) levelUps.push(levelUp);
        } catch (error) {
            console.warn('Scholar path re-count failed for', student.id, error);
        }
    }
    return levelUps;
}

/** Re-counts and shows any level-up. Never throws: the marks are already saved. */
export async function refreshScholarPathsAndCelebrate(studentIds = []) {
    try {
        const levelUps = await refreshScholarTrialPaths(studentIds);
        if (!levelUps.length) return;
        const { showHeroLevelUpCelebration } = await import('../db/actions/stars.js');
        levelUps.forEach(showHeroLevelUpCelebration);
    } catch (error) {
        console.warn('Scholar path refresh skipped:', error);
    }
}

let caughtUp = false;

/**
 * Once a session, on idle: brings the Scholar and Nomad paths of this teacher's heroes
 * up to the lower thresholds (Dec 2026), and gives every Scholar their first count from
 * papers. Quiet: no celebration, the "new skill" mark shows on the cloud.
 */
export async function catchUpHeroPathLevels() {
    if (caughtUp || !canUseFeature('heroProgression')) return;
    caughtUp = true;
    const uid = state.get('currentUserId');
    const scores = new Map((state.get('allStudentScores') || []).map((s) => [s.id, s]));
    const mine = (state.get('allStudents') || []).filter((s) => s.createdBy?.uid === uid);
    const scholarsToCount = [];
    for (const student of mine) {
        const heroClass = normalizeHeroClass(student.heroClass);
        const score = scores.get(student.id);
        if (!score) continue;
        if (heroClass === SCHOLAR) {
            if (score.scholarTrialPath === undefined) scholarsToCount.push(student.id);
            continue;
        }
        if (heroClass !== 'Nomad') continue;
        const reason = getHeroReason('Nomad');
        const level = computeHeroLevel('Nomad', Number(score.starsByReason?.[reason]) || 0);
        if (level <= (Number(score.heroLevel) || 0)) continue;
        try {
            await updateDoc(doc(db, `${PUBLIC_DATA_PATH}/student_scores`, student.id), { heroLevel: level, pendingSkillChoice: true });
        } catch (error) {
            console.warn('Nomad path catch-up failed for', student.id, error);
        }
    }
    if (scholarsToCount.length) await refreshScholarTrialPaths(scholarsToCount);
}
