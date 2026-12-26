/**
 * The Great Rescue: the rules. Pure; no DOM, no Firestore. Covered by tests/rescue-core.test.mjs.
 *
 * In words a class understands:
 * - Every class makes one part. We need 8 of every 10 parts by the end of the week, or we lose.
 * - A class with one lesson that week makes its part in one mission, a class with more in two halves.
 * - The stars of today's lesson light the class's lantern. A mistake costs a spark; with no sparks left the
 *   mission stops, and the part stays open.
 * - A class whose part is ready may play again for a class that needs help. Both names stay on that part.
 * - Gold: 4 for every hero when our part is ready, 8 more when the school wins. Nobody is ranked.
 */
import { addDays, dayKey, readDate, rescueDays, startOfDay } from './rescueDates.mjs';

export const PARTS_NEEDED = 0.8;
export const PART_GOLD = 4;
export const WIN_GOLD = 8;
export const BASE_SPARKS = 3;
export const MAX_SPARKS = 6;

/** Which classes make a part this week, and in how many missions. `meets(classId, date)` knows holidays and cancelled lessons. */
export function planParts({ rescue, classes = [], heroCounts = {}, meets = () => false }) {
    return classes.map((c) => {
        const lessons = rescueDays(rescue).filter((d) => meets(c.id, d)).map(dayKey);
        return { classId: c.id, heroes: Number(heroCounts[c.id]) || 0, lessons, missions: Math.min(2, lessons.length) };
    }).filter((p) => p.heroes > 0 && p.missions > 0).sort((a, b) => (a.classId < b.classId ? -1 : 1));
}

/** The name of one finished mission in the shared record: one per class that played and day. */
export function stepKey(byClassId, date) { return `${byClassId}_${dayKey(date)}`; }

/** The finished missions of one part, oldest first. */
export function stepsOf(record, classId) {
    return Object.entries(record?.parts?.[classId]?.steps || {}).filter(([, s]) => s?.by && s?.on)
        .map(([key, s]) => ({ key, ...s })).sort((a, b) => (a.on < b.on ? -1 : a.on > b.on ? 1 : a.key < b.key ? -1 : 1));
}

/**
 * The whole school at a glance: every part with its state, how many are ready and how many are needed.
 * A part that was ready stays ready, even if a lesson is added later (`readyAt` in the record).
 */
export function rescueStatus({ plan = [], record = {} } = {}) {
    const parts = plan.map((p) => {
        const steps = stepsOf(record, p.classId);
        const done = Math.min(steps.length, p.missions);
        const ready = done >= p.missions || Boolean(record?.parts?.[p.classId]?.readyAt);
        const helpers = [...new Map(steps.filter((s) => s.by !== p.classId).map((s) => [s.by, { classId: s.by, name: s.name || '' }])).values()];
        return { ...p, steps, done: ready ? p.missions : done, ready, share: ready ? 1 : done / p.missions, helpers };
    });
    const total = parts.length;
    const ready = parts.filter((p) => p.ready).length;
    const needed = Math.ceil(total * PARTS_NEEDED - 1e-9);
    const outcome = ['won', 'lost'].includes(record?.outcome) ? record.outcome : null;
    return { parts, total, ready, needed, missing: Math.max(0, needed - ready), enough: total > 0 && ready >= needed, outcome };
}

/** The moment the ending may be watched: the end of the week's last lesson in the whole school ("HH:MM" by class). */
export function endingAt(rescue, plan = [], endTimes = {}) {
    const days = plan.flatMap((p) => p.lessons).sort();
    const last = days[days.length - 1];
    if (!last) return addDays(rescue.end, 1);
    const day = readDate(last);
    const minutes = plan.filter((p) => p.lessons.includes(last)).map((p) => {
        const endTime = typeof endTimes === 'function' ? endTimes(p.classId, last) : endTimes[p.classId];
        const m = String(endTime || '').match(/^(\d{1,2}):(\d{2})/);
        return m ? Number(m[1]) * 60 + Number(m[2]) : 22 * 60;
    });
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, Math.max(...minutes));
}

/** What the ending is once the week is over: the locked word, or what the parts say. Null while it is still open. */
export function outcomeOf(status, { now, endsAt }) {
    if (status.outcome) return status.outcome;
    if (!status.total || now < endsAt) return null;
    return status.enough ? 'won' : 'lost';
}

/** A mission whose lantern went out: that class rests until its next lesson. */
export function triedToday(record, classId, now) { return Boolean(record?.tries?.[stepKey(classId, now)]); }

/**
 * What this class can do now:
 *  { kind: 'own' | 'help' | 'played' | 'rest' | 'over', target, failed? } — `target` is the part the mission would finish.
 * Own part first, one mission a day. When our part is ready: one mission a day for the part that needs the
 * fewest missions, then the one with the fewest lessons left.
 */
