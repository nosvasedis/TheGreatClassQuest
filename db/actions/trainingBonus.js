// /db/actions/trainingBonus.js — Training Grounds class bonus (any of the four games).
// Moved here from the legacy db/actions.js facade (2026-10-31); behaviour unchanged.
import { db, doc, runTransaction, serverTimestamp, deleteField } from '../../firebase.js';
import * as modals from '../../ui/modals/base.js';
import * as state from '../../state.js';
import { showToast, showPraiseToast } from '../../ui/effects.js';
import { playSound } from '../../audio.js';
import { callGeminiApi } from '../../api.js';
import { getTodayDateString } from '../../utils.js';
import { reconcileFamiliarLifecycle } from '../../features/familiars.js';
import { canUseFeature } from '../../utils/subscription.js';
import { withSchoolYear } from '../../utils/schoolYear.js';
import { updateGuildScores } from '../../features/guildScoring.js';
import { applyAwardOutwardSkillEffects, applyReasonAwardScoreTransaction, showHeroLevelUpCelebration } from './stars.js';
import { heroClassEarnsFrom } from '../../features/heroSkillTree.js';
import { TRAINING_BONUS_STARS, TRAINING_GAMES } from '../../features/trainingGroundsCore.mjs';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';
import { dataPath } from '../../utils/tenant.mjs';
import { pendingPath, receiptTransition } from '../../features/trainingGrounds/milestones.mjs';
import { absentIdsOn } from '../../features/attendancePending.mjs';

const trainingBonusInFlight = new Set();
// The security rules may look up at most 20 documents in one request, and every hero's score
// costs a lookup (their student record). A whole class in one transaction was refused
// ("Missing or insufficient permissions"), so heroes are paid a few at a time. Each hero's
// logbook row has a fixed id for this milestone, so a retry carries on with the heroes still
// waiting and never pays anyone twice.
const HEROES_PER_WRITE = 5;
const WRITE_TRIES = 3;

function chunk(list, size) {
    const out = [];
    for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
    return out;
}

const cleanId = (value) => String(value || '').replace(/[^\w-]/g, '').slice(0, 60);

/** The milestone a bonus belongs to: one game, one class, one day, one round count. */
export function trainingMilestoneKey(classId, gameKey, round = 0, date = getTodayDateString()) {
    return `${cleanId(gameKey)}_${cleanId(classId)}_${cleanId(date)}_${Math.max(0, Math.floor(Number(round) || 0))}`;
}

/** The award_log id of one hero's bonus for one milestone. */
export function trainingAwardLogId(milestoneKey, studentId) {
    return `tg_${cleanId(milestoneKey).slice(0, 110)}_${cleanId(studentId)}`;
}

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/**
 * Who in the class gets a Training Grounds bonus: the heroes here today. A hero marked absent
 * today (the Award tab's rain cloud) was not in the game, so the bonus passes them by.
 */
export function trainingBonusRoll(classId) {
    const today = getTodayDateString();
    // Today's absences (including a mark still saving); only this class's heroes are checked.
    const awayIds = absentIdsOn(state.get('allAttendanceRecords') || [], today);
    const inClass = (state.get('allStudents') || []).filter((s) => s.classId === classId);
    return {
        here: inClass.filter((s) => !awayIds.has(String(s.id))),
        away: inClass.filter((s) => awayIds.has(String(s.id)))
    };
}

/** Claim the original roster before paying. Competing dismissals/acceptances serialize on the
 * same class receipt. A failed/partial payout leaves it available with the same per-hero IDs. */
export async function transitionTrainingReceipt(classId, gameKey, pending, action) {
    const ref = doc(db, dataPath('classes'), classId);
    return runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const live = snap.data()?.trainingPending?.[gameKey]?.[`r${pending.round}`];
        if (!live || live.day !== pending.day) return null;
        if (live.teacherId !== state.get('currentUserId') || live.yearKey !== state.getActiveSchoolYearKey()) throw new Error('Milestone session changed');
        const transition = receiptTransition(live, action);
        if (!transition.accepted) return null;
        if (transition.update) tx.update(ref, { [pendingPath(gameKey, pending.round)]: transition.update === 'remove' ? deleteField() : { ...live, status: transition.update } });
        return live;
    });
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));


const TRAINING_PRAISE = {
    story: { emoji: '✒️', fallback: 'Another page in your storybook. What imagination!', moment: 'A class just wrote the next page of the storybook they are making together.' },
    hoard: { emoji: '💎', fallback: 'Sharp eyes! The magpie could not fool you.', moment: 'A class just won a memory game by spotting everything a thieving magpie changed.' },
    map: { emoji: '🗺️', fallback: 'Together you read the torn map. Brilliant teamwork!', moment: 'A class just solved a riddle by sharing clues between groups.' },
    council: { emoji: '🕯️', fallback: 'A council of true respect. Every voice was heard.', moment: 'A class just held a respectful discussion where everyone listened and took turns.' }
};

