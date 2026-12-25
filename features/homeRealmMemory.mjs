// Where this device last showed each class's balloon over the Home village, one month at a time, so that the next
// look shows the stretch it has flown since. The map keeps its own memory (questWorld/raceMemory.mjs): a look at Home
// never uses up the race a class is waiting for there. Pure, apart from the store it is given.
const STORE_KEY = 'gcq-home-realm-seen';
/** Less than this (% of the goal) cannot be seen, so it waits for the next look. */
export const SMALLEST_FLIGHT = 0.4;

const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const monthOf = (now) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

/** { classId: reach } as last shown this month. */
export function readSeen(now = new Date(), box = store()) {
    try {
        const kept = JSON.parse(box?.getItem(STORE_KEY) || 'null');
        return kept?.month === monthOf(now) && kept.at && typeof kept.at === 'object' ? kept.at : {};
    } catch { return {}; }
}

/** Remembers the balloons just shown. A step too small to see is left for later. */
export function keepSeen(shown, now = new Date(), box = store()) {
    const at = { ...readSeen(now, box) };
    let changed = false;
    Object.entries(shown).forEach(([id, reach]) => {
        if (!Number.isFinite(reach)) return;
        const step = at[id] == null ? Infinity : reach - at[id];
        if (step >= SMALLEST_FLIGHT || step < 0) { at[id] = reach; changed = true; }
    });
    if (!changed || !box) return at;
    try { box.setItem(STORE_KEY, JSON.stringify({ month: monthOf(now), at })); } catch { /* a full device only loses the flight */ }
    return at;
}
