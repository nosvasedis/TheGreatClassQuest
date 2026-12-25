// features/leagueArchiveCore.mjs
// Pure helpers for the League Archive (Team Quest · past months): the road's
// scale, each party's final stretch of it, gaps to the party ahead, what made a
// goal, what changed since the month before, and a month in numbers. No DOM, no state.

import { getQuestMapZoneForProgressPercent } from './questMapZones.mjs';
import { QUEST_ROAD_STOPS, starsToReachPercent } from './teamQuestRace.mjs';
import { BEYOND_FROM, BEYOND_MARKS, BEYOND_MAX, beyondMarkFor, nextBeyondMark } from './questWorld/starwardWay.mjs';

export { QUEST_ROAD_STOPS, BEYOND_MARKS, BEYOND_MAX };

function num(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
}

/** Stars shown in the archive: whole numbers stay whole, quarters are kept. */
export function formatArchiveStars(value) {
    const rounded = Math.round(num(value) * 4) / 4;
    return Number.isInteger(rounded) ? rounded.toLocaleString('en-GB') : String(rounded);
}

/**
 * The road's far end in percent of the goal. It is the finish line (100)
 * unless a party ran past it: then the road runs on into the Crystal Sky and ends
 * at the next named stone of the Starward Way (Moonstep 110%, Comet's Rest 125%,
 * the Star Crown 150%, Aurora Bridge 175%, the Celestial Palace 200%).
 */
export function getArchiveTrackMax(progressValues = [], cap = BEYOND_MAX) {
    const top = Math.max(0, ...progressValues.map(num));
    if (top <= 100) return 100;
    const mark = BEYOND_MARKS.find((m) => top <= m.at);
    return Math.min(cap, mark ? mark.at : cap);
}

/** Where a party stands on the road, 0..1 of its length. */
export function getArchiveTrackPosition(progress, trackMax = 100) {
    const max = num(trackMax) > 0 ? num(trackMax) : 100;
    return Math.min(1, Math.max(0, num(progress) / max));
}

/** The furthest realm a party reached, and the road stop it was heading for. */
export function describeArchiveStretch(progress, stars, goal) {
    const pct = num(progress);
    const zone = getQuestMapZoneForProgressPercent(Math.min(100, Math.max(0, pct)));
    const complete = pct >= 100;
    const next = complete ? null : QUEST_ROAD_STOPS.find((stop) => pct < stop.progress) || null;
    return {
        zone,
        complete,
        next: next
            ? { ...next, starsShort: Math.max(1, starsToReachPercent(stars, goal, next.progress)) }
            : null,
        starsShortOfGoal: complete ? 0 : Math.max(1, starsToReachPercent(stars, goal, 100))
    };
}

/** Two parties the race could not part: the very same share of the goal. */
const LEVEL_WITHIN = 0.01;
const isLevel = (a, b) => Math.abs(num(a?.progress) - num(b?.progress)) <= LEVEL_WITHIN;

/**
 * Finishing gaps for ranked entries (leader first). Goals differ per class, so a
 * gap is the stars a party would have needed to match the progress of the party
 * just ahead, measured past the finish line too (the archive is not clamped).
 * `level` marks parties that finished side by side, where no star was missing.
 */
export function describeArchiveGaps(entries = []) {
    const gaps = new Map();
    entries.forEach((entry, index) => {
        const ahead = entries[index - 1];
        if (!ahead) { gaps.set(entry.id, null); return; }
        // An announced place stands even where the numbers alone would put it higher: no stars were missing.
        if (!isLevel(entry, ahead) && num(entry.progress) > num(ahead.progress)) { gaps.set(entry.id, null); return; }
        const starsToCatch = starsToReachPercent(entry.totalStars, entry.diamondGoal, num(ahead.progress));
        gaps.set(entry.id, { id: ahead.id, name: ahead.name || 'Class', starsToCatch: Math.max(1, starsToCatch), level: isLevel(entry, ahead) });
    });
    return gaps;
}

/** A league's month in numbers, for the sheet header and the summary line. */
export function summarizeArchiveLeague(entries = []) {
    const raced = entries.filter((entry) => num(entry.totalStars) > 0);
    const goalsReached = entries.filter((entry) => entry.isQuestComplete || num(entry.progress) >= 100).length;
    const totalStars = entries.reduce((sum, entry) => sum + num(entry.totalStars), 0);
    const champion = raced[0] || null;
    const runnerUp = raced[1] || null;
    const margin = champion && runnerUp
        ? Math.max(1, starsToReachPercent(runnerUp.totalStars, runnerUp.diamondGoal, num(champion.progress)))
        : null;
    return {
        parties: entries.length,
        raced: raced.length,
        goalsReached,
        totalStars,
        champion,
        runnerUp,
        margin
    };
}

