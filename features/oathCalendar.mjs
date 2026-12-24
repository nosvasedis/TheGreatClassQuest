/**
 * The time of an Ember Oath, counted in real lessons. Pure; covered by tests/oath-calendar.test.mjs.
 *
 * The one rule: a promise lasts a number of lessons, and days without a lesson don't count.
 * Holidays, one-day closures and cancelled lessons move its end; make-up lessons count. Nothing is
 * stored for this: the end is worked out from the start each time, so promises made before this rule,
 * and promises whose school calendar changes later, are always right.
 *
 * `cal` is one class's calendar (features/oathCalendarLive.js builds it from the live schedule):
 *   meets(iso)      a lesson really happens that day
 *   scheduled(iso)  the timetable has a lesson that weekday, whatever the calendar says
 *   closure(iso)    { name } when the school is closed that day, else null
 *   perWeek         lessons in a normal week
 */
import { addDaysIso, daysBetweenIso, toIsoDay } from '../utils/schoolCalendar.mjs';

const FAR = 150; // days to look ahead: eight weeks of lessons and the longest holidays
const NEAR = 60;

function nextMeeting(iso, cal, days = FAR) {
    for (let i = 1; i <= days; i += 1) { const d = addDaysIso(iso, i); if (cal.meets(d)) return d; }
    return '';
}
function lastMeeting(iso, cal, days = NEAR) {
    for (let i = 1; i <= days; i += 1) { const d = addDaysIso(iso, -i); if (cal.meets(d)) return d; }
    return '';
}
/** Up to `count` lesson days after a day (that day itself is not counted). */
export function lessonsAfter(iso, count, cal) {
    const out = [];
    for (let i = 1; i <= FAR && out.length < count; i += 1) { const d = addDaysIso(iso, i); if (cal.meets(d)) out.push(d); }
    return out;
}
/** Scheduled days between two dates that had no lesson, and the holiday that took the first of them. */
function skipped(from, to, cal) {
    let days = 0, name = '', long = 0;
    for (let i = 1, n = daysBetweenIso(from, to); i < n; i += 1) {
        const d = addDaysIso(from, i), closed = cal.closure(d);
        if (closed) long += 1;
        if (!cal.scheduled(d) || cal.meets(d)) continue;
        days += 1;
        if (closed && !name) name = closed.name || 'school break';
    }
    return { days, name, long };
}

/**
 * What kind of day this is for the class.
 * kind: 'lesson' | 'before-break' | 'back' | 'last' (the year's last lesson) on a lesson day;
 *       'resting' (a holiday) | 'cancelled' | 'between' | 'over' (no lessons left) on any other day.
 */
export function classDay(today, cal) {
    const meets = cal.meets(today), prev = lastMeeting(today, cal), next = nextMeeting(today, cal);
    const base = { today, meets, prev, next, name: '' };
    if (meets) {
        if (!next) return { ...base, kind: 'last' };
        const ahead = skipped(today, next, cal);
        if (ahead.name) return { ...base, kind: 'before-break', name: ahead.name };
        const behind = prev ? skipped(prev, today, cal) : { name: '' };
        return behind.name ? { ...base, kind: 'back', name: behind.name } : { ...base, kind: 'lesson' };
    }
    if (!next) return { ...base, kind: 'over' };
    const gap = skipped(prev || addDaysIso(today, -1), next, cal);
    if (gap.name) return { ...base, kind: 'resting', name: gap.name };
    return { ...base, kind: cal.scheduled(today) ? 'cancelled' : 'between' };
}

/** How many lessons a promise of `weeks` weeks lasts; always enough to light all its embers. */
export function oathLessonCount(weeks, embers, perWeek) {
    return Math.max(Math.round(Number(weeks) || 1) * Math.max(1, Number(perWeek) || 1), Number(embers) || 1);
}

/** The time of a promise that would start on `date`: { lessons, until, short } (short: the year ends first). */
export function planOathTime({ weeks, embers, date }, cal) {
    const want = oathLessonCount(weeks, embers, cal.perWeek);
    const days = lessonsAfter(date, want, cal);
    return { lessons: days.length, until: days.at(-1) || date, short: days.length < want };
}

