// features/quietDragonPending.js — Quiet Dragon gifts waiting to be saved.
// A gift is written here (this browser's localStorage) before it is paid and removed once it is
// saved. If the save could not finish (no connection, or the app was updated mid-session and its
// files changed), the gift is not lost: the next time the app starts for the same teacher it is
// paid then. Paying is safe to repeat: the bounty keeps the heroes already paid.

const KEY = 'gcq.quietDragon.pendingGifts';
const KEEP_DAYS = 14;

export function readPendingGifts() {
    try {
        const list = JSON.parse(localStorage.getItem(KEY) || '[]');
        const fresh = Date.now() - KEEP_DAYS * 864e5;
        return Array.isArray(list) ? list.filter((g) => g && g.args?.sessionId && (g.at || 0) > fresh) : [];
    } catch {
        return [];
    }
}

function writePendingGifts(list) {
    try {
        if (list.length) localStorage.setItem(KEY, JSON.stringify(list));
        else localStorage.removeItem(KEY);
    } catch { /* private mode or full: the gift is still paid right now */ }
}

/** Keeps a gift until it is saved. `args` are payQuietDragonGift's arguments. */
export function keepPendingGift(args, teacherUid) {
    const list = readPendingGifts().filter((g) => g.args.sessionId !== args.sessionId);
    list.push({ args, teacherUid: teacherUid || null, at: Date.now() });
    writePendingGifts(list);
}

export function dropPendingGift(sessionId) {
    writePendingGifts(readPendingGifts().filter((g) => g.args.sessionId !== sessionId));
}

export function isChunkLoadError(error) {
    return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|text\/html/i
        .test(String(error?.message || error || ''));
}

/**
 * Pays every waiting gift of this teacher. `pay` is payQuietDragonGift.
 * @returns {Promise<number>} how many gifts were saved now
 */
export async function payPendingGifts(teacherUid, pay) {
    let saved = 0;
    for (const entry of readPendingGifts()) {
        if (entry.teacherUid && teacherUid && entry.teacherUid !== teacherUid) continue;
        try {
            const result = await pay(entry.args);
            if (result?.paid || result?.alreadyPaid) {
                dropPendingGift(entry.args.sessionId);
                saved += 1;
            }
        } catch (error) {
            console.warn('Quiet Dragon: a waiting gift could not be saved yet', error);
        }
    }
    return saved;
}