/** One line for the champion's banner: how the month was won. */
export function describeChampionLine(summary) {
    if (!summary?.champion) return '';
    const { champion, runnerUp, margin } = summary;
    if (!runnerUp) return `${champion.name} raced the road alone`;
    if (isLevel(champion, runnerUp)) return `Side by side at the line with ${runnerUp.name}`;
    if (num(runnerUp.progress) > num(champion.progress)) return `Announced first, ahead of ${runnerUp.name}`;
    if (margin <= 2) return `A photo finish: ${runnerUp.name} was only ${margin}★ behind`;
    return `Planted the flag ${margin}★ ahead of ${runnerUp.name}`;
}

// --- The month as it really was --------------------------------------------

/** "YYYY-MM" of a Date. */
function monthKeyOfDate(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function toDate(value) {
    if (!value) return null;
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    if (typeof value.toDate === 'function') return value.toDate();
    if (Number.isFinite(value.seconds)) return new Date(value.seconds * 1000);
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * The month an award_log row belongs to: its own `date` (DD-MM-YYYY, or YYYY-MM-DD),
 * so a Star Manager row added in November for an October lesson counts for October.
 * Rows without a date fall back to when they were written.
 */
export function awardLogMonthKey(log) {
    const raw = String(log?.date || '').trim();
    let m = raw.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    if (m) return `${m[3]}-${String(Number(m[2])).padStart(2, '0')}`;
    m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return `${m[1]}-${String(Number(m[2])).padStart(2, '0')}`;
    const created = toDate(log?.createdAt);
    return created ? monthKeyOfDate(created) : '';
}

/**
 * Every star an award_log row credited in `monthKey`, by student. Rows are matched by
 * their own date (see awardLogMonthKey) and counted once even when two reads overlap.
 * `creditOf` is awardLogReasonMeta.getAwardLogMonthlyStarCredit (half stars, wheel
 * stars, Showdown / Quiz of the Week / Quiet Dragon / Ember Oath gifts all count).
 */
export function sumArchiveLogStarsByStudent(logs = [], monthKey, creditOf) {
    const totals = {};
    const seen = new Set();
    for (const log of logs || []) {
        if (!log?.studentId) continue;
        if (log.id) {
            if (seen.has(log.id)) continue;
            seen.add(log.id);
        }
        if (awardLogMonthKey(log) !== monthKey) continue;
        const credit = num(creditOf ? creditOf(log) : log.stars);
        totals[log.studentId] = (totals[log.studentId] || 0) + credit;
    }
    return totals;
}

/**
 * One hero's stars for a closed month, from the most faithful record there is:
 *   1. monthly_history/{month}: the counter archived when the next month began
 *      (Star Manager repairs are written into it too);
 *   2. the live counter, when it still holds that month (no star yet since: the
 *      counter rolls over lazily, so last month often still lives here);
 *   3. that month's award_log rows.
 */
export function resolveArchiveHeroStars({ studentId, monthKey, history = {}, score = null, logTotals = {} }) {
    if (history && Object.prototype.hasOwnProperty.call(history, studentId)) {
        return { stars: num(history[studentId]), source: 'history' };
    }
    if (score && score.lastMonthlyResetDate === `${monthKey}-01`) {
        return { stars: num(score.monthlyStars), source: 'counter' };
    }
    return { stars: num(logTotals?.[studentId]), source: 'logs' };
}

/**
 * Every Portal crossing of the year, one per class and month: the quest_history rows,
 * plus the crossings kept on the class docs (portalCrossings) for any row that could
 * not be read. Shaped like quest_history rows (utils.getHistoricalDifficultyForMonth).
 */
export function collectArchiveCrossings(classes = [], questHistory = []) {
    const byKey = new Map();
    for (const row of questHistory || []) {
        if (!row?.classId || typeof row.monthKey !== 'string') continue;
        const key = `${row.classId}|${row.monthKey}`;
        if (!byKey.has(key)) byKey.set(key, { ...row });
    }
    for (const c of classes || []) {
        const crossings = c?.portalCrossings;
        if (!c?.id || !crossings || typeof crossings !== 'object') continue;
        for (const [monthKey, info] of Object.entries(crossings)) {
            if (!/^\d{4}-\d{2}$/.test(monthKey) || !info) continue;
            const key = `${c.id}|${monthKey}`;
            const known = byKey.get(key);
            if (known) {
                if (!(num(known.goalTarget) > 0) && num(info.goal) > 0) known.goalTarget = num(info.goal);
                if (!(num(known.starsEarned) > 0) && num(info.stars) > 0) known.starsEarned = num(info.stars);
                continue;
            }
            byKey.set(key, {
                classId: c.id,
                className: c.name || '',
                monthKey,
                levelReached: num(info.level) || undefined,
                goalTarget: num(info.goal),
                starsEarned: num(info.stars),
                fromClassDoc: true
            });
        }
    }
    return [...byKey.values()];
}

/**
 * A party's closed month, put together from the month's own facts.
 *   heroStars   the heroes' stars that month (resolveArchiveHeroStars, summed)
 *   classBonus  Team Quest stars given to the class itself (Pathfinder's Map, Realm Raid,
 *               Fortune's Wheel, Ember Oaths: classes.teamQuestBonuses[month])
 *   goal        the goal worked out for that month (roster, level, lessons that ran)
 *   crossing    the Portal crossing record of that month, if the party stepped through
 *   lockedGoal  the goal the Ceremony of the Month locked for the class, if any
 * The goal a crossing recorded (the one the party filled) wins, then the ceremony's.
 * Progress is never clamped: a party that ran on past its goal shows how far.
 */
export function buildArchiveMonthEntry({ heroStars = 0, classBonus = 0, goal = 0, crossing = null, lockedGoal = 0 } = {}) {
    const counted = Math.max(0, num(heroStars) + num(classBonus));
    const crossed = Boolean(crossing);
    // Stars never go below what the party had when it stepped through.
    const totalStars = crossed ? Math.max(counted, num(crossing.starsEarned)) : counted;
    const goalSource = crossed && num(crossing.goalTarget) > 0 ? 'crossing'
        : num(lockedGoal) > 0 ? 'ceremony' : 'computed';
    const diamondGoal = goalSource === 'crossing' ? num(crossing.goalTarget)
        : goalSource === 'ceremony' ? num(lockedGoal) : num(goal);
    const progress = diamondGoal > 0 ? (totalStars / diamondGoal) * 100 : 0;
    return {
        totalStars,
        heroStars: num(heroStars),
        classBonus: num(classBonus),
        diamondGoal,
        goalSource,
        progress: Number.isFinite(progress) ? progress : 0,
        isQuestComplete: crossed
    };
}

/**
 * Where a party ended the month past its goal. Only a party that stepped through the
 * Portal climbs the Starward Way into the Crystal Sky; one that filled its goal while
 * the Portal stayed sealed waits at the Portal, however far past the goal it ran.
 */
export function describeArchiveSky(progress, crossed, stars = 0, goal = 0) {
    const pct = num(progress);
    if (!crossed || pct < BEYOND_FROM) return { inSky: false, overGoal: Math.max(0, pct - 100), mark: null, next: null };
    const mark = beyondMarkFor(pct);
    const nextMark = nextBeyondMark(pct);
    return {
        inSky: true,
        overGoal: pct - 100,
        mark,
        next: nextMark ? { ...nextMark, starsShort: Math.max(1, starsToReachPercent(stars, goal, nextMark.at)) } : null,
        palace: pct >= BEYOND_MAX
    };
}

/**
 * The class's lessons that month, for the ledger: how many its rotation put in the
 * month, how many ran, and which days were lost (and why). Counts come from
 * utils.getMonthlyLessonBalanceForDate (the goal's source of truth); this only names
 * the lost days, so a holiday on a day the class has no lesson is never listed.
 */
export function listArchiveLostLessons(classData, monthKey, ranges = [], overrides = []) {
    const [year, month] = String(monthKey || '').split('-').map(Number);
    if (!year || !month) return [];
    const rotation = new Set((Array.isArray(classData?.scheduleDays) ? classData.scheduleDays : []).map(String));
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dayOf = (raw) => {
        const m = String(raw || '').match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
        if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
        const d = String(raw || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
        return d ? d[0] : '';
    };
    const isoDay = (raw) => {
        if (typeof raw === 'string') return dayOf(raw);
        const d = toDate(raw);
        return d ? iso(d) : '';
    };
    const types = new Map();
    for (const o of overrides || []) {
        if (!o || o.classId !== classData?.id) continue;
        const day = dayOf(o.date);
        if (!day) continue;
        if (!types.has(day)) types.set(day, new Set());
        types.get(day).add(o.type);
    }
    const lost = [];
    const days = new Date(year, month, 0).getDate();
    for (let d = 1; d <= days; d++) {
        const date = new Date(year, month - 1, d);
        if (!rotation.has(String(date.getDay()))) continue;
        const day = iso(date);
        const t = types.get(day) || new Set();
        if (t.has('one-time') && !t.has('cancelled')) continue;
        if (t.has('cancelled')) { lost.push({ day, why: 'Lesson cancelled' }); continue; }
        const range = (ranges || []).find((r) => r?.start && r?.end && day >= isoDay(r.start) && day <= isoDay(r.end));
        if (range) lost.push({ day, why: range.name || 'School holiday' });
    }
    return lost;
}

// --- Reading a month ---------------------------------------------------------

/** "Junior Á" and "junior a" are the same search. */
export function foldArchiveText(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/**
 * Where a class's goal came from, in one line a teacher can say aloud. It names a lost lesson only
 * when the class really lost one: from December 2026 a goal also follows how many lessons
 * the month gave the class, which has nothing to do with holidays.
 */
export function describeArchiveGoal(entry = {}, { june = false } = {}) {
    if (entry.goalSource === 'crossing') return 'The goal it filled to open the Portal.';
    if (entry.goalSource === 'ceremony') return 'The goal announced at the Ceremony of the Month.';
    const base = `${plural(num(entry.heroes), 'hero', 'heroes')} at Quest Level ${num(entry.historicalLevel) + 1}`;
    if (june) return `${base}. June asks every class for half.`;
    const share = num(entry.goalModifier);
    if (!(share > 0) || Math.abs(share - 1) < 0.005) return `${base}.`;
    const ran = Number.isFinite(entry.lessonsRan) ? plural(entry.lessonsRan, 'lesson') : 'the lessons it had';
    return entry.daysLost > 0
        ? `${base}, eased for ${plural(entry.daysLost, 'lost lesson')}.`
        : `${base}, set for ${ran} that month.`;
}

/**
 * What changed for a class since the month before: its place, its share of the goal and its stars.
 * Null when it did not race both months.
 */
export function compareArchiveMonths(entry, before) {
    if (!entry || !before || !(num(entry.totalStars) > 0) || !(num(before.totalStars) > 0)) return null;
    const places = num(before.rank) - num(entry.rank);
    const points = Math.floor(num(entry.progress)) - Math.floor(num(before.progress));
    return {
        rankBefore: num(before.rank),
        progressBefore: Math.floor(num(before.progress)),
        starsBefore: num(before.totalStars),
        places,
        points,
        // The climb is told by the share of the goal; a place also depends on everyone else.
        trend: points > 0 ? 'up' : points < 0 ? 'down' : 'same'
    };
}

/** One class as the ceremony announced it. `now`: the same class worked out from today's records, if it is still here. */
function toldEntry(row, now, league) {
    const kept = (value, fallback) => (Number.isFinite(value) ? value : fallback);
    const goal = num(row.goal) > 0 ? num(row.goal) : num(now?.diamondGoal);
    const stars = Math.max(0, num(row.score));
    const crossed = typeof row.crossed === 'boolean' ? row.crossed : Boolean(now?.isQuestComplete);
    return {
        daysLost: 0,
        lessonsScheduled: 0,
        lessonsRan: 0,
        lostLessons: [],
        ...now,
        id: row.id,
        name: now?.name || row.name || row.className || 'Class',
        logo: now?.logo || row.logo || '',
        questLevel: league,
        rank: num(row.rank),
        totalStars: stars,
        diamondGoal: goal,
        progress: goal > 0 ? (stars / goal) * 100 : 0,
        isQuestComplete: crossed,
        goalSource: crossed ? 'crossing' : 'ceremony',
        // Null when that ceremony did not keep it: then the story does not guess.
        heroStars: kept(row.studentStars, null),
        classBonus: kept(row.teamBonus, null),
        heroes: kept(row.studentCount, null),
        historicalLevel: num(row.level) > 0 ? num(row.level) - 1 : num(now?.historicalLevel),
        announced: true
    };
}

/**
 * The month as its ceremonies announced it. A league that held one keeps those places, stars and
 * goals, with the classes that stood in it then (also one that has since changed league or closed);
 * a class the ceremony did not know follows after them. Leagues without one stay as worked out from the records.
 *   recounted  Map of league to ranked entries, worked out from today's records
 *   tables     Map of league to the ceremony's rows
 *   compare    false when some records could not be read: then nothing is said about later corrections
 */
export function keepCeremonyResults(recounted, tables, { leagues = [...recounted.keys()], compare = true } = {}) {
    if (!tables.size) return recounted;
    const today = new Map([...recounted.values()].flat().map((entry) => [entry.id, entry]));
    const homeOf = new Map([...tables].flatMap(([league, rows]) => rows.map((row) => [row.id, league])));
    const month = new Map();
    leagues.forEach((league) => {
        const others = (recounted.get(league) || []).filter((entry) => !homeOf.has(entry.id));
        const told = (tables.get(league) || []).filter((row) => homeOf.get(row.id) === league).sort((a, b) => num(a.rank) - num(b.rank)).map((row) => {
            const now = today.get(row.id);
            const entry = toldEntry(row, now, league);
            const recount = compare && now ? { stars: num(now.totalStars), rank: now.questLevel === league ? num(now.rank) : 0 } : null;
            return { ...entry, recount };
        });
        const entries = told.concat(others.map((entry, i) => ({ ...entry, rank: told.length + i + 1 })));
        if (entries.length) month.set(league, entries);
    });
    return month;
}

/**
 * What today's records say of a class whose result the ceremony announced, when that differs (stars
 * put right afterwards, a hero who changed class). Null when they agree or nothing was announced.
 */
export function describeLaterCorrection(entry) {
    const now = entry?.recount;
    if (!now) return null;
    const starsDiffer = Math.abs(num(now.stars) - num(entry.totalStars)) >= 0.25;
    const rankDiffers = num(now.rank) > 0 && num(now.rank) !== num(entry.rank);
    if (!starsDiffer && !rankDiffers) return null;
    return { stars: num(now.stars), rank: num(now.rank) || null, starsDiffer, rankDiffers };
}

/** The whole month across its leagues, for the notes beside the map. `leagues`: Map of league to ranked entries. */
export function summarizeArchiveMonth(leagues = new Map()) {
    const month = { parties: 0, raced: 0, goalsReached: 0, crossed: 0, skyward: 0, totalStars: 0, closest: null, furthest: null };
    leagues.forEach((entries, league) => {
        const runners = entries.filter((entry) => num(entry.totalStars) > 0);
        month.parties += entries.length;
        month.raced += runners.length;
        runners.forEach((entry) => {
            month.totalStars += num(entry.totalStars);
            if (entry.isQuestComplete || num(entry.progress) >= 100) month.goalsReached += 1;
            if (entry.isQuestComplete) month.crossed += 1;
            if (entry.isQuestComplete && num(entry.progress) >= BEYOND_FROM) month.skyward += 1;
            if (!month.furthest || num(entry.progress) > num(month.furthest.progress)) month.furthest = { ...entry, league };
        });
        const gap = runners.length > 1 ? describeArchiveGaps(runners).get(runners[1].id) : null;
        if (!gap) return;
        const stars = gap.level ? 0 : gap.starsToCatch;
        if (!month.closest || stars < month.closest.stars) month.closest = { league, stars, first: runners[0].name || 'Class', second: runners[1].name || 'Class' };
    });
    return month;
}

/**
 * The school closures of a month, clipped to it. A closure is told once however many days carry its
 * name, but two breaks that share a name ("School holiday" on the 2nd and on the 27th) stay two:
 * only days that touch, with nothing but a weekend between them, are one.
 * `ranges`: [{ name, icon, start, end }] with ISO days.
 */
export function listArchiveClosures(ranges = [], monthKey = '') {
    const [year, month] = String(monthKey).split('-').map(Number);
    if (!year || !month) return [];
    const first = `${monthKey}-01`;
    const last = `${monthKey}-${String(new Date(year, month, 0).getDate()).padStart(2, '0')}`;
    const noon = (iso) => new Date(`${iso}T12:00:00`);
    const hasSchoolDay = (from, to) => {
        for (const day = noon(from), end = noon(to); day <= end; day.setDate(day.getDate() + 1)) {
            if (day.getDay() !== 0 && day.getDay() !== 6) return true;
        }
        return false;
    };
    const touching = (to, from) => {
        const day = noon(to);
        day.setDate(day.getDate() + 1);
        while (day < noon(from) && (day.getDay() === 0 || day.getDay() === 6)) day.setDate(day.getDate() + 1);
        return day >= noon(from);
    };
    const found = [];
    ranges.filter((range) => range?.start && range?.end && range.end >= first && range.start <= last)
        .map((range) => ({ name: range.name || 'School holiday', icon: range.icon || '', from: range.start < first ? first : range.start, to: range.end > last ? last : range.end }))
        .sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to))
        .forEach((range) => {
            const known = [...found].reverse().find((other) => other.name === range.name);
            if (known && touching(known.to, range.from)) { if (range.to > known.to) known.to = range.to; return; }
            found.push(range);
        });
    return found.filter((range) => hasSchoolDay(range.from, range.to));
}