/**
 * Where a promise stands today: { until, left, over }.
 * left counts today's lesson too; over means its lessons are complete, never merely "late".
 */
export function oathTime(oath, today, cal) {
    const start = toIsoDay(oath?.startDate), due = toIsoDay(oath?.dueDate);
    if (!start || !due) return { until: '', left: 0, over: false };
    const weeks = Math.max(1, Math.round(daysBetweenIso(start, due) / 7));
    const { until } = planOathTime({ weeks, embers: oath.target?.count, date: start }, cal);
    let left = 0;
    for (let d = today; d <= until; d = addDaysIso(d, 1)) if (cal.meets(d) && d >= start) left += 1;
    return { until, left, over: until < today };
}

const DAY = { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' };
/** "Friday 8 January" */
export const sayDay = (iso, options = DAY) => (iso ? new Intl.DateTimeFormat('en-GB', options).format(new Date(iso + 'T12:00:00Z')).replace(',', '') : '');
/** "Fri 8 Jan" */
export const sayDayShort = (iso) => sayDay(iso, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const the = (name) => (/holiday|break/i.test(name) && !/^the /i.test(name) ? 'the ' + name : name);

/** A promise's time in a few words. Never a countdown that shames, never "late". */
export function oathTimeLabel(time, day) {
    if (!time?.until) return '';
    if (time.over) return 'Its lessons are complete';
    if (time.left <= 0) return 'No lessons left this year';
    if (time.left === 1) return day?.meets ? 'Last lesson today' : 'One lesson left';
    return time.left + ' lessons left';
}

/** One line for a class with promises, or '' on an ordinary lesson day. */
export function classDayLine(day) {
    switch (day?.kind) {
        case 'before-break': return `Last lesson before ${the(day.name)}. The embers wait until ${sayDay(day.next)}.`;
        case 'back': return `Welcome back from ${the(day.name)}. Every ember is still warm.`;
        case 'last': return 'The last lesson of the year. A good day to keep a promise.';
        case 'resting': return `Resting for ${the(day.name)}, back on ${sayDay(day.next)}.`;
        case 'cancelled': return `No lesson today. The embers wait for ${sayDay(day.next)}.`;
        case 'between': return `No lesson today. The next one is on ${sayDay(day.next)}.`;
        case 'over': return 'The lessons of this year are over. The embers rest.';
        default: return '';
    }
}

/** The Campfire's last line: when the class meets again. '' when the calendar does not know. */
export function goodNightLine(day) {
    if (!day) return '';
    if (day.kind === 'last' || (day.kind === 'over' && !day.next)) return 'This was the last fire of the year. Take its warmth with you.';
    if (!day.next) return '';
    if (day.kind === 'before-break' || day.kind === 'resting') return `Enjoy ${the(day.name)}. Our fire waits until ${sayDay(day.next)}.`;
    return `See you on ${sayDay(day.next)}.`;
}

/**
 * The lesson a check-in or a moment belongs to: today when there is a lesson, else the last lesson
 * (a teacher finishing the notes at home). '' when the promise is newer than that lesson.
 */
export function lessonForMoment(oath, day) {
    if (day.meets) return day.today;
    return day.prev && day.prev >= toIsoDay(oath?.startDate) ? day.prev : '';
}

/** The same day in the few words a small card has room for: { hearth, oaths } ('' keeps the card's own words). */
export function classDayShort(day) {
    switch (day?.kind) {
        case 'before-break': return { hearth: `The last fire before ${the(day.name)}`, oaths: `Next lesson ${sayDayShort(day.next)}` };
        case 'back': return { hearth: 'Welcome back round the fire', oaths: 'Welcome back, heroes' };
        case 'last': return { hearth: 'The last fire of the year', oaths: 'The last lesson of the year' };
        case 'resting': return { hearth: '', oaths: `Resting until ${sayDayShort(day.next)}` };
        case 'cancelled':
        case 'between': return { hearth: '', oaths: `Next lesson ${sayDayShort(day.next)}` };
        case 'over': return { hearth: '', oaths: 'Resting until the new year' };
        default: return { hearth: '', oaths: '' };
    }
}
