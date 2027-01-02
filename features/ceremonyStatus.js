// /features/ceremony.js's start-up half: the crown that rises behind the Home cloud while a ceremony waits.
// Small and eager on purpose; the ceremony itself (features/ceremony.js) loads when it is opened.
import * as state from '../state.js';
import { resolvePendingCeremonyMonth } from './ceremonyDomain.js';
import { getCeremonyStarVerdict, ensureCeremonyStarVerdict } from './ceremonyStarCheck.js';
import { setCloudSign } from '../ui/cloudSigns.js';

export function getCeremonyMonthBounds(monthKey) {
    const [year, month] = String(monthKey || '').split('-').map(Number);
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);
    return { monthStart, monthEnd };
}

export function normalizeCreatedAt(value) {
    if (!value) return null;
    if (typeof value.toDate === 'function') return value.toDate();
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function existedByMonthEnd(record, monthKey) {
    const createdAt = normalizeCreatedAt(record?.createdAt);
    if (!createdAt) return true;
    return createdAt <= getCeremonyMonthBounds(monthKey).monthEnd;
}


/** Which ceremony (if any) the selected class is waiting for: { monthKey, monthName, growth } or null. */
function awaitedCeremony() {
    const currentClassId = state.get('globalSelectedClassId');
    if (!currentClassId) return null;

    const classData = state.get('allSchoolClasses').find(c => c.id === currentClassId);
    if (!classData) return null;

    const pending = resolvePendingCeremonyMonth(new Date());
    if (!pending) return null;

    const history = classData.ceremonyHistory || {};
    const isComplete = history[pending.monthKey] && history[pending.monthKey].complete;

    if (isComplete || !existedByMonthEnd(classData, pending.monthKey)) return null;
    // No stars that month (undone test stars included) means no ceremony to call for.
    const verdict = getCeremonyStarVerdict(currentClassId, pending.monthKey);
    if (verdict === undefined) {
        ensureCeremonyStarVerdict(currentClassId, pending.monthKey).then((hasStars) => {
            if (hasStars && state.get('globalSelectedClassId') === currentClassId) updateCeremonyStatus();
        });
        return null;
    }
    if (verdict !== true) return null;
    // Same rule as the Home ceremony badge (features/home.js ceremonyPillHtml).
    return { ...pending, growth: classData.questLevel === 'Pre-Junior' };
}

/** The crown (or the Growth Festival's flower) behind the Home cloud while a ceremony waits. */
export function updateCeremonyStatus() {
    const awaited = awaitedCeremony();
    setCloudSign('ceremony', awaited && !awaited.growth ? awaited : null);
    setCloudSign('festival', awaited?.growth ? awaited : null);
}
