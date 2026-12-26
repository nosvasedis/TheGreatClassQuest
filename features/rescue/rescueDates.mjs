/**
 * The Great Rescue: when it happens. Three school weeks a year, Monday to Friday. Pure; tests/rescue-core.test.mjs.
 * Winter: the week before the last school week before Christmas. Carnival: the last school week before
 * Clean Monday. Summer: the first school week of June.
 */

/** The one place that holds the name. */
export const RESCUE_NAME = 'The Great Rescue';
export const WEEK_DAYS = 5;
/** The first Rescue the app ever plays. Earlier weeks (the old Winter Raid of 2026) are left in peace. */
export const FIRST_RESCUE = new Date(2027, 0, 1);
/** A note on Home tells the news this many days before. */
export const NEWS_DAYS = 7;
/** The ending can be watched from Home this long after the last day. */
export const AFTER_DAYS = 12;

/** The three Rescues of a school year, in order. `festival` is the Mystic Market stall of the same weeks. */
export const SEASONS = Object.freeze([
    { id: 'winter', festival: 'christmas', name: 'The Winter Rescue', place: 'the frozen waterfall', emoji: '❄️',
        news: 'Eldhorn has not come home', task: 'Free Eldhorn from the ice', part: 'part of the mountain path', missions: ['guide', 'build'],
        won: 'Eldhorn is free!', lost: 'The ice was too strong' },
    { id: 'carnival', festival: 'carnival', name: 'The Carnival Rescue', place: 'the carnival square', emoji: '🎭',
        news: 'Somebody is stealing the carnival', task: 'Win back the carnival’s colours', part: 'corner of the square', missions: ['ask', 'act'],
        won: 'The carnival is saved!', lost: 'The Mask Thief got away' },
    { id: 'summer', festival: 'endofyear', name: 'The Summer Rescue', place: 'the harbour', emoji: '☀️',
        news: 'A strange fog is on the sea', task: 'Keep the Forgetting Fog away', part: 'part of the harbour', missions: ['build', 'guide'],
        won: 'The harbour is safe!', lost: 'The fog came in' }
].map(Object.freeze));

export function getSeason(id) {
    const key = String(id || '').replace(/[-_]\d{4}$/, '');
    return SEASONS.find((season) => season.id === key) || null;
}

// ─── Dates (local midnight; no time zones) ──────────────────────────────────

const DAY_MS = 86400000;

