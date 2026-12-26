// Hero of the Day, saved. Draws the hero (the rule: utils/heroTurn.mjs) and writes everything that
// belongs to the crown in one go: the blank diary page, the hero's +1, the class's turns and the used
// Mask. All of it or none of it, so a failed save costs nobody a turn or a Mask.
//
// `heroRotation.lastCrown` on the class is the lock: one crown per class and day, whichever computer
// asks and however often. Firebase comes in through the arguments; tested in tests/hero-crown.test.mjs.

import { drawHeroOfTheDay } from '../utils/heroTurn.mjs';
import { getYearScopedHeroOfDayWins, nextHeroOfDayWinWrite } from '../utils/yearLegend.js';
import { isAwaitingAdventurePage } from '../features/adventurePageCore.mjs';

/**
 * @param {object} transaction  a Firestore transaction: get, set, update
 * @param {object} options
 * @param {{ id: string, name: string, score: object|null }[]} options.present  the children here today, with the scores the app already holds
 * @returns {Promise<{ logId: string, heroStudentId?: string|null, already?: boolean, awaiting?: boolean }>}
 */
export async function crownInTransaction(transaction, {
    lessonDate, yearKey, yearContext, classRef, newPageRef, pageRefOf, scoreRefOf, studentRefOf,
    present, rosterIds, buildPage, newScore, serverTimestamp, increment, draw
}) {
    const classDoc = await transaction.get(classRef);
    const stored = classDoc.exists() ? (classDoc.data().heroRotation || {}) : {};
    let rotation = stored; let undo = null;
    if (stored.lastCrown?.date === lessonDate && stored.lastCrown.logId) {
        const page = await transaction.get(pageRefOf(stored.lastCrown.logId));
        if (page.exists()) return { already: true, logId: stored.lastCrown.logId, awaiting: isAwaitingAdventurePage(page.data()) };
        // Deleting today's page permits a redraw, not two awards. Older crowns have no
        // receipt to undo safely (no way to know if a Mask bought the turn).
        undo = stored.lastCrown.undo;
        if (!undo || (undo.yearKey || null) !== (yearKey || null)) return { already: true, logId: null, awaiting: false };
        rotation = undo.rotation;
    }

    const ids = [...new Set([...present.map((child) => child.id), ...(undo?.winner ? [undo.winner] : [])])];
    const snapshots = await Promise.all(ids.map((id) => transaction.get(scoreRefOf(id))));
    const read = new Map(ids.map((id, i) => [id, snapshots[i]]));
    const data = (id) => read.get(id)?.data() || {};
    const wins = (id) => getYearScopedHeroOfDayWins(data(id), yearContext);
    const willUndo = undo?.winner && read.get(undo.winner)?.exists();
    if (undo?.winner) {
        const id = undo.winner; const score = data(id);
        const child = await transaction.get(studentRefOf(id));
        // A transfer, an intervening crown, a reset or a new Mask makes a refund ambiguous.
        // Recreate only the requested page with its original winner, never someone else's award.
        if (!child.exists() || child.data().classId !== classRef.id ||
            child.data().createdBy?.uid !== classDoc.data()?.createdBy?.uid || !rosterIds.includes(id) ||
            !willUndo || score.lastHeroCrownLogId !== stored.lastCrown.logId ||
            (yearKey && score.heroOfDayWinsYearKey !== yearKey) || wins(id) < 1 ||
            (undo.usedMask && score.pendingHeroStatus === true)) {
            const oldRef = pageRefOf(stored.lastCrown.logId);
            transaction.set(oldRef, buildPage(undo.name, id));
            return { already: true, logId: oldRef.id, awaiting: true };
        }
    }
    const effectiveWins = (id) => Math.max(0, wins(id) - (willUndo && id === undo.winner ? 1 : 0));
    const turn = drawHeroOfTheDay({
        presentIds: present.map((child) => child.id), rosterIds, rotation,
        crowns: Object.fromEntries(present.map(({ id }) => [id, effectiveWins(id)])),
        maskIds: present.filter(({ id }) => data(id).pendingHeroStatus === true || (willUndo && id === undo.winner && undo.usedMask)).map(({ id }) => id),
        yearKey, ...(draw ? { draw } : {})
    });
    const heroStudentId = turn.heroId;

    // Everything has been read; now everything is written.
    const heroName = present.find((child) => child.id === heroStudentId)?.name || 'The Class Team';
    transaction.set(newPageRef, buildPage(heroName, heroStudentId));
    if (classDoc.exists()) {
        // Keep only one day's pre-draw state; never nest receipts from earlier days.
        const before = { ...rotation }; delete before.lastCrown; delete before.updatedAt;
        const receipt = { rotation: before, winner: heroStudentId, name: heroName, usedMask: turn.usedMask, yearKey: yearKey || null };
        transaction.update(classRef, {
            heroRotation: { ...(turn.rotation || rotation), lastCrown: { date: lessonDate, logId: newPageRef.id, undo: receipt }, updatedAt: serverTimestamp() }
        });
    }
    if (willUndo && undo.winner !== heroStudentId) {
        const patch = { lastHeroCrownLogId: null };
        if (wins(undo.winner) > 0) patch.heroOfDayWins = effectiveWins(undo.winner);
        if (undo.usedMask) patch.pendingHeroStatus = true;
        transaction.update(scoreRefOf(undo.winner), patch);
    }
    if (heroStudentId) {
        const scoreRef = scoreRefOf(heroStudentId);
        const scoreDoc = read.get(heroStudentId);
        if (scoreDoc.exists()) {
            const win = nextHeroOfDayWinWrite(scoreDoc.data() || {}, yearContext);
            transaction.update(scoreRef, {
                lastHeroCrownLogId: newPageRef.id,
                heroOfDayWins: willUndo && undo.winner === heroStudentId
                    ? effectiveWins(heroStudentId) + 1 : (win.increment ? increment(1) : win.heroOfDayWins),
                ...(win.heroOfDayWinsYearKey ? { heroOfDayWinsYearKey: win.heroOfDayWinsYearKey } : {}),
                ...(turn.usedMask ? { pendingHeroStatus: false } : {})
            });
        } else {
            transaction.set(scoreRef, newScore({
                lastHeroCrownLogId: newPageRef.id,
                heroOfDayWins: 1,
                ...(yearContext.activeYearKey ? { heroOfDayWinsYearKey: yearContext.activeYearKey } : {})
            }), { merge: true });
        }
    }
    return { logId: newPageRef.id, heroStudentId };
}
