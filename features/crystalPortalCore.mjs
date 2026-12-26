// features/crystalPortalCore.mjs
// The Crystal Portal: the goal at the end of the Team Quest road (100% of a class's
// own monthly goal). Pure rules for the Portal's own place on the map (features/questWorld/places/):
// who has stepped through this month and in what order, and how often each party opened
// the Portal this school year. No DOM, no state.
// Covered by tests/crystal-portal.test.mjs.

function num(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
}

function pct(party) {
    return Math.max(0, num(party?.progress));
}

/**
 * Stepped through this month. With a Portal status (features/questRanksCore.mjs) the runes
 * decide; without one (older callers, the preview) a full goal is enough.
 */
export function isThrough(party) {
    return party?.portal ? Boolean(party.portal.open) : pct(party) >= 100;
}

/** A Firestore Timestamp, Date, millis or ISO string as millis (null when unknown). */
export function toMillis(value) {
    if (value == null || value === '') return null;
    if (typeof value?.toMillis === 'function') return value.toMillis();
    if (typeof value?.toDate === 'function') return value.toDate().getTime();
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.getTime();
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
}

function monthKeyOf(ms) {
    const d = new Date(ms);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Stepping-through time for this month only (a completion from an older month is ignored). */
export function completedThisMonth(completedAt, monthKey) {
    const ms = toMillis(completedAt);
    return ms != null && monthKeyOf(ms) === monthKey ? ms : null;
}

/**
 * Parties that reached the Portal, in the order they stepped through: the recorded
 * time first (earliest wins), then any without a time yet by progress.
 */
export function orderThroughPortal(parties = [], monthKey) {
    return parties
        .filter((p) => isThrough(p))
        .map((p) => ({ ...p, throughAt: completedThisMonth(p.completedAt, monthKey) }))
        .sort((a, b) => {
            if (a.throughAt != null && b.throughAt != null) return a.throughAt - b.throughAt;
            if (a.throughAt != null) return -1;
            if (b.throughAt != null) return 1;
            return pct(b) - pct(a) || String(a.name || '').localeCompare(String(b.name || ''));
        })
        .map((p, index) => ({ ...p, order: index + 1, first: index === 0 && p.throughAt != null }));
}

/**
 * Each party's Portal year: one cell per month (true when it stepped through that month),
 * from the quest_history records plus this month's live progress.
 */
export function buildKeepers(parties = [], history = [], monthKeys = [], currentMonthKey = '') {
    const done = new Set((history || [])
        .filter((row) => row && row.classId && row.monthKey)
        .map((row) => `${row.classId}|${row.monthKey}`));
    return parties
        .map((p) => {
            const months = monthKeys.map((monthKey) => ({
                monthKey,
                done: done.has(`${p.id}|${monthKey}`) || (monthKey === currentMonthKey && isThrough(p)),
                current: monthKey === currentMonthKey
            }));
            return { ...p, months, count: months.filter((m) => m.done).length };
        })
        .sort((a, b) => b.count - a.count || pct(b) - pct(a) || String(a.name || '').localeCompare(String(b.name || '')));
}
