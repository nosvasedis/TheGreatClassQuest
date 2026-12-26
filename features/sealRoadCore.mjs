// features/sealRoadCore.mjs — where on the Team Quest road this month's Hero Seals were pressed.
//
// A seal remembers its day; the class's stars up to that day say how far along the road the party stood.
// The map (features/worldMap.js) sets a wayside stone there, the Party Book and the class's own page
// (features/sealScene.js) mark the same spots. Pure. Tests: tests/seal-road.test.mjs.

import { getAwardLogMonthlyStarCredit } from './awardLogReasonMeta.js';
import { getSeal, isQuietSeal, sealDateKey } from './heroSealsCore.mjs';

/** Seals closer together than this share of the road stand on one stone. */
const STONE_GAP = 6;

/** The class's stars of each day, from its award log. */
export function starsByDay(logs = []) {
    const days = new Map();
    logs.forEach((log) => {
        const day = sealDateKey(log.date || log.createdAt);
        if (day) days.set(day, (days.get(day) || 0) + getAwardLogMonthlyStarCredit(log));
    });
    return days;
}

/**
 * This month's seals of one class, in the order they were pressed. Seals about marks or an absence are left out,
 * and so are the ones found later in the year's records: nobody stood on the road for those.
 * @param {{ students: object[], scoreOf: (id: string) => object, days: Map<string, number>, reach: number, monthKey: string }} facts
 *   days = starsByDay(this month's award log); reach = how far the party is now (%)
 * @returns {{ studentId: string, name: string, avatar: string, sealId: string, date: string, found: number, at: number }[]}
 */
export function sealsOnRoad({ students = [], scoreOf = () => null, days = new Map(), reach = 0, monthKey = '' } = {}) {
    const stars = [...days.entries()].filter(([day]) => !monthKey || day.startsWith(`${monthKey}-`));
    const total = stars.reduce((n, [, stars]) => n + Math.max(0, stars), 0);
    const now = Math.min(100, Math.max(0, Number(reach) || 0));
    const standing = (date) => {
        if (!(total > 0)) return 0;
        return now * (stars.filter(([day]) => day <= date).reduce((n, [, stars]) => n + Math.max(0, stars), 0) / total);
    };
    return students.flatMap((student) => Object.entries(scoreOf(student.id)?.heroSeals?.earned || {})
        .filter(([id, press]) => getSeal(id) && !isQuietSeal(id) && !press?.late && String(press?.date || '').startsWith(monthKey))
        .map(([id, press]) => ({ studentId: student.id, name: student.name || '', avatar: student.avatar || '', sealId: id, date: press.date, found: Number(press.found) || 0, at: standing(press.date) })))
        .sort((a, b) => (a.date === b.date ? a.found - b.found : a.date < b.date ? -1 : 1));
}

/**
 * The stones to set on the road: neighbours share one, its newest seal on top.
 * @returns {{ at: number, seals: object[], top: object }[]}
 */
export function sealStones(onRoad = [], gap = STONE_GAP) {
    const stones = [];
    [...onRoad].sort((a, b) => a.at - b.at).forEach((press) => {
        const last = stones[stones.length - 1];
        if (last && press.at - last.from < gap) last.seals.push(press);
        else stones.push({ from: press.at, seals: [press] });
    });
    return stones.map(({ seals }) => {
        const byTime = [...seals].sort((a, b) => (a.date === b.date ? b.found - a.found : a.date < b.date ? 1 : -1));
        return { at: seals.reduce((n, s) => n + s.at, 0) / seals.length, seals: byTime, top: byTime[0] };
    });
}
