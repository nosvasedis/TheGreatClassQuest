import { db, doc, collection, getDoc, getDocs, query, where, updateDoc, runTransaction, serverTimestamp, increment } from '../firebase.js';
import * as state from '../state.js';
import { createQuestEventDocument, getDefaultProgress, normalizeLegacyQuestEvent, reduceQuestProgress, canCompleteRun, isSpecialQuestType } from './specialQuestEngine.js';
import { withActiveScoreYear, withSchoolYear } from '../utils/schoolYear.js';
import { getLiveYearGold, getLiveYearGoldContextFromState } from '../utils/yearGold.js';
import { updateGuildScores } from './guildScoring.js';
import { reconcileFamiliarLifecycle } from './familiars.js';
import { dataPath } from '../utils/tenant.mjs';
import { monthlyStarsChange } from '../db/actions/monthlyStars.js';
import { monthIsInCounter, monthStartOf } from './monthlyStarsCore.mjs';
import { datesMatch, getStartOfMonthString } from '../utils.js';


export function questRunId(eventId) { return String(eventId); }
export function completionActionId(eventId, runVersion = 1) { return `${eventId}__complete__v${runVersion}`; }
export function reversalActionId(eventId, runVersion = 1) { return `${eventId}__reverse__v${runVersion}`; }
export function awardId(actionId, studentId) { return `${actionId}__${studentId}`; }

/** Who can take part: everyone in the class except children marked absent on the quest's own day. */
function studentRoster(classId, questDate, attendance = state.get('allAttendanceRecords') || []) {
    const students = (state.get('allStudents') || []).filter((student) => student.classId === classId && student.enrollmentStatus !== 'inactive');
    const absent = new Set(attendance
        .filter((record) => record.classId === classId && (!record.status || record.status === 'absent') && datesMatch(record.date, questDate))
        .map((record) => record.studentId));
    return { eligible: students.filter((student) => !absent.has(student.id)).map((student) => student.id), excluded: students.filter((student) => absent.has(student.id)).map((student) => student.id) };
}

export async function startQuestRun(event, { startedBy = state.get('currentUserId'), recipientIds, attendance } = {}) {
    const normalized = normalizeLegacyQuestEvent(event);
    if (!isSpecialQuestType(normalized.type)) throw new Error('Only Special Quests can be started in the runner.');
    if (!normalized.classId) throw new Error('This legacy quest needs a class assignment before it can start.');
    const questDate = normalized.dateKey || normalized.date;
    const roster = studentRoster(normalized.classId, questDate, attendance);
    const recipients = Array.isArray(recipientIds) ? recipientIds.filter((id) => roster.eligible.includes(id)) : roster.eligible;
    const runRef = doc(db, dataPath('quest_event_runs'), questRunId(event.id));
    const existing = await getDoc(runRef);
    // A run is never started twice (the rules keep its version fixed): an undone one opens as undone.
    if (existing.exists()) return { id: runRef.id, ...existing.data() };
    // Read before the transaction: a browser transaction can only read single documents, not a query.
    // A quest left unfinished on another day never blocks today's.
    const activeRuns = await getDocs(query(
        collection(db, dataPath('quest_event_runs')),
        where('classId', '==', normalized.classId),
        where('status', '==', 'active')
    ));
    if (activeRuns.docs.some((item) => item.id !== runRef.id && datesMatch(item.data().dateKey, questDate))) {
        throw new Error("Another Special Quest is already running for this class today. Finish that one first.");
    }
    const data = withSchoolYear({ schemaVersion: 1, eventId: event.id, eventGroupId: normalized.eventGroupId || null, classId: normalized.classId, type: normalized.type, dateKey: questDate, status: 'active', runVersion: 1, progress: getDefaultProgress(normalized), eligibleStudentIds: roster.eligible, excludedStudentIds: roster.excluded, finalRecipientIds: recipients, startedBy, startedAt: serverTimestamp(), updatedAt: serverTimestamp() }, state.getActiveSchoolYearKey());
    // Two devices may open the same quest together: the first one starts it, the second joins it.
    const startedElsewhere = await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(runRef);
        if (snapshot.exists()) return snapshot.data();
        transaction.set(runRef, data);
        return null;
    });
    return { id: runRef.id, ...(startedElsewhere || data) };
}

