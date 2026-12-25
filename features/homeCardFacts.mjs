// The facts of Home's lower cards, worked out from what the app already has loaded: the lessons ahead,
// the good news of the week and the homework that waits. Pure (no app state, no DOM); the state is
// gathered by features/homeCards.js. Tests: tests/home-cards.test.mjs.
import { getAwardLogMonthlyStarCredit } from './awardLogReasonMeta.js';

const DAY = 86400000;
const POWERS = new Set(['teamwork', 'creativity', 'respect', 'focus']);
const POWER_NAMES = { teamwork: 'Teamwork', creativity: 'Creativity', respect: 'Respect', focus: 'Focus' };

const noon = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
const plusDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
const daysApart = (from, to) => Math.round((noon(to) - noon(from)) / DAY);
const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || '';

/** Any of the ways the app keeps a moment (Firestore time, Date, number, ISO text) as a Date, or null. */
export function toMoment(value) {
    if (!value) return null;
    const d = typeof value.toDate === 'function' ? value.toDate() : typeof value.seconds === 'number' ? new Date(value.seconds * 1000) : new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
}

/** "today", "yesterday", "on Monday" (this week) */
export function sinceLabel(at, now = new Date()) {
    const days = daysApart(at, now);
    if (days <= 0) return 'today';
    if (days === 1) return 'yesterday';
    return `on ${at.toLocaleDateString('en-GB', { weekday: 'long' })}`;
}

