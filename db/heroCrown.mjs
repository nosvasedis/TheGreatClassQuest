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
    lessonDate, yearKey, yearContext, classRef, newPageRef, pageRefOf, scoreRefOf,
    present, rosterIds, buildPage, newScore, serverTimestamp, increment, draw
}) {
    const classDoc = await transaction.get(classRef);
    const rotation = classDoc.exists() ? (classDoc.data().heroRotation || {}) : {};
    if (rotation.lastCrown?.date === lessonDate && rotation.lastCrown.logId) {
        // A page the teacher deleted frees the day again.
        const page = await transaction.get(pageRefOf(rotation.lastCrown.logId));
        if (page.exists()) return { already: true, logId: rotation.lastCrown.logId, awaiting: isAwaitingAdventurePage(page.data()) };
    }

    // The app's copy says who may wear a Mask; the database has the last word.
    const read = new Map();
    const maybeMasked = present.filter((child) => child.score?.pendingHeroStatus === true).map((child) => child.id);
    for (const id of maybeMasked) read.set(id, await transaction.get(scoreRefOf(id)));
    const turn = drawHeroOfTheDay({
        presentIds: present.map((child) => child.id),
        rosterIds,
        rotation,
        // This year's crowns are already counted on each score: no extra reads.
        crowns: Object.fromEntries(present.map((child) => [child.id, getYearScopedHeroOfDayWins(child.score || {}, yearContext)])),
        maskIds: maybeMasked.filter((id) => read.get(id).exists() && read.get(id).data().pendingHeroStatus === true),
        yearKey,
        ...(draw ? { draw } : {})
    });
    const heroStudentId = turn.heroId;
    if (heroStudentId && !read.has(heroStudentId)) read.set(heroStudentId, await transaction.get(scoreRefOf(heroStudentId)));

    // Everything has been read; now everything is written.
    const heroName = present.find((child) => child.id === heroStudentId)?.name || 'The Class Team';
    transaction.set(newPageRef, buildPage(heroName, heroStudentId));
    if (classDoc.exists()) {
        transaction.update(classRef, {
            heroRotation: { ...(turn.rotation || rotation), lastCrown: { date: lessonDate, logId: newPageRef.id }, updatedAt: serverTimestamp() }
        });
    }
    if (heroStudentId) {
        const scoreRef = scoreRefOf(heroStudentId);
        const scoreDoc = read.get(heroStudentId);
        if (scoreDoc.exists()) {
            const win = nextHeroOfDayWinWrite(scoreDoc.data() || {}, yearContext);
            transaction.update(scoreRef, {
                heroOfDayWins: win.increment ? increment(1) : win.heroOfDayWins,
                ...(win.heroOfDayWinsYearKey ? { heroOfDayWinsYearKey: win.heroOfDayWinsYearKey } : {}),
                ...(turn.usedMask ? { pendingHeroStatus: false } : {})
            });
        } else {
            transaction.set(scoreRef, newScore({
                heroOfDayWins: 1,
                ...(yearContext.activeYearKey ? { heroOfDayWinsYearKey: yearContext.activeYearKey } : {})
            }), { merge: true });
        }
    }
    return { logId: newPageRef.id, heroStudentId };
}