export async function updateQuestProgress(eventId, action, { runVersion } = {}) {
    const runRef = doc(db, dataPath('quest_event_runs'), questRunId(eventId));
    await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(runRef);
        if (!snapshot.exists()) throw new Error('Quest run not found. Start the quest first.');
        const run = snapshot.data();
        if (run.status !== 'active') throw new Error('This quest run is no longer active.');
        if (run.rewardSummary?.startedPaying) throw new Error('The reward is already being given. Press Complete Quest to finish.');
        if (runVersion && Number(run.runVersion) !== Number(runVersion)) throw new Error('Quest changed on another device. Refresh to continue.');
        const event = (state.get('allQuestEvents') || []).find((item) => item.id === eventId) || { id: eventId, type: run.type };
        const progress = reduceQuestProgress(event, run.progress, action);
        transaction.update(runRef, { progress, updatedAt: serverTimestamp() });
    });
    const snapshot = await getDoc(runRef);
    return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
}

// The security rules allow only a few look-ups per save, so a whole class cannot be paid in one
// transaction. Each child is one small transaction with their own award_log row as the receipt:
// if the connection drops half-way, pressing the button again pays only the children still waiting.
const CHILDREN_AT_ONCE = 6;

const waitMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function forEachChild(studentIds, work, { tries = 1, button = 'Complete Quest' } = {}) {
    let waiting = studentIds;
    for (let attempt = 0; attempt < tries && waiting.length; attempt += 1) {
        if (attempt) await waitMs(500 * attempt);
        const failed = [];
        for (let i = 0; i < waiting.length; i += CHILDREN_AT_ONCE) {
            const group = waiting.slice(i, i + CHILDREN_AT_ONCE);
            const results = await Promise.allSettled(group.map(work));
            results.forEach((result, n) => {
                if (result.status !== 'rejected') return;
                console.error('Special Quest: a child was not saved:', result.reason);
                failed.push(group[n]);
            });
        }
        waiting = failed;
    }
    if (waiting.length) throw new Error(`${waiting.length} of ${studentIds.length} children could not be saved. Press ${button} again to finish.`);
}

const scoreRefOf = (studentId) => doc(db, dataPath('student_scores'), studentId);
const awardRefOf = (actionId, studentId) => doc(db, dataPath('award_log'), awardId(actionId, studentId));

/** The run as the server has it now (null when it was never started). */
export async function readQuestRun(eventId) {
    const snapshot = await getDoc(doc(db, dataPath('quest_event_runs'), questRunId(eventId)));
    return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
}

/**
 * Fixes who is paid, and how much, before anybody is paid. It happens in one transaction, so when
 * two devices press Complete together the first list wins and the second device pays that same list.
 */
function claimQuestReward(runRef, { recipientIds, stars }) {
    return runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(runRef);
        if (!snapshot.exists()) throw new Error('Quest run not found.');
        const run = snapshot.data();
        if (run.status === 'completed') throw new Error('This quest reward has already been given.');
        if (!canCompleteRun(run)) throw new Error('Complete the quest goal before awarding its reward.');
        if (run.rewardSummary?.startedPaying) {
            return { run, recipients: run.finalRecipientIds || [], stars: Number(run.rewardSummary.starsPerRecipient) || stars };
        }
        const wanted = Array.isArray(recipientIds) ? recipientIds : run.finalRecipientIds || [];
        const recipients = wanted.filter((id) => (run.eligibleStudentIds || []).includes(id));
        if (!recipients.length) throw new Error('Select at least one recipient.');
        transaction.update(runRef, { finalRecipientIds: recipients, rewardSummary: { startedPaying: true, starsPerRecipient: stars }, updatedAt: serverTimestamp() });
        return { run, recipients, stars };
    });
}

