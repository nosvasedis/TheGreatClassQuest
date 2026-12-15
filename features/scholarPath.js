// /features/scholarPath.js — keeps the Scholar's Hero Path in step with their trial papers.
// Lazy: loaded after a marking sheet is saved or a trial is deleted.
// Rules (pure, tested) live in features/heroPathCore.mjs.

import { db, doc, collection, query, where, getDoc, getDocs, runTransaction, updateDoc, deleteField } from '../firebase.js';
import * as state from '../state.js';
import { PUBLIC_DATA_PATH } from '../utils/tenant.mjs';
import { canUseFeature } from '../utils/subscription.js';
import { normalizeHeroClass } from './heroClassNames.mjs';
import { computeHeroLevel, getHeroReason } from './heroSkillTree.js';
import { getNormalizedPercentForScore } from './assessmentConfig.js';
import { scholarTrialPath, nextScholarPath, scholarCountVerdict } from './heroPathCore.mjs';
import { PATRON_PATH_RULE_VERSION, recountPatronPath, patronRecountFingerprint } from './heroClasses.js';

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
 * One count of one Scholar's path, tied to the paper version kept in the database.
 * Every save or delete of the hero's paper raises student_scores.scholarPapersVersion in
 * the same batch (db/actions/scholarPaperVersion.js). The version is read before the
 * papers and checked again inside the transaction: if any paper changed in between, on
 * this screen or another, this count is dropped before it writes and is made again.
 * No device clock decides the order.
 * @returns {Promise<{ changed: boolean, levelUp: object|null }>}
 */
async function recountOnce(student) {
    const studentId = student.id;
    const scoreRef = doc(db, `${PUBLIC_DATA_PATH}/student_scores`, studentId);
    const before = await getDoc(scoreRef);
    if (!before.exists()) return { changed: false, levelUp: null };
    const versionBefore = Number(before.data().scholarPapersVersion) || 0;
    const { credit } = scholarTrialPath(await papersFor(studentId));
    const reason = getHeroReason(SCHOLAR);
    let levelUp = null;
    let changed = false;
    await runTransaction(db, async (tx) => {
        levelUp = null;
        changed = false;
        const snap = await tx.get(scoreRef);
        if (!snap.exists()) return;
        const score = snap.data();
        const verdict = scholarCountVerdict({
            versionBefore,
            versionNow: score.scholarPapersVersion,
            countedVersion: score.scholarPathVersion
        });
        if (verdict === 'changed') { changed = true; return; }
        if (verdict === 'older') return;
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
            && currentLevel === next.heroLevel
            && (Number(score.scholarPathVersion) || 0) === versionBefore;
        if (unchanged) return;
        const patch = {
            [`starsByReason.${reason}`]: next.pathStars,
            scholarTrialPath: credit,
            scholarPathCarry: next.carry,
            scholarPathVersion: versionBefore,
            heroLevel: next.heroLevel
        };
        if (score.scholarPathCountedAt !== undefined) patch.scholarPathCountedAt = deleteField();
        if (next.leveledUp) {
            patch.pendingSkillChoice = true;
            levelUp = { studentId, studentName: student.name, newHeroLevel: next.heroLevel, heroClass: SCHOLAR };
        }
        tx.update(scoreRef, patch);
    });
    return { changed, levelUp };
}

// One count at a time per hero on this screen, in the order they were asked for.
const queues = new Map();
const MAX_COUNT_TRIES = 4;

function queuedRecount(student) {
    const run = async () => {
        for (let attempt = 0; attempt < MAX_COUNT_TRIES; attempt++) {
            const result = await recountOnce(student);
            if (!result.changed) return result.levelUp;
            // The papers changed while counting: count again from the new papers.
        }
        return null;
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
 * up to the lower thresholds (Dec 2026), gives every Scholar their first count from
 * papers, and recounts every Patron once in boons given. Quiet: no celebration, the "new skill" mark shows on the cloud.
 */
export async function catchUpHeroPathLevels() {
    if (caughtUp || !canUseFeature('heroProgression')) return;
    caughtUp = true;
    const uid = state.get('currentUserId');
    const scores = new Map((state.get('allStudentScores') || []).map((s) => [s.id, s]));
    const mine = (state.get('allStudents') || []).filter((s) => s.createdBy?.uid === uid);
    const scholarsToCount = [];
    const patronsToCount = [];
    for (const student of mine) {
        const heroClass = normalizeHeroClass(student.heroClass);
        const score = scores.get(student.id);
        if (!score) continue;
        if (heroClass === SCHOLAR) {
            if (score.scholarTrialPath === undefined) scholarsToCount.push(student.id);
            continue;
        }
        if (heroClass === 'Patron') {
            if ((Number(score.patronPathRule) || 0) < PATRON_PATH_RULE_VERSION) patronsToCount.push(student);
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
    for (const student of patronsToCount) {
        try {
            await recountPatronOnce(student);
        } catch (error) {
            console.warn('Patron path catch-up failed for', student.id, error);
        }
    }
}

/**
 * Patron path, Dec 2026: counted in boons given (one a day, two a week), not one
 * point a week. Counts this year's boons once and lifts the path; never lowers it.
 * The hero's score is read before the boon logs and again inside the transaction:
 * if a boon was given in between, the count is dropped and made again from fresh
 * logs, so an old count never overwrites the week's tally.
 */
async function recountPatronOnce(student, attempts = 3) {
    const yearKey = state.getActiveSchoolYearKey();
    const scoreRef = doc(db, `${PUBLIC_DATA_PATH}/student_scores`, student.id);
    for (let attempt = 0; attempt < attempts; attempt++) {
        const before = await getDoc(scoreRef);
        if (!before.exists()) return;
        if ((Number(before.data().patronPathRule) || 0) >= PATRON_PATH_RULE_VERSION) return;
        const stampBefore = patronRecountFingerprint(before.data());
        const snap = await getDocs(query(
            collection(db, `${PUBLIC_DATA_PATH}/award_log`),
            where('giverId', '==', student.id),
            where('reason', '==', 'peer_boon'),
            ...(yearKey ? [where('schoolYearKey', '==', yearKey)] : [])
        ));
        const dates = snap.docs.map((d) => d.data().date);
        let changed = false;
        await runTransaction(db, async (tx) => {
            changed = false;
            const live = await tx.get(scoreRef);
            if (!live.exists()) return;
            const score = live.data();
            if ((Number(score.patronPathRule) || 0) >= PATRON_PATH_RULE_VERSION) return;
            if (patronRecountFingerprint(score) !== stampBefore) { changed = true; return; }
            const { leveledUp, patch } = recountPatronPath({ dates, scoreData: score, heroClass: normalizeHeroClass(student.heroClass) });
            if (leveledUp) patch.pendingSkillChoice = true;
            tx.update(scoreRef, patch);
        });
        if (!changed) return;
    }
    // Boons kept landing: leave it for the next session's catch-up.
}
