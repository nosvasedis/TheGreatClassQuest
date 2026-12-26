import {
    db,
    doc,
    runTransaction,
    serverTimestamp,
    collection
} from '../../firebase.js';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { LEGENDARY_ARTIFACTS } from '../../features/powerUps.js';
import { canUseFeature } from '../../utils/subscription.js';
import { withActiveScoreYear, withSchoolYear } from '../../utils/schoolYear.js';
import { getLiveYearGold, getLiveYearGoldContextFromState } from '../../utils/yearGold.js';
import { PUBLIC_DATA_PATH as publicDataPath } from '../../utils/tenant.mjs';
import { rollMonthlyStars } from './monthlyStars.js';


function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function pickRandom(items, count) {
    if (!Array.isArray(items) || items.length === 0 || count <= 0) return [];
    return shuffleArray([...items]).slice(0, Math.min(count, items.length));
}

function buildWheelLogPayload({ studentId, classId, deltaStars = 0, deltaGold = 0, artifactsGranted = 0, artifactsRemoved = 0, note = '' }) {
    const ds = Number(deltaStars);
    return withSchoolYear({
        studentId,
        classId,
        teacherId: state.get('currentUserId'),
        stars: 0,
        appliedStarCredit: Number.isFinite(ds) ? ds : 0,
        reason: deltaStars < 0 ? 'wheel_curse' : 'wheel_fortune',
        note: String(note || '').trim() || 'Wheel of Fortune',
        date: utils.getTodayDateString(),
        createdAt: serverTimestamp(),
        createdBy: { uid: state.get('currentUserId'), name: state.get('currentTeacherName') },
        wheel: {
            deltaStars,
            deltaGold,
            artifactsGranted,
            artifactsRemoved
        }
    }, state.getActiveSchoolYearKey());
}

function ensureScoreDoc(transaction, scoreRef, studentId, existing) {
    if (existing) return existing;
    const init = {
        totalStars: 0,
        monthlyStars: 0,
        gold: 0,
        inventory: [],
        starsByReason: {},
        heroLevel: 0,
        heroSkills: [],
        pendingSkillChoice: false,
        lastMonthlyResetDate: utils.getStartOfMonthString(),
        createdBy: { uid: state.get('currentUserId'), name: state.get('currentTeacherName') }
    };
    transaction.set(scoreRef, withActiveScoreYear(init, state.getActiveSchoolYearKey()));
    return init;
}

