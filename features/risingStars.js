// /features/risingStars.js
// The reigning Rising Star: the hero crowned Rising Star at last month's Ceremony of the
// Month wears the honour for the whole of this month, like the reigning Prodigy.
// Read from the class's finished ceremony snapshot (publicSequence.risingStar), so the
// badge only appears once the ceremony has actually crowned them, never before (no spoilers).
// One read per class per month per session; a class that has not watched its ceremony
// yet is asked again later, so the badge arrives the moment the ceremony ends.

import * as state from '../state.js';
import { db, doc, getDoc } from '../firebase.js';
import { dataPath } from '../utils/tenant.mjs';

const found = new Map(); // `${classId}|${monthKey}` -> star | null
const pending = new Map(); // same key -> Promise

/** The month whose ceremony crowned this month's reigning Rising Star: { monthKey, monthName }. */
export function risingStarMonth(now = new Date()) {
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return {
        monthKey: `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`,
        monthName: prev.toLocaleString('en-GB', { month: 'long' })
    };
}

function classRecord(classId, monthKey) {
    const c = (state.get('allSchoolClasses') || []).find((x) => x.id === classId)
        || (state.get('allTeachersClasses') || []).find((x) => x.id === classId);
    return c?.ceremonyHistory?.[monthKey] || null;
}

function shape(star, monthName) {
    if (!star || !star.id) return null;
    return {
        id: star.id,
        name: star.name || '',
        gain: Number(star.gain) || 0,
        starfalls: Number(star.starfalls) || 0,
        monthName
    };
}

/**
 * True once this class has watched last month's Ceremony. Last month's honours
 * (Prodigy, Co-Prodigy, Rising Star) stay hidden until then, so no badge spoils it.
 */
export function ceremonyCrownedClass(classId, now = new Date()) {
    if (!classId) return false;
    return Boolean(classRecord(classId, risingStarMonth(now).monthKey)?.complete);
}

/** Keeps only the classes whose Ceremony has crowned last month's winners. */
export function onlyCrownedClasses(byClass = {}, now = new Date()) {
    const out = {};
    Object.entries(byClass || {}).forEach(([classId, value]) => {
        if (ceremonyCrownedClass(classId, now)) out[classId] = value;
    });
    return out;
}

/** What is known right now: the star, null (none), or undefined (not read yet). */
export function peekRisingStar(classId, now = new Date()) {
    const { monthKey } = risingStarMonth(now);
    const key = `${classId}|${monthKey}`;
    return found.has(key) ? found.get(key) : undefined;
}

/** True when this hero is their class's reigning Rising Star (from what is already known). */
export function isReigningRisingStar(classId, studentId, now = new Date()) {
    const star = peekRisingStar(classId, now);
    return Boolean(star && star.id === studentId);
}

/** The reigning Rising Star of one class: { id, name, gain, starfalls, monthName } or null. */
export async function getRisingStar(classId, now = new Date()) {
    if (!classId) return null;
    const { monthKey, monthName } = risingStarMonth(now);
    const key = `${classId}|${monthKey}`;
    if (found.has(key)) return found.get(key);
    // Not crowned yet (the ceremony has not been watched): ask again next time.
    const record = classRecord(classId, monthKey);
    if (!record?.complete) return null;
    if (pending.has(key)) return pending.get(key);
    const read = (async () => {
        try {
            const snapId = record.snapshotId || `${classId}__${monthKey}`;
            const snap = await getDoc(doc(db, dataPath('ceremony_snapshots'), snapId));
            const data = snap.exists() ? snap.data() : null;
            const star = data && data.mode !== 'growth_festival'
                ? shape(data.publicSequence?.risingStar, monthName)
                : null;
            found.set(key, star);
            return star;
        } catch (error) {
            console.warn('Rising Star could not be read:', error);
            return null;
        } finally {
            pending.delete(key);
        }
    })();
    pending.set(key, read);
    return read;
}

/** Several classes at once: { [classId]: star } (classes without one are left out). */
export async function getRisingStars(classIds = [], now = new Date()) {
    const ids = [...new Set(classIds.filter(Boolean))];
    const stars = await Promise.all(ids.map((id) => getRisingStar(id, now)));
    const out = {};
    ids.forEach((id, i) => { if (stars[i]) out[id] = stars[i]; });
    return out;
}

/** The ceremony that just ended tells us directly, so every badge appears without a read. */
export function noteRisingStarCrowned(classId, monthKey, star) {
    if (!classId || !monthKey) return;
    const [y, m] = monthKey.split('-').map(Number);
    const monthName = new Date(y, m - 1, 1).toLocaleString('en-GB', { month: 'long' });
    found.set(`${classId}|${monthKey}`, shape(star, monthName));
}
