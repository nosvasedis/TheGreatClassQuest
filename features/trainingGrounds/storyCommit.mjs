import { storyGameState, recordRound } from '../trainingGroundsCore.mjs';
import { milestoneReceipt, pendingPath } from './milestones.mjs';

// The rules require a parent already on disk before a chapter is created. Bootstrap only its
// owner, never a sentence or a knot: a failed first save therefore leaves no half-written page.
export async function commitStoryPage({ run, storyRef, pageRef, classRef, expectedPage, expectedSentence,
    sentence, word, teacher, timestamp, now, today, classId, students, attendance, yearKey, mayNeedParent }) {
    if (mayNeedParent) await run(async (tx) => {
        if (!(await tx.get(storyRef)).exists()) tx.set(storyRef, { createdBy: teacher });
    });
    return run(async (tx) => {
        const [storySnap, pageSnap, classSnap] = await Promise.all([tx.get(storyRef), tx.get(pageRef), tx.get(classRef)]);
        if (!storySnap.exists() || !classSnap.exists()) throw new Error('Story or class unavailable');
        if (pageSnap.exists()) return { saved: true, replay: true };
        const before = storySnap.data();
        if ((before.currentPageId || '') !== expectedPage || (before.currentSentence || '') !== expectedSentence) {
            throw new Error('The active page changed before this page could be saved.');
        }
        const round = recordRound('story', storyGameState(classSnap.data().trainingGrounds, before), { today, success: true });
        const pending = milestoneReceipt({ outcome: round, today, classId, students, attendance, yearKey, teacherId: teacher.uid });
        const game = { ...round.next, savedAt: now };
        tx.update(classRef, { 'trainingGrounds.story': game, ...(pending ? { [pendingPath('story', pending.round)]: pending } : {}) });
        tx.update(storyRef, { currentSentence: sentence, currentImageUrl: null, currentImageBase64: null, currentPageId: pageRef.id,
            currentWord: word, storyAdditionsCount: (Number(before.storyAdditionsCount) || 0) + 1, updatedAt: timestamp });
        tx.set(pageRef, { sentence, word, imageUrl: null, createdAt: timestamp, createdBy: { uid: teacher.uid, name: teacher.name } });
        return { saved: true, game, pending };
    });
}