/** "today", "tomorrow", "Friday" (within a week) or "Thu 7 Jan" */
export function untilLabel(at, now = new Date()) {
    const days = daysApart(now, at);
    if (days <= 0) return 'today';
    if (days === 1) return 'tomorrow';
    return at.toLocaleDateString('en-GB', days < 7 ? { weekday: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' });
}

export const WEEK_DAYS = 7;
const LOOK_AHEAD = 28;

/**
 * The teacher's own lessons for seven days from today. When they are all free (a holiday), the seven
 * days begin with the first lesson after it. Null when no lesson is in sight.
 * `lessonsOn(date)` gives a day's classes in order; `dayOf(date)` its name when it is special or closed.
 */
export function weekAhead({ now = new Date(), lessonsOn, dayOf = () => null } = {}) {
    const start = noon(now);
    const look = (from) => Array.from({ length: WEEK_DAYS }, (_, i) => {
        const date = plusDays(from, i);
        return { date, inDays: daysApart(start, date), lessons: lessonsOn(date) || [], special: dayOf(date) };
    });
    let days = look(start); let after = false;
    if (!days.some((d) => d.lessons.length)) {
        let first = null;
        for (let i = WEEK_DAYS; i <= LOOK_AHEAD && !first; i += 1) if ((lessonsOn(plusDays(start, i)) || []).length) first = plusDays(start, i);
        if (!first) return null;
        days = look(first); after = true;
    }
    const lessons = days.reduce((n, d) => n + d.lessons.length, 0);
    return { days, after, lessons, most: Math.max(...days.map((d) => d.lessons.length)) };
}

/**
 * Homework that has not been checked yet: the newest of each class, until the first lesson after the
 * day it was set has passed. `meets(classId, date)` says whether a class has a lesson that day.
 */
export function homeworkWaiting({ assignments = [], classes = [], meets, now = new Date(), limit = 4 } = {}) {
    const today = noon(now);
    return classes.map((cls) => {
        const newest = assignments
            .filter((a) => a.classId === cls.id && (String(a.text || '').trim() || a.photocopies?.pages?.length || a.photocopies?.files?.length))
            .map((a) => ({ a, at: toMoment(a.createdAt) })).filter((x) => x.at)
            .sort((x, y) => y.at - x.at)[0];
        if (!newest || daysApart(newest.at, today) > 45) return null;
        for (let i = 1; i <= 60; i += 1) {
            const due = plusDays(newest.at, i);
            if (!meets(cls.id, due)) continue;
            if (due < today) return null; // already checked
            return { cls, text: String(newest.a.text || '').trim(), pages: newest.a.photocopies?.pages?.length || 0, due, when: untilLabel(due, now) };
        }
        return null;
    }).filter(Boolean).sort((a, b) => a.due - b.due || String(a.cls.timeStart || '').localeCompare(String(b.cls.timeStart || ''))).slice(0, limit);
}

/**
 * The week's good news from these classes: a class through the Portal, a bounty won, a Hero of the
 * Day, a seal pressed, an award of three stars. Every hero is named once and only for something good,
 * because Home may be on the projector. Nothing here speaks of marks.
 */
export function goodNews({ classes = [], students = [], awardLogs = [], bounties = [], pages = [], presses = [], now = new Date(), parseDate, limit = 5 } = {}) {
    const byClass = new Map(classes.map((c) => [c.id, c]));
    const heroes = new Map(students.filter((s) => byClass.has(s.classId) && s.enrollmentStatus !== 'inactive').map((s) => [s.id, s]));
    const news = [];
    const add = (kind, at, cls, words, extra = {}) => {
        const days = at ? daysApart(at, now) : -1;
        if (cls && days >= 0 && days < 7) news.push({ kind, at, day: noon(at).getTime(), cls, words, when: sinceLabel(at, now), hero: null, ...extra });
    };
    classes.forEach((c) => add('portal', toMoment(c.questCompletedAt), c, 'went through the Crystal Portal'));
    bounties.forEach((b) => {
        if (b.status === 'completed' && !b.source && b.type !== 'timer') add('bounty', toMoment(b.claimedAt), byClass.get(b.classId), `won the bounty “${b.title || 'Bounty'}”`);
    });
    pages.forEach((p) => {
        const name = String(p.hero || '').trim().toLowerCase();
        const hero = name && [...heroes.values()].find((s) => s.classId === p.classId && String(s.name || '').trim().toLowerCase() === name);
        if (hero) add('crown', parseDate(p.date), byClass.get(p.classId), 'was Hero of the Day', { hero });
    });
    presses.forEach((p) => { const hero = heroes.get(p.studentId); if (hero) add('seal', new Date(p.at), byClass.get(hero.classId), p.seal.told, { hero, seal: p.seal }); });
    awardLogs.forEach((log) => {
        const hero = heroes.get(log.studentId);
        if (hero && POWERS.has(log.reason) && getAwardLogMonthlyStarCredit(log) >= 3) add('power', parseDate(log.date), byClass.get(hero.classId), `shone in ${POWER_NAMES[log.reason]}`, { hero, power: log.reason });
    });
    const weight = { portal: 0, crown: 1, seal: 2, bounty: 3, power: 4 };
    const named = new Set(); const told = { power: 0, seal: 0, crown: 0, bounty: 0, portal: 0 };
    return news
        .sort((a, b) => b.day - a.day || weight[a.kind] - weight[b.kind] || b.at - a.at || String(a.hero?.name || a.cls.name).localeCompare(String(b.hero?.name || b.cls.name)))
        .filter((x) => {
            // One line for a hero, and no more than three of a kind, so the news stays varied.
            if (x.hero && named.has(x.hero.id)) return false;
            if (told[x.kind] >= 3) return false;
            if (x.hero) named.add(x.hero.id);
            told[x.kind] += 1;
            return true;
        })
        .slice(0, limit)
        .map((x) => ({ ...x, name: x.hero ? firstName(x.hero.name) : x.cls.name }));
}

/** The class a little something is chosen for: with you now, next today, or the next in the week. */
export function nextClassOf({ rows = [], mineIds = new Set(), week = null } = {}) {
    const mine = rows.filter((r) => mineIds.has(r.cls.id));
    const now = mine.find((r) => r.status === 'now') || mine.find((r) => r.status === 'later');
    if (now) return now.cls;
    return week?.days.find((d) => d.inDays > 0 && d.lessons.length)?.lessons[0] || null;
}