function payQuestReward({ studentId, stars, actionId, runRef, type, eventId, completedBy }) {
    return runTransaction(db, async (transaction) => {
        const awardRef = awardRefOf(actionId, studentId);
        if ((await transaction.get(awardRef)).exists()) return;
        // A slow device must never pay after the quest was closed or undone on another one.
        const run = (await transaction.get(runRef)).data();
        if (run?.status !== 'active') throw new Error('This quest was closed on another device.');
        const score = await transaction.get(scoreRefOf(studentId));
        const student = await transaction.get(doc(db, dataPath('students'), studentId));
        if (!student.exists()) return;
        const year = state.getActiveSchoolYearKey();
        const teacher = { uid: state.get('currentUserId'), name: state.get('currentTeacherName') };
        if (score.exists()) transaction.update(scoreRefOf(studentId), { totalStars: increment(stars), ...monthlyStarsChange(transaction, studentId, score.data(), stars), gold: increment(stars) });
        else transaction.set(scoreRefOf(studentId), withActiveScoreYear({ totalStars: stars, monthlyStars: stars, lastMonthlyResetDate: getStartOfMonthString(), gold: stars, inventory: [], createdBy: student.data().createdBy || teacher }, year));
        transaction.set(awardRef, withSchoolYear({ studentId, classId: run.classId, teacherId: teacher.uid, stars, appliedStarCredit: stars, reason: 'special_quest', questType: type, eventId, actionId, date: run.dateKey, createdAt: serverTimestamp(), createdBy: { uid: completedBy, name: teacher.name } }, year));
    });
}

export async function completeQuestRun(event, { recipientIds, completedBy = state.get('currentUserId') } = {}) {
    const normalized = normalizeLegacyQuestEvent(event);
    const runRef = doc(db, dataPath('quest_event_runs'), questRunId(event.id));
    const { run, recipients, stars } = await claimQuestReward(runRef, { recipientIds, stars: Number(normalized.rewardSpec?.starsPerRecipient || 1) });
    const actionId = completionActionId(event.id, run.runVersion || 1);
    const actionRef = doc(db, dataPath('quest_event_actions'), actionId);
    await forEachChild(recipients, (studentId) => payQuestReward({ studentId, stars, actionId, runRef, type: normalized.type, eventId: event.id, completedBy }));
    await runTransaction(db, async (transaction) => {
        const freshRun = await transaction.get(runRef);
        if (!freshRun.exists()) throw new Error('Quest run not found.');
        const freshData = freshRun.data();
        if (freshData.status === 'completed') return;
        if (!canCompleteRun(freshData)) throw new Error('Quest goal is not complete.');
        const actionSnapshot = await transaction.get(actionRef);
        if (actionSnapshot.exists()) return;
        transaction.set(actionRef, withSchoolYear({ schemaVersion: 1, type: 'completion', eventId: event.id, runId: runRef.id, runVersion: freshData.runVersion, classId: freshData.classId, schoolYearKey: state.getActiveSchoolYearKey(), recipientIds: recipients, starsPerRecipient: stars, totalStars: stars * recipients.length, totalGold: stars * recipients.length, coreStatus: 'applied', effects: { guild: 'pending', familiars: 'pending' }, effectsVersion: IDEMPOTENT_EFFECTS_VERSION, createdBy: completedBy, createdAt: serverTimestamp() }, state.getActiveSchoolYearKey()));
        transaction.update(runRef, { status: 'completed', finalRecipientIds: recipients, completedBy, completedAt: serverTimestamp(), completionActionId: actionId, rewardSummary: { totalStars: stars * recipients.length, totalGold: stars * recipients.length }, updatedAt: serverTimestamp() });
    });
    const effectResults = await Promise.allSettled(recipients.map(async (studentId) => {
        await updateGuildScores(studentId, stars, 'special_quest', { idempotencyKey: questEffectKey(actionId, studentId) });
        await reconcileFamiliarLifecycle(studentId, { announce: true, source: 'special-quest' });
    }));
    if (effectResults.every((result) => result.status === 'fulfilled')) {
        await markQuestEffectsComplete(actionRef);
    }
    return { actionId, recipientIds: recipients, starsPerRecipient: stars, totalStars: stars * recipients.length };
}

