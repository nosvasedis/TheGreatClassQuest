// features/homeworkFamilySync.js — makes sure every saved homework reaches the families.
// The server copies each saved homework to the Family Portal by itself (Cloud Function
// syncHomeworkToFamiliesOnSave, retried on failure) and marks it familySync.status 'done'.
// This quiet catch-up runs in the teacher's app: any recent homework the server has not marked
// done after a few minutes is handed to the server again. The teacher never sees an error for it.
import * as state from '../state.js';
import { canUseFeature } from '../utils/subscription.js';
import { syncQuestAssignmentToParentHomework } from '../utils/adminRuntime.js';

const GRACE_MS = 3 * 60 * 1000;          // the server usually finishes within seconds
const RECENT_MS = 14 * 24 * 60 * 60 * 1000;
const RETRY_STEPS_MS = [0, 60 * 1000, 5 * 60 * 1000, 20 * 60 * 1000];

const attempts = new Map();   // assignmentId -> { count, next }
let timer = null;
let running = false;

const createdMs = (a) => (a?.createdAt?.toMillis ? a.createdAt.toMillis()
    : a?.createdAt?.seconds ? a.createdAt.seconds * 1000 : 0);

/** The newest homework per class that this teacher set, still waiting to be marked synced. */
function waitingHomework(now) {
    const uid = state.get('currentUserId');
    const newest = new Map();
    (state.get('allQuestAssignments') || []).forEach((a) => {
        if (!a?.classId || a.createdBy?.uid !== uid) return;
        if (createdMs(a) > createdMs(newest.get(a.classId))) newest.set(a.classId, a);
    });
    return [...newest.values()].filter((a) => {
        const age = now - createdMs(a);
        if (!createdMs(a) || age < GRACE_MS || age > RECENT_MS) return false;
        if (a.familySync?.status === 'done') return false;
        const tried = attempts.get(a.id);
        return !tried || (tried.count < RETRY_STEPS_MS.length && now >= tried.next);
    });
}

async function run() {
    if (running) return;
    running = true;
    try {
        if (!canUseFeature('parentAccess') || state.get('currentUserRole') === 'secretary') return;
        const now = Date.now();
        for (const a of waitingHomework(now)) {
            const tried = attempts.get(a.id) || { count: 0, next: 0 };
            tried.count += 1;
            tried.next = Date.now() + (RETRY_STEPS_MS[tried.count] ?? Infinity);
            attempts.set(a.id, tried);
            try {
                await syncQuestAssignmentToParentHomework({ classId: a.classId, assignmentId: a.id });
            } catch (error) {
                console.warn('Homework family catch-up will try again later:', error?.message || error);
            }
        }
    } finally {
        running = false;
    }
}

/** Called whenever the teacher's homework list changes; checks again once the grace time is over. */
export function scheduleHomeworkFamilyCheck(delayMs = GRACE_MS + 15000) {
    clearTimeout(timer);
    timer = setTimeout(() => {
        run().finally(() => {
            // Something still waiting (a retry step ahead)? Look again later.
            if (waitingHomework(Date.now() + RETRY_STEPS_MS[1]).length) scheduleHomeworkFamilyCheck(RETRY_STEPS_MS[1]);
        });
    }, delayMs);
}