export function startOfDay(date) {
    const d = date instanceof Date ? date : new Date(date);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(date, days) {
    const d = startOfDay(date);
    d.setDate(d.getDate() + days);
    return d;
}

export function dayKey(date) {
    const d = startOfDay(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Whole days from a to b (b later is positive). */
export function daysBetween(a, b) {
    return Math.round((startOfDay(b) - startOfDay(a)) / DAY_MS);
}

/** Reads "YYYY-MM-DD", "DD-MM-YYYY", "DD/MM/YYYY", a Date or a Firestore timestamp. */
export function readDate(value) {
    if (!value) return null;
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    if (typeof value.toDate === 'function') return value.toDate();
    if (typeof value.seconds === 'number') return new Date(value.seconds * 1000);
    const text = String(value).trim();
    let m = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    m = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
    if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    const parsed = new Date(text);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Same algorithm as utils/shopCalendar.js#getOrthodoxEasterDate, as a local date. */
export function orthodoxEaster(year) {
    const a = year % 4;
    const b = year % 7;
    const c = year % 19;
    const d = (19 * c + 15) % 30;
    const e = (2 * a + 4 * b - d + 34) % 7;
    const month = Math.floor((d + e + 114) / 31);
    const day = ((d + e + 114) % 31) + 1;
    const julian = new Date(year, month - 1, day);
    return addDays(julian, year >= 2100 ? 14 : 13);
}

function holidayRanges(holidays = []) {
    return (holidays || []).map((range) => {
        const start = readDate(range?.start);
        const end = readDate(range?.end);
        return start && end ? { start: startOfDay(start), end: startOfDay(end) } : null;
    }).filter(Boolean);
}

/** The holiday that covers `date`, or the first one that starts within `aheadDays` after it. */
function holidayAround(ranges, date, aheadDays = 0) {
    const day = startOfDay(date);
    return ranges.find((r) => r.start <= day && r.end >= day)
        || ranges.filter((r) => r.start > day && daysBetween(day, r.start) <= aheadDays).sort((a, b) => a.start - b.start)[0]
        || null;
}

/** Monday of the week that holds `date`. */
export function mondayOf(date) {
    const d = startOfDay(date);
    return addDays(d, -((d.getDay() + 6) % 7));
}

/** The last weekday before `date` (weekends skipped). */
function lastWeekdayBefore(date) {
    let d = addDays(date, -1);
    while (d.getDay() === 0 || d.getDay() === 6) d = addDays(d, -1);
    return d;
}

/**
 * The Rescue window for one season of the school year that starts in `startYear` (September).
 * Null for a week before `from`. Always a Monday-to-Friday school week:
 * - Winter: the week before the last school week before the Christmas holiday.
 * - Carnival: the last school week before Clean Monday (or the holiday around it).
 * - Summer: the week of the first Monday of June (earlier if the school year closes before its Friday).
 */
export function rescueWindow(seasonId, startYear, { holidays = [], closeDate = null, from = null } = {}) {
    const season = getSeason(seasonId);
    if (!season || !Number.isFinite(startYear)) return null;
    const ranges = holidayRanges(holidays);
    let start;
    if (season.id === 'winter') {
        // The Christmas holiday: one that covers 24 December, or starts within a week before it.
        const eve = new Date(startYear, 11, 24);
        const holiday = holidayAround(ranges, new Date(startYear, 11, 17), 7);
        const usable = holiday && holiday.start <= eve && daysBetween(new Date(startYear, 11, 1), holiday.start) >= 10;
        const lastWeek = mondayOf(lastWeekdayBefore(usable ? holiday.start : eve));
        start = addDays(lastWeek, -7);
    } else if (season.id === 'carnival') {
        const cleanMonday = addDays(orthodoxEaster(startYear + 1), -48);
        const holiday = holidayAround(ranges, addDays(cleanMonday, -3), 3);
        const usable = holiday && holiday.start <= cleanMonday && holiday.end >= addDays(cleanMonday, -3);
        start = mondayOf(lastWeekdayBefore(usable ? holiday.start : cleanMonday));
    } else {
        const june = new Date(startYear + 1, 5, 1);
        start = addDays(june, (8 - june.getDay()) % 7);
        const close = readDate(closeDate);
        if (close && startOfDay(close) <= addDays(start, WEEK_DAYS - 1) && close > new Date(startYear + 1, 4, 20)) {
            start = mondayOf(lastWeekdayBefore(close));
        }
    }
    start = startOfDay(start);
    if (from && start < from) return null;
    const end = addDays(start, WEEK_DAYS - 1);
    return {
        rescueId: `${season.id}_${startYear}`,
        season,
        start,
        end,
        newsFrom: addDays(start, -NEWS_DAYS),
        afterUntil: addDays(end, AFTER_DAYS)
    };
}

/** The school year (its September year) that a date belongs to. */
export function schoolStartYear(date) {
    const d = startOfDay(date);
    return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
}

/** Every Rescue of the school year that contains `date`. */
export function rescuesOfYear(date, options = {}) {
    const year = schoolStartYear(date);
    return SEASONS.map((season) => rescueWindow(season.id, year, options)).filter(Boolean);
}

/**
 * The Rescue that matters on `now`: heralded, active or just finished. Returns
 * { ...window, phase, dayNumber, daysToStart, daysLeft } or null.
 */
export function findRescue(now = new Date(), options = {}) {
    const today = startOfDay(now);
    const candidates = [schoolStartYear(today) - 1, schoolStartYear(today)]
        .flatMap((year) => SEASONS.map((season) => rescueWindow(season.id, year, options)))
        .filter(Boolean);
    for (const rescue of candidates) {
        if (today < rescue.newsFrom || today > rescue.afterUntil) continue;
        let phase = 'after';
        if (today < rescue.start) phase = 'news';
        else if (today <= rescue.end) phase = 'active';
        return {
            ...rescue,
            phase,
            dayNumber: phase === 'active' ? daysBetween(rescue.start, today) + 1 : 0,
            daysToStart: Math.max(0, daysBetween(today, rescue.start)),
            daysLeft: phase === 'active' ? daysBetween(today, rescue.end) : 0
        };
    }
    return null;
}

/**
 * Any Rescue seen from `now`: { ...window, phase, dayNumber, daysToStart, daysLeft }.
 * Unlike findRescue it never returns null: a Rescue weeks away is 'news' (with its countdown) and one
 * long past is 'over'. The Calendar opens Rescues this way.
 */
export function rescueOn(rescue, now = new Date()) {
    if (!rescue) return null;
    const today = startOfDay(now);
    let phase = 'over';
    if (today < rescue.start) phase = 'news';
    else if (today <= rescue.end) phase = 'active';
    else if (today <= rescue.afterUntil) phase = 'after';
    return {
        ...rescue,
        phase,
        dayNumber: phase === 'active' ? daysBetween(rescue.start, today) + 1 : 0,
        daysToStart: Math.max(0, daysBetween(today, rescue.start)),
        daysLeft: phase === 'active' ? daysBetween(today, rescue.end) : 0
    };
}

/** The Rescue with this id ("winter_2026"), or null. */
export function rescueById(rescueId, options = {}) {
    const m = String(rescueId || '').match(/^([a-z]+)_(\d{4})$/);
    if (!m) return null;
    return rescueWindow(m[1], Number(m[2]), options);
}

/**
 * The Rescue week a day falls in: { rescue, dayNumber (1 to 7), first, last }, or null.
 * The Calendar marks these days.
 */
export function rescueDayOf(date, options = {}) {
    const day = startOfDay(date);
    const year = schoolStartYear(day);
    for (const rescue of [year - 1, year].flatMap((y) => SEASONS.map((s) => rescueWindow(s.id, y, options)))) {
        if (!rescue || day < rescue.start || day > rescue.end) continue;
        const dayNumber = daysBetween(rescue.start, day) + 1;
        return { rescue, dayNumber, first: dayNumber === 1, last: dayNumber === WEEK_DAYS };
    }
    return null;
}

/** Rescues whose week touches the given month (month 0 to 11). */
export function rescuesInMonth(year, month, options = {}) {
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const start = schoolStartYear(first);
    return [start - 1, start]
        .flatMap((y) => SEASONS.map((s) => rescueWindow(s.id, y, options)))
        .filter((rescue) => rescue && rescue.start <= last && rescue.end >= first);
}

/** The next Rescue after `now` (for "until then" lines). */
export function nextRescue(now = new Date(), options = {}) {
    const today = startOfDay(now);
    return [schoolStartYear(today), schoolStartYear(today) + 1]
        .flatMap((year) => SEASONS.map((season) => rescueWindow(season.id, year, options)))
        .filter((rescue) => rescue && rescue.newsFrom > today)
        .sort((a, b) => a.start - b.start)[0] || null;
}

export function rescueDays(rescue) {
    return Array.from({ length: WEEK_DAYS }, (_, i) => addDays(rescue.start, i));
}