/**
 * Gives every student in the class the Training Grounds bonus for one game: +0.5 stars
 * (+1 with an Archivist's Quill, in any of the four games), logged as a star of the game's skill
 * (Teamwork, Creativity, Respect or Focus). `trainingMilestone` marks the row as a bonus, so it
 * never touches the daily skill award. Heroes marked absent today get nothing. Vanguards also get their Gold, skills and Hero Path.
 */
export async function awardTrainingBonusToClass(classId, gameKey, { milestoneKey = '', quiet = false, eligibleIds = null, inScope = () => true } = {}) {
    const game = TRAINING_GAMES[gameKey];
    if (!game) return { paid: 0, missed: 0 };
    // Only the heroes here today: an absent hero was not in the game.
    const { here } = trainingBonusRoll(classId);
    const eligible = Array.isArray(eligibleIds) ? new Set(eligibleIds) : null;
    const studentsInClass = eligible ? (state.get('allStudents') || []).filter((s) => eligible.has(s.id) && s.classId === classId) : here;
    // Never redirect a missing/transferred hero's payment to someone else or silently settle it.
    const unavailable = eligible ? eligible.size - studentsInClass.length : 0;
    if (studentsInClass.length === 0) {
        showToast("No heroes here today to award bonus stars to.", "info");
        return { paid: 0, missed: unavailable };
    }

    const key = milestoneKey || trainingMilestoneKey(classId, gameKey, Date.now());
    const flightKey = `${classId}:${gameKey}`;
    if (trainingBonusInFlight.has(flightKey)) return { paid: 0, missed: 0, busy: true, waitingNames: [] };
    trainingBonusInFlight.add(flightKey);
    playSound('star2');

    try {
        const awards = [];
        const waiting = [];
        for (const group of chunk(studentsInClass, HEROES_PER_WRITE)) {
            let done = null;
            let lastError = null;
            for (let attempt = 0; attempt < WRITE_TRIES && !done; attempt++) {
                if (attempt) await wait(600 * attempt);
                if (!inScope()) break;
                done = await payTrainingGroup({ group, classId, game, milestoneKey: key, verifyRoster: Boolean(eligible), inScope }).catch((error) => {
                    lastError = error;
                    return null;
                });
            }
            if (done) { awards.push(...done.awards); waiting.push(...done.held); }
            else {
                console.error('Error awarding bonus stars to a group of heroes:', lastError);
                waiting.push(...group);
            }
        }

        awards.forEach(({ student, totalStarsDelta }) => {
            updateGuildScores(student.id, totalStarsDelta, game.reason, { idempotencyKey: trainingAwardLogId(key, student.id) }).catch((e) => console.warn('Training Grounds Guild Glory update failed:', e));
            reconcileFamiliarLifecycle(student.id, { announce: true, source: 'training-grounds' }).catch((e) => console.warn('Training Grounds familiar reconciliation failed:', e));
        });
        const waitingNames = waiting.map((s) => String(s.name || '').split(' ')[0]);
        if (quiet) {
            // The milestone card shows the outcome itself.
        } else if (waiting.length) {
            const names = waiting.map((s) => escapeHtml(String(s.name || '').split(' ')[0])).join(', ');
            modals.showModal(
                'Some stars are still waiting',
                `The bonus could not be saved for ${waiting.length} hero${waiting.length === 1 ? '' : 'es'} (${names}). Check the connection and try again. Nobody will get it twice.`,
                () => awardTrainingBonusToClass(classId, gameKey, { milestoneKey: key, eligibleIds }),
                'Try again',
                'Later'
            );
        } else if (awards.length) {
            showToast(`${game.skillLabel} bonus stars awarded!`, "success");
        } else {
            showToast('This bonus was already given to every hero.', 'info');
        }
        if (!awards.length) return { paid: 0, missed: waiting.length + unavailable, waitingNames };
        const quillNames = awards.filter((a) => a.quill).map((a) => a.student.name.split(' ')[0]);
        if (quillNames.length) {
            setTimeout(() => showPraiseToast(`Archivist's Quill: a full star for ${quillNames.join(', ')}!`, '✒️'), 900);
        }

        // Vanguards spread their gifts one at a time, so two never race on a classmate's Gold.
        (async () => {
            for (const { student, starAmount } of awards) {
                if (!heroClassEarnsFrom(student.heroClass, game.reason)) continue;
                await applyAwardOutwardSkillEffects(student.id, classId, game.reason, starAmount, { wholeClass: true })
                    .catch((e) => console.warn('Vanguard skill effect failed:', e));
            }
        })();
        const levelUps = awards.map((a) => a.levelUpInfo).filter(Boolean);
        if (levelUps.length) showHeroLevelUpCelebration(levelUps[0]);
        if (levelUps.length > 1) showToast(`${levelUps.length - 1} more Vanguard${levelUps.length > 2 ? 's' : ''} levelled up too!`, 'success');

        const praise = TRAINING_PRAISE[gameKey];
        if (canUseFeature('eliteAI')) {
            const word = gameKey === 'story' ? (state.get('currentStoryData')[classId]?.currentWord || "a new idea") : '';
            const systemPrompt = "You are the 'Quest Master's Assistant'. Write a very short, single-sentence, celebratory message for the whole class. Do not use markdown.";
            const userPrompt = word
                ? `${praise.moment} The new part of their story involves the word "${word}". Write the celebratory message.`
                : `${praise.moment} Celebrate their ${game.skillLabel.toLowerCase()}.`;
            callGeminiApi(systemPrompt, userPrompt).then(comment => showPraiseToast(comment, praise.emoji)).catch(console.error);
        } else {
            showPraiseToast(praise.fallback, praise.emoji);
        }

        return { paid: awards.length, missed: waiting.length + unavailable, waitingNames };
    } catch (error) {
        console.error("Error awarding bonus stars:", error);
        showToast("Failed to award bonus stars.", "error");
        return { paid: 0, missed: studentsInClass.length + unavailable };
    } finally {
        trainingBonusInFlight.delete(flightKey);
    }
}

