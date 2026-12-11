// /features/heroPathCore.mjs — pure rules for the two "rare event" Hero Paths.
//
// Scholar: the path climbs on every marked trial paper the hero sits, by its mark,
//          whether or not the teacher bestows a Starfall. (The Starfall stays a
//          bonus of real stars and Gold; it no longer moves the path, so a paper
//          is never counted twice.)
// Nomad:   the path climbs on Welcome Back stars. The number of lessons missed in
//          a row is counted on the class's real lesson days (holidays, cancelled
//          lessons and make-ups respected), not on bare weekdays.
//
// No Firebase, no DOM: tests/hero-path-core.test.mjs covers it.

/** Path stars one paper is worth. Tests weigh more than dictations (they are rarer). */
export const SCHOLAR_PAPER_RULES = Object.freeze({
    test: Object.freeze({ strong: 85, strongCredit: 1, good: 65, goodCredit: 0.5, growthCredit: 0.5 }),
    dictation: Object.freeze({ strong: 85, strongCredit: 0.5, good: null, goodCredit: 0, growthCredit: 0.5 })
});

/** A "step up": this many points above the hero's usual (median of the last 5 papers of the kind). */
export const SCHOLAR_GROWTH_LEAP = 10;
/** Papers of the kind needed before a step up can be judged. */
export const SCHOLAR_GROWTH_MIN_HISTORY = 2;
/** A step up still needs a real mark, not a jump from 10% to 22%. */
export const SCHOLAR_GROWTH_FLOOR = 40;

function median(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Path stars for one paper.
 * @param {{ type: string, percent: number|null }} paper
 * @param {number[]} earlierPercents  the hero's earlier marks of the same kind, oldest first
 * @returns {{ credit: number, why: 'strong'|'good'|'growth'|'none' }}
 */
export function scholarPaperCredit(paper, earlierPercents = []) {
    const rules = SCHOLAR_PAPER_RULES[paper?.type];
    const pct = Number(paper?.percent);
    if (!rules || paper?.percent === null || paper?.percent === undefined || !Number.isFinite(pct)) {
        return { credit: 0, why: 'none' };
    }
    if (pct >= rules.strong) return { credit: rules.strongCredit, why: 'strong' };
    const good = rules.good !== null && pct >= rules.good ? rules.goodCredit : 0;

    const history = earlierPercents.filter((n) => Number.isFinite(n)).slice(-5);
    const isGrowth = history.length >= SCHOLAR_GROWTH_MIN_HISTORY
        && pct >= SCHOLAR_GROWTH_FLOOR
        && pct >= median(history) + SCHOLAR_GROWTH_LEAP;
    const growth = isGrowth ? rules.growthCredit : 0;

    if (good <= 0 && growth <= 0) return { credit: 0, why: 'none' };
    return growth > good ? { credit: growth, why: 'growth' } : { credit: good, why: 'good' };
}

/** DD-MM-YYYY or YYYY-MM-DD → sortable YYYYMMDD number (0 when unreadable). */
export function paperDayKey(dateStr) {
    const s = String(dateStr || '').trim();
    let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (m) return Number(`${m[1]}${m[2]}${m[3]}`);
    m = /^(\d{2})[-/](\d{2})[-/](\d{4})/.exec(s);
    if (m) return Number(`${m[3]}${m[2]}${m[1]}`);
    return 0;
}

/**
 * The whole Scholar path from a hero's papers this school year.
 * @param {Array<{ id?: string, type: string, date: string, percent: number|null, order?: number }>} papers
 * @returns {{ credit: number, counted: number }}
 */
export function scholarTrialPath(papers = []) {
    const usable = (papers || [])
        .filter((p) => p && SCHOLAR_PAPER_RULES[p.type])
        .map((p, i) => ({ ...p, _day: paperDayKey(p.date), _i: Number.isFinite(p.order) ? p.order : i }))
        .sort((a, b) => (a._day - b._day) || (a._i - b._i));

    const seen = { test: [], dictation: [] };
    let credit = 0;
    let counted = 0;
    for (const paper of usable) {
        const pct = Number(paper.percent);
        const hasMark = paper.percent !== null && paper.percent !== undefined && Number.isFinite(pct);
        const { credit: c } = scholarPaperCredit(paper, seen[paper.type]);
        if (c > 0) { credit += c; counted++; }
        if (hasMark) seen[paper.type].push(pct);
    }
    return { credit: Math.round(credit * 2) / 2, counted };
}

/**
 * The Scholar path after a re-count. Progress from before this rule (Starfall stars
 * already on the path) is kept once as a carry, so no hero ever loses ground.
 * A level is never taken away, even if a mark is corrected down.
 */
export function nextScholarPath({ storedPathStars = 0, storedTrialCredit, storedCarry, trialCredit = 0, currentLevel = 0, levelFor }) {
    const firstCount = storedTrialCredit === undefined || storedTrialCredit === null;
    const carry = firstCount ? Math.max(0, Number(storedPathStars) || 0) : Math.max(0, Number(storedCarry) || 0);
    const pathStars = carry + Math.max(0, Number(trialCredit) || 0);
    const computed = typeof levelFor === 'function' ? levelFor(pathStars) : 0;
    const heroLevel = Math.max(Number(currentLevel) || 0, computed);
    return { carry, pathStars, heroLevel, leveledUp: heroLevel > (Number(currentLevel) || 0) };
}

/**
 * May a path count made from papers at `versionBefore` be saved now?
 * 'changed': a paper was saved or deleted after the count read them (count again).
 * 'older':   a count from newer papers is already saved (drop this one).
 * 'ok':      the papers it read are still the latest.
 */
export function scholarCountVerdict({ versionBefore = 0, versionNow = 0, countedVersion = 0 }) {
    const before = Number(versionBefore) || 0;
    if ((Number(versionNow) || 0) !== before) return 'changed';
    if ((Number(countedVersion) || 0) > before) return 'older';
    return 'ok';
}

// ─── Nomad ───────────────────────────────────────────────────────────────────

/** Days looked back for missed lessons (attendance is kept live for 30 days). */
export const WELCOME_BACK_LOOKBACK_DAYS = 30;

/**
 * Lessons missed in a row before today, counted on the class's real lesson days.
 * @param {{ today: Date, meetsOn: (d: Date) => boolean, wasAbsentOn: (d: Date) => boolean, maxDays?: number }} input
 */
export function countMissedLessonStreak({ today, meetsOn, wasAbsentOn, maxDays = WELCOME_BACK_LOOKBACK_DAYS }) {
    const start = new Date(today instanceof Date ? today.getTime() : Date.now());
    start.setHours(0, 0, 0, 0);
    let missed = 0;
    for (let i = 1; i <= maxDays; i++) {
        const day = new Date(start);
        day.setDate(start.getDate() - i);
        if (!meetsOn(day)) continue;
        if (wasAbsentOn(day)) missed++;
        else break;
    }
    return missed;
}

/**
 * Welcome Back stars by lessons missed in a row. The tap only shows for a hero who
 * was away last lesson, so the streak is at least 1 even if the count found none
 * (e.g. the absence was older than the attendance kept on this device).
 */
export function welcomeBackStars(missedLessons, rand = Math.random) {
    const missed = Math.max(1, Number(missedLessons) || 0);
    if (missed >= 3) return 2;
    if (missed === 2) return 1.5;
    return rand() > 0.5 ? 1 : 0.5;
}