const UNDO_TRIES = 3;
const goldLeft = (data) => getLiveYearGold(data || {}, getLiveYearGoldContextFromState(state));

/** Everyone holding this quest's reward: the saved list, plus any award row outside it. */
async function rewardHolders(actionId, recipientIds = []) {
    const awards = await getDocs(query(collection(db, dataPath('award_log')), where('actionId', '==', actionId)));
    const holding = awards.docs.map((item) => item.data().studentId);
    return { holding, everyone: [...new Set([...recipientIds, ...holding])] };
}

/** Finds whatever would stop an undo, before anything is taken from anybody. */
async function checkUndoPossible(holding, amount) {
    const uid = state.get('currentUserId');
    await Promise.all(holding.map(async (studentId) => {
        const [student, score] = await Promise.all([getDoc(doc(db, dataPath('students'), studentId)), getDoc(scoreRefOf(studentId))]);
        if (!student.exists() || !score.exists()) return; // Left the school: only the award row is removed.
        if (student.data().createdBy?.uid !== uid) throw new Error('Undo blocked: a recipient has moved to another teacher. Nothing was taken back.');
        if (goldLeft(score.data()) < amount) throw new Error('Undo blocked: a recipient has already spent part of this reward. Nothing was taken back.');
    }));
}

/** 'YYYY-MM' of a saved row: the month its stars were counted in. */
const monthKeyOf = (row) => monthStartOf(row?.createdAt?.toDate?.() || new Date()).slice(0, 7);

/** Takes one child's reward back, from the month it was given in. Once an undo has begun it always finishes, so this never refuses over Gold. */
function takeQuestRewardBack({ studentId, actionId, amount }) {
    return runTransaction(db, async (transaction) => {
        const awardRef = awardRefOf(actionId, studentId);
        const award = await transaction.get(awardRef);
        if (!award.exists()) return;
        const student = await transaction.get(doc(db, dataPath('students'), studentId));
        const score = await transaction.get(scoreRefOf(studentId));
        if (student.exists() && score.exists()) {
            const month = monthKeyOf(award.data());
            const inCounter = monthIsInCounter(score.data(), month);
            const historyRef = doc(db, dataPath(`student_scores/${studentId}/monthly_history`), month);
            const history = inCounter ? null : await transaction.get(historyRef);
            const filed = Boolean(history?.exists());
            transaction.update(scoreRefOf(studentId), {
                totalStars: increment(-amount),
                ...(inCounter ? { monthlyStars: increment(-amount) } : {}),
                // Tells every device to read this child's finished months again.
                ...(filed ? { historyChangedAt: serverTimestamp() } : {}),
                gold: Math.max(0, goldLeft(score.data()) - amount)
            });
            if (filed) transaction.update(historyRef, { stars: Math.max(0, (Number(history.data().stars) || 0) - amount) });
        }
        transaction.delete(awardRef);
    });
}

/**
 * Undo in three steps: check every child, mark the run "reversing", take the rewards back one child
 * at a time. If the connection drops in between, the run stays "reversing" (never "completed"), and
 * pressing the button again, or opening the app later, takes back only what is still left.
 */