/**
 * One small transaction: pays these heroes the game's bonus. A hero whose logbook row for this
 * milestone already exists was paid before and is skipped. The Archivist's Quill
 * (storyWeaverDoubleNext, kept name) is spent in the same write, so it is never used twice.
 */
function payTrainingGroup({ group, classId, game, milestoneKey, verifyRoster, inScope }) {
    const dataRoot = PUBLIC_DATA_PATH;
    const yearKey = state.getActiveSchoolYearKey();
    const teacher = { uid: state.get('currentUserId'), name: state.get('currentTeacherName') };
    return runTransaction(db, async (transaction) => {
        if (!inScope()) throw new Error('Training scope changed');
        const awards = [], held = [];
        const reads = [];
        for (const student of group) {
            const scoreRef = doc(db, `${dataRoot}/student_scores`, student.id);
            const logRef = doc(db, `${dataRoot}/award_log`, trainingAwardLogId(milestoneKey, student.id));
            const [scoreSnap, logSnap, studentSnap] = await Promise.all([
                transaction.get(scoreRef), transaction.get(logRef),
                verifyRoster ? transaction.get(doc(db, `${dataRoot}/students`, student.id)) : null
            ]);
            reads.push({ student, scoreRef, logRef, scoreSnap, logSnap, studentSnap });
        }
        if (!inScope()) throw new Error('Training scope changed');
        for (const { student, scoreRef, logRef, scoreSnap, logSnap, studentSnap } of reads) {
            if (logSnap.exists()) continue;
            if (verifyRoster && studentSnap.data()?.classId !== classId) { held.push(student); continue; }
            const scoreData = scoreSnap.exists() ? scoreSnap.data() : null;
            const doubleNext = scoreData?.storyWeaverDoubleNext === true;
            const starAmount = doubleNext ? TRAINING_BONUS_STARS * 2 : TRAINING_BONUS_STARS;

            // Monthly and total stars only, never today's stars.
            const { levelUpInfo, totalStarsDelta } = applyReasonAwardScoreTransaction(transaction, {
                scoreRef,
                studentId: student.id,
                studentData: student,
                scoreData,
                reason: game.reason,
                awardedStars: starAmount
            });
            if (doubleNext) transaction.update(scoreRef, { storyWeaverDoubleNext: deleteField() });
            awards.push({ student, starAmount, totalStarsDelta, levelUpInfo, quill: doubleNext });

            transaction.set(logRef, withSchoolYear({
                studentId: student.id,
                classId,
                teacherId: teacher.uid,
                stars: starAmount,
                appliedStarCredit: totalStarsDelta,
                reason: game.skill,
                trainingMilestone: milestoneKey,
                date: getTodayDateString(),
                createdAt: serverTimestamp(),
                createdBy: teacher
            }, yearKey));
        }
        return { awards, held };
    });
}
