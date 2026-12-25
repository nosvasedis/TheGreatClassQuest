// features/prodigyYearCore.mjs: the pure half of the Hall of Prodigies. Which months hang in the year's
// row, and the story of a crown in plain words. No state, no DOM. Tests: tests/prodigy-year.test.mjs.
import { getAwardLogMonthlyStarCredit, getAwardReasonLabel } from './awardLogReasonMeta.js';

export const monthKeyOf = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

const named = (date, options) => date.toLocaleString('en-GB', options);

/**
 * Every month of the school year, in order. `outcomes`: Map(monthKey -> { winners, status }) for finished months.
 * state: 'crowned' | 'empty' (finished, no crown) | 'unread' (could not be read) | 'live' (still being earned) | 'ahead'.
 * The row runs from the first month to June, or on to the live month when that is later.
 */
export function yearMonths({ start, latest = null, end = null, outcomes = new Map() }) {
    if (!start) return [];
    const live = latest ? new Date(latest.getFullYear(), latest.getMonth() + 1, 1) : new Date(start.getFullYear(), start.getMonth(), 1);
    const june = new Date(start.getFullYear() + (start.getMonth() > 5 ? 1 : 0), 5, 1);
    const last = Math.max(live.getTime(), (end && end > start ? new Date(end.getFullYear(), end.getMonth(), 1) : june).getTime());
    const months = [];
    for (const at = new Date(start.getFullYear(), start.getMonth(), 1); at.getTime() <= last && months.length < 12; at.setMonth(at.getMonth() + 1)) {
        const key = monthKeyOf(at);
        const outcome = outcomes.get(key);
        let state = 'ahead';
        if (at.getTime() === live.getTime()) state = 'live';
        else if (at < live) state = !outcome || outcome.status === 'unread' ? 'unread' : (outcome.winners.length ? 'crowned' : 'empty');
        months.push({
            key,
            month: at.getMonth(),
            short: named(at, { month: 'short' }).slice(0, 3),
            name: named(at, { month: 'long' }),
            label: named(at, { month: 'long', year: 'numeric' }),
            state,
            winners: state === 'crowned' ? outcome.winners : []
        });
    }
    return months;
}

/** What a hero's stars were for, most first: [{ key, label, stars }]. */
export function starReasons(logs = []) {
    const byReason = new Map();
    logs.forEach((log) => {
        const stars = getAwardLogMonthlyStarCredit(log);
        if (!log?.reason || !(stars > 0)) return;
        const label = getAwardReasonLabel(log.reason);
        const row = byReason.get(label) || { key: log.reason, label, stars: 0 };
        row.stars += stars;
        byReason.set(label, row);
    });
    return [...byReason.values()].sort((a, b) => b.stars - a.stars || a.label.localeCompare(b.label));
}

/** "Anna", "Anna and Ben", "Anna, Ben and Chris". */
export function joinNames(names) {
    return names.length < 2 ? (names[0] || '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

const tidy = (n) => String(Math.round(Number(n) * 10) / 10);
export const starWords = (n) => `${tidy(n)} ${Number(n) === 1 ? 'Star' : 'Stars'}`;

/**
 * Why the crown went where it went, in one or two sentences. `ranked` is the class in order, best first.
 * A growth class (Pre-Junior) hears no numbers and no comparison.
 */
export function crownStory({ ranked = [], winners = [], monthName = '', growth = false }) {
    const first = winners[0];
    if (!first) return '';
    const names = joinNames(winners.map((w) => w.name));
    if (growth) return winners.length > 1 ? `${names} shone together all through ${monthName}.` : `${names} shone all through ${monthName}.`;
    if (winners.length > 1) {
        const each = winners.length === 2 ? 'Both' : `All ${winners.length}`;
        return `${each} earned ${starWords(first.stars)} in ${monthName}, and the tie-breakers were level too. So they share the crown.`;
    }
    const next = ranked.find((hero) => hero.id !== first.id);
    if (!next || Number(next.stars) !== Number(first.stars)) return `${names} earned ${starWords(first.stars)} in ${monthName}, the most in the class.`;
    const more = (field) => (Number(first.stats?.[field]) || 0) > (Number(next.stats?.[field]) || 0);
    let why = 'earned Stars for more different reasons';
    if (more('count3')) why = 'had more big awards of 3 Stars or more';
    else if (more('count2')) why = 'had more awards of 2 Stars';
    return `It was very close: ${starWords(first.stars)} was the top score for more than one hero. ${names} ${why}.`;
}

/**
 * The honour a month's written work gives. `known` is false when that month's trials are no longer kept on
 * this computer: then nothing is said, instead of claiming there was no written work.
 */
export function prodigyHonour(academicAvg, known = true) {
    const avg = Number(academicAvg) || 0;
    if (avg >= 90) return { tone: 'sage', title: 'Ancient Sage', detail: `${avg.toFixed(0)}% in written work` };
    if (avg > 0) return { tone: 'learned', title: 'Learned Hero', detail: `${avg.toFixed(0)}% in written work` };
    return known ? { tone: 'spirit', title: 'Heroic Spirit', detail: 'Crowned for heart and effort' } : null;
}