export async function reverseQuestCompletion(eventId, { reversedBy = state.get('currentUserId') } = {}) {
    const runRef = doc(db, dataPath('quest_event_runs'), questRunId(eventId));
    const run = await readQuestRun(eventId);
    if (!run) throw new Error('Quest run not found.');
    const reverseId = reversalActionId(eventId, run.runVersion || 1);
    if (run.status === 'reversed') return { reversalActionId: reverseId };
    if (!['completed', 'reversing'].includes(run.status) || !run.completionActionId) throw new Error('Only a completed run can be undone.');
    const completionId = run.completionActionId;
    const actionSnapshot = await getDoc(doc(db, dataPath('quest_event_actions'), completionId));
    if (!actionSnapshot.exists()) throw new Error('Completion action not found.');
    const action = actionSnapshot.data();
    const reverseRef = doc(db, dataPath('quest_event_actions'), reverseId);
    const amount = Number(action.starsPerRecipient);
    const rewardMonth = monthKeyOf(action);

    let everyone = run.rewardSummary?.undoRecipientIds;
    if (run.status === 'completed') {
        const holders = await rewardHolders(completionId, action.recipientIds);
        await checkUndoPossible(holders.holding, amount);
        everyone = await runTransaction(db, async (transaction) => {
            const fresh = (await transaction.get(runRef)).data();
            // Another device began (or finished) the same undo: carry on with its list.
            if (fresh.status !== 'completed') return fresh.rewardSummary?.undoRecipientIds || holders.everyone;
            transaction.update(runRef, { status: 'reversing', rewardSummary: { ...(fresh.rewardSummary || {}), undoRecipientIds: holders.everyone }, updatedAt: serverTimestamp() });
            return holders.everyone;
        });
    }
    everyone = everyone || action.recipientIds || [];

    await forEachChild(everyone, (studentId) => takeQuestRewardBack({ studentId, actionId: completionId, amount }), { tries: UNDO_TRIES, button: 'Finish Undo' });
    await runTransaction(db, async (transaction) => {
        const existing = await transaction.get(reverseRef); if (existing.exists()) return;
        transaction.set(reverseRef, withSchoolYear({ schemaVersion: 1, type: 'reversal', eventId, runId: runRef.id, runVersion: run.runVersion, classId: run.classId, recipientIds: everyone, starsPerRecipient: amount, totalStars: -amount * everyone.length, totalGold: -amount * everyone.length, coreStatus: 'applied', effects: { guild: 'pending', familiars: 'pending' }, effectsVersion: IDEMPOTENT_EFFECTS_VERSION, reversesActionId: completionId, rewardMonth, createdBy: reversedBy, createdAt: serverTimestamp() }, state.getActiveSchoolYearKey()));
        transaction.update(runRef, { status: 'reversed', updatedAt: serverTimestamp() });
    });
    import('./ceremonyStarCheck.js').then((m) => m.forgetCeremonyStarVerdict(rewardMonth)).catch(() => {});
    const effectResults = await Promise.allSettled(everyone.map(async (studentId) => {
        await updateGuildScores(studentId, -amount, 'special_quest_reversal', { idempotencyKey: questEffectKey(reverseId, studentId), chapter: rewardMonth });
        await reconcileFamiliarLifecycle(studentId, { announce: false, source: 'special-quest-reversal' });
    }));
    if (effectResults.every((result) => result.status === 'fulfilled')) {
        await markQuestEffectsComplete(reverseRef);
    }
    return { reversalActionId: reverseId };
}

export function questEventForType(type, overrides = {}) {
    return createQuestEventDocument({ type, ...overrides });
}

const IDEMPOTENT_EFFECTS_VERSION = 2;

/** Stable per-action, per-student key so Guild Glory is applied exactly once. */
function questEffectKey(actionId, studentId) {
    return `quest_${actionId}_${studentId}`;
}

async function markQuestEffectsComplete(actionRef) {
    try {
        await updateDoc(actionRef, { 'effects.guild': 'complete', 'effects.familiars': 'complete', updatedAt: serverTimestamp() });
    } catch (error) {
        // Safe to leave pending: the retry below is idempotent per student.
        console.warn('Special Quest effects could not be marked complete:', error);
    }
}