export async function applyWheelStudentEffects({
    classId,
    students = [],
    count = 0,
    starsDelta = 0,
    goldDelta = 0,
    artifactsGrantCount = 0,
    artifactsRemoveCount = 0,
    note = ''
}) {
    const selected = pickRandom(students, count);
    if (selected.length === 0) {
        return {
            affectedStudents: [],
            starsDelta: 0,
            goldDelta: 0,
            artifactsGranted: 0,
            artifactsRemoved: 0
        };
    }

    const affectedStudentIds = selected.map(s => s.id);
    const totalStarsDelta = starsDelta * affectedStudentIds.length;
    const totalGoldDelta = goldDelta * affectedStudentIds.length;

    let artifactsGranted = 0;
    let artifactsRemoved = 0;
    // Gold can't go below 0, so a loss reports what was really taken.
    let goldApplied = 0;
    /** @type {Array<{id:string, name:string, icon:string, description:string}>} */
    const grantedArtifactsList = [];

    await runTransaction(db, async (transaction) => {
        goldApplied = 0;
        artifactsGranted = 0;
        artifactsRemoved = 0;
        grantedArtifactsList.length = 0;
        const scoreSnapshots = new Map();
        for (const studentId of affectedStudentIds) {
            const scoreRef = doc(db, `${publicDataPath}/student_scores`, studentId);
            const scoreSnap = await transaction.get(scoreRef);
            scoreSnapshots.set(studentId, { scoreRef, scoreSnap });
        }

        for (const studentId of affectedStudentIds) {
            const { scoreRef, scoreSnap } = scoreSnapshots.get(studentId) || {};
            if (!scoreRef || !scoreSnap) continue;
            const scoreData = ensureScoreDoc(transaction, scoreRef, studentId, scoreSnap.exists() ? scoreSnap.data() : null);

            const currentTotalStars = Number(scoreData.totalStars) || 0;
            // This month's count: a counter still holding last month is filed first.
            const monthRoll = starsDelta !== 0 && scoreSnap.exists()
                ? rollMonthlyStars(transaction, studentId, scoreData)
                : { base: Number(scoreData.monthlyStars) || 0, fields: {} };
            const currentMonthlyStars = monthRoll.base;
            const currentGold = getLiveYearGold(scoreData, getLiveYearGoldContextFromState(state));
            const currentInventory = Array.isArray(scoreData.inventory) ? [...scoreData.inventory] : [];

            const next = {};

            if (starsDelta !== 0) {
                const nextTotal = Math.max(0, currentTotalStars + starsDelta);
                const nextMonthly = Math.max(0, currentMonthlyStars + starsDelta);
                next.totalStars = nextTotal;
                next.monthlyStars = nextMonthly;
                Object.assign(next, monthRoll.fields);
            }

            if (goldDelta !== 0) {
                next.gold = Math.max(0, currentGold + goldDelta);
                goldApplied += next.gold - currentGold;
            }

            let nextInventory = currentInventory;

            if (artifactsGrantCount > 0) {
                for (let i = 0; i < artifactsGrantCount; i++) {
                    const prizes = LEGENDARY_ARTIFACTS.filter((a) => !a.elite || canUseFeature('eliteAI'));
                    const pick = prizes[Math.floor(Math.random() * prizes.length)];
                    if (!pick) continue;
                    nextInventory = [...nextInventory, {
                        id: pick.id,
                        name: pick.name,
                        image: null,
                        icon: pick.icon || null,
                        description: pick.description,
                        acquiredAt: new Date().toISOString()
                    }];
                    grantedArtifactsList.push({ id: pick.id, name: pick.name, icon: pick.icon || '🎒', description: pick.description, studentId });
                    artifactsGranted += 1;
                }
            }

            if (artifactsRemoveCount > 0 && nextInventory.length > 0) {
                const removeCount = Math.min(artifactsRemoveCount, nextInventory.length);
                const indices = shuffleArray([...Array(nextInventory.length).keys()]).slice(0, removeCount).sort((a, b) => b - a);
                const mutable = [...nextInventory];
                for (const idx of indices) {
                    mutable.splice(idx, 1);
                    artifactsRemoved += 1;
                }
                nextInventory = mutable;
            }

            if (artifactsGrantCount > 0 || artifactsRemoveCount > 0) {
                next.inventory = nextInventory;
            }

            if (Object.keys(next).length > 0) {
                transaction.update(scoreRef, next);
            }

            if (starsDelta !== 0) {
                const logRef = doc(collection(db, `${publicDataPath}/award_log`));
                transaction.set(logRef, buildWheelLogPayload({
                    studentId,
                    classId,
                    deltaStars: starsDelta,
                    deltaGold: goldDelta,
                    artifactsGranted: artifactsGrantCount,
                    artifactsRemoved: artifactsRemoveCount,
                    note
                }));
            }
        }
    });

    return {
        affectedStudents: affectedStudentIds,
        starsDelta: totalStarsDelta,
        goldDelta: goldDelta < 0 ? goldApplied : totalGoldDelta,
        artifactsGranted,
        artifactsRemoved,
        grantedArtifacts: grantedArtifactsList
    };
}

/**
 * Moves the class on this month's Team Quest map. `floor` is the lowest the bonus may reach:
 * 0 by default (gifts only), or minus the heroes' own stars for a setback, so the map never
 * goes back past its start. A setback never raises a bonus that is already below the floor.
 */
export async function applyClassQuestBonusDelta(classId, delta, note = '', { floor = 0 } = {}) {
    if (!classId || !delta) {
        return { classQuestDelta: 0, description: '' };
    }

    const monthKey = utils.getMonthKey(new Date());
    const classRef = doc(db, `${publicDataPath}/classes`, classId);

    let appliedDelta = 0;

    await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(classRef);
        if (!snap.exists()) return;
        const data = snap.data() || {};
        const current = Number(data.teamQuestBonuses?.[monthKey]) || 0;
        const low = Math.min(0, Number(floor) || 0);
        const next = delta < 0 ? Math.min(current, Math.max(low, current + delta)) : current + delta;
        appliedDelta = next - current;
        if (appliedDelta === 0) return;
        transaction.update(classRef, {
            [`teamQuestBonuses.${monthKey}`]: next,
            lastWheelQuestBonusAt: serverTimestamp(),
            lastWheelQuestBonusNote: String(note || '').slice(0, 160)
        });
    });

    return { classQuestDelta: appliedDelta };
}

export function pickWheelStudents(students, count) {
    return pickRandom(students, count);
}

