// utils/updateArrival.mjs
// The note the old version leaves for the new one across the update's reload (ui/appUpdate.js): where the teacher
// was, so the app opens there again, and that the valley is already on screen, so the loading film goes on in it
// instead of starting over. Good for one opening, and only for a minute: a later refresh is an ordinary one.

const KEY = 'gcq-update-arrival';
const FRESH_MS = 60 * 1000;

function box() {
    try { return window.sessionStorage; } catch { return null; }
}

export function leaveUpdateNote(place = {}, now = Date.now()) {
    try { box()?.setItem(KEY, JSON.stringify({ ...place, at: now })); } catch { /* storage blocked: an ordinary opening */ }
}

/** The note as it lies in the storage, taken away as it is read; null when there is none or it is old. */
export function takeUpdateNote(now = Date.now()) {
    try {
        const raw = box()?.getItem(KEY);
        if (!raw) return null;
        box().removeItem(KEY);
        const note = JSON.parse(raw);
        const age = now - Number(note?.at);
        return age >= 0 && age < FRESH_MS ? note : null;
    } catch {
        return null;
    }
}

let note;
/** The note this page was opened with. Read once, so everyone who asks gets the same answer. */
export function updateArrival() {
    if (note === undefined) note = takeUpdateNote();
    return note;
}