export function nextMission({ status, record = {}, classId, now, over = false }) {
    if (over) return { kind: 'over', target: null };
    const today = dayKey(now);
    const mine = status.parts.find((p) => p.classId === classId) || null;
    const own = mine && !mine.ready;
    if (triedToday(record, classId, now)) return { kind: 'played', target: mine, failed: true };
    if (own && mine.steps.some((s) => s.by === classId && s.on === today)) return { kind: 'played', target: mine };
    if (own) return { kind: 'own', target: mine };
    const open = status.parts.filter((p) => !p.ready);
    if (!open.length) return { kind: 'rest', target: null };
    if (status.parts.some((p) => p.classId !== classId && p.steps.some((s) => s.by === classId && s.on === today))) return { kind: 'played', target: mine };
    const lessonsLeft = (p) => p.lessons.filter((d) => d >= today).length;
    const target = [...open].sort((a, b) => ((a.missions - a.done) - (b.missions - b.done)) || (lessonsLeft(a) - lessonsLeft(b)) || (a.classId < b.classId ? -1 : 1))[0];
    return { kind: 'help', target };
}

/** Every finished mission of one class this week, on any part. */
export function playedBy(status, classId) { return status.parts.flatMap((p) => p.steps).filter((s) => s.by === classId); }

/** Which mission a class plays: the season has two kinds, taken in turn, and different classes start with different ones. */
export function missionKind(season, { classId = '', played = 0 } = {}) {
    let n = 0;
    for (const ch of String(classId)) n = (n * 31 + ch.charCodeAt(0)) % 997;
    return season.missions[(n + played) % season.missions.length];
}

/**
 * The lantern: 3 sparks always, and one more when the class earned 1, 2 and 3 stars for each hero here today.
 * Counted per hero, so a class of 6 has the same chance as a class of 16.
 */
export function lanternSparks({ stars = 0, present = 0 } = {}) {
    if (!(present > 0)) return BASE_SPARKS;
    return BASE_SPARKS + Math.max(0, Math.min(MAX_SPARKS - BASE_SPARKS, Math.floor((Number(stars) || 0) / present + 1e-9)));
}

/** What a class is owed and has not been paid: { part, win, gold }. */
export function owedGold({ status, outcome, classId, receipt = {} }) {
    const mine = status.parts.find((p) => p.classId === classId);
    const part = Boolean(mine?.ready) && !receipt?.partAt;
    const win = outcome === 'won' && Boolean(mine) && !receipt?.winAt;
    return { part, win, gold: (part ? PART_GOLD : 0) + (win ? WIN_GOLD : 0) };
}

/**
 * Which corners of the picture belong to which class. The picture has `corners` places; fewer classes share
 * them all out (side by side), more classes share a place. Returns [{ classId, corners: [i], of }] in part order;
 * `of` = how many classes that place belongs to.
 */
export function cornersFor(ids = [], corners = 12) {
    const n = ids.length;
    if (!n) return [];
    if (n <= corners) return ids.map((classId, i) => {
        const from = Math.round(i * corners / n), to = Math.round((i + 1) * corners / n);
        return { classId, corners: Array.from({ length: to - from }, (_, k) => from + k), of: 1 };
    });
    const at = ids.map((_, i) => Math.floor(i * corners / n));
    return ids.map((classId, i) => ({ classId, corners: [at[i]], of: at.filter((c) => c === at[i]).length }));
}

/** How much of each corner has been saved, 0 to 1. */
export function cornerLight(status, corners = 12) {
    const light = Array(corners).fill(0);
    cornersFor(status.parts.map((p) => p.classId), corners).forEach((row, i) => row.corners.forEach((c) => { light[c] += status.parts[i].share / row.of; }));
    return light.map((v) => Math.min(1, Math.round(v * 100) / 100));
}

/** "Tomorrow", "in 3 days", for the note on Home. */
export function daysWords(days) { return days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`; }

/** A lost Rescue leaves its grey mark in the village for this many days. */
export const MARK_DAYS = 35;

/**
 * What the year's finished Rescues left in the Home village: [{ rescueId, season, outcome, names }], oldest first.
 * A win stays all year with the names of the classes that made a part; a loss fades after MARK_DAYS.
 * `forever` keeps the losses too (the next Rescue's story remembers them). `classes` = [{ name, rescues: { <rescueId>: receipt } }].
 */
export function keepsakesOf({ rescues = [], classes = [], now = new Date(), forever = false }) {
    const today = startOfDay(now);
    return rescues.map((r) => {
        const receipts = classes.map((c) => ({ name: c.name || '', receipt: c.rescues?.[r.rescueId] })).filter((x) => x.receipt);
        const outcome = receipts.find((x) => x.receipt.outcome)?.receipt.outcome;
        if (!outcome || today < r.start || (!forever && outcome !== 'won' && today > addDays(r.end, MARK_DAYS))) return null;
        return { rescueId: r.rescueId, season: r.season.id, outcome, names: receipts.filter((x) => x.receipt.partAt && x.name).map((x) => x.name) };
    }).filter(Boolean);
}