let reconcileInFlight = null;
let reconcileWaitUnsubscribe = null;

/** Run the effect retry once students and the school year are hydrated. */
export function scheduleQuestEffectReconcile() {
    const ready = () => Boolean(state.getActiveSchoolYearKey()) && (state.get('allStudents') || []).length > 0;
    const run = () => reconcilePendingQuestEffects().catch((error) => console.warn('Special Quest effect retry failed:', error));
    if (ready()) {
        run();
        return;
    }
    if (reconcileWaitUnsubscribe) return;
    reconcileWaitUnsubscribe = state.subscribe(['allStudents', 'schoolYearState', 'allSchoolYears'], () => {
        if (!ready()) return;
        reconcileWaitUnsubscribe?.();
        reconcileWaitUnsubscribe = null;
        run();
    });
}

/** Retry non-critical effects after startup/class selection without replaying core rewards. */
export async function reconcilePendingQuestEffects() {
    if (reconcileInFlight) return reconcileInFlight;
    reconcileInFlight = runPendingQuestEffectReconcile().finally(() => { reconcileInFlight = null; });
    return reconcileInFlight;
}

/** An undo cut off half-way (connection lost, tab closed) is finished the next time the app opens. */
async function finishInterruptedUndos(year, ownClassIds) {
    const runs = await getDocs(query(collection(db, dataPath('quest_event_runs')), where('schoolYearKey', '==', year), where('status', '==', 'reversing')));
    for (const item of runs.docs) {
        if (!ownClassIds.has(item.data().classId)) continue;
        await reverseQuestCompletion(item.data().eventId).catch((error) => console.warn('Special Quest undo is still unfinished:', error));
    }
}

async function runPendingQuestEffectReconcile() {
    const year = state.getActiveSchoolYearKey();
    if (!year) return { processed: 0 };
    // Guild adapters resolve students from local state; before it is hydrated
    // they would silently no-op and the action would be marked complete.
    const knownStudentIds = new Set((state.get('allStudents') || []).map((student) => student.id));
    if (!knownStudentIds.size) return { processed: 0 };
    // Only the class owner may mark an action complete, so leave other
    // teachers' actions to them.
    const ownClassIds = new Set((state.get('allTeachersClasses') || []).map((item) => item.id));
    if (!ownClassIds.size) return { processed: 0 };
    await finishInterruptedUndos(year, ownClassIds);
    const snapshot = await getDocs(query(collection(db, dataPath('quest_event_actions')), where('schoolYearKey', '==', year)));
    let processed = 0;
    for (const actionDoc of snapshot.docs) {
        const action = actionDoc.data();
        if (action.effects?.guild === 'complete' && action.effects?.familiars === 'complete') continue;
        // Actions written before per-student idempotency already applied their
        // Glory in the completion flow; replaying them would double-count.
        if (Number(action.effectsVersion || 1) < IDEMPOTENT_EFFECTS_VERSION) continue;
        if (!ownClassIds.has(action.classId)) continue;
        const recipientIds = action.recipientIds || [];
        const results = await Promise.allSettled(recipientIds.map(async (studentId) => {
            if (!knownStudentIds.has(studentId)) return; // Student removed: nothing left to credit.
            const delta = Number(action.totalStars || 0) / Math.max(1, recipientIds.length);
            await updateGuildScores(studentId, delta, action.type === 'reversal' ? 'special_quest_reversal' : 'special_quest', { idempotencyKey: questEffectKey(actionDoc.id, studentId), chapter: action.rewardMonth || true });
            await reconcileFamiliarLifecycle(studentId, { announce: false, source: 'special-quest-retry' });
        }));
        if (results.every((result) => result.status === 'fulfilled')) {
            await markQuestEffectsComplete(doc(db, dataPath('quest_event_actions'), actionDoc.id));
            processed += 1;
        }
    }
    return { processed };
}
