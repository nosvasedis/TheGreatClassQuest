/**
 * The small paper calendar used wherever a teacher picks one day (Quest Board test date, marking sheet date).
 * Pure day arithmetic: no state, no DOM. View and wiring: features/questDatePicker.js.
 */

const pad = (n) => String(n).padStart(2, '0');
export const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseIso(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12) : null;
}

export const noon = (d) => { const c = new Date(d); c.setHours(12, 0, 0, 0); return c; };
export const addDays = (d, n) => { const c = noon(d); c.setDate(c.getDate() + n); return c; };
export const sameDay = (a, b) => Boolean(a && b && isoOf(a) === isoOf(b));

/** The same day of another month, or that month's last day when it is shorter. */
export function sameDayInMonth(date, monthStep) {
    const first = new Date(date.getFullYear(), date.getMonth() + monthStep, 1, 12);
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return new Date(first.getFullYear(), first.getMonth(), Math.min(date.getDate(), days), 12);
}

/** The weeks (Monday first) that cover a month. */
export function monthWeeks(view) {
    const first = new Date(view.getFullYear(), view.getMonth(), 1, 12);
    const lead = (first.getDay() + 6) % 7;
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const start = addDays(first, -lead);
    return Array.from({ length: Math.ceil((lead + days) / 7) }, (_, w) => Array.from({ length: 7 }, (__, i) => addDays(start, w * 7 + i)));
}

export function relativeWords(date, today) {
    const diff = Math.round((noon(date) - noon(today)) / 86400000);
    if (diff === 0) return 'today';
    if (diff === 1) return 'tomorrow';
    if (diff === -1) return 'yesterday';
    if (diff > 1 && diff < 14) return `in ${diff} days`;
    if (diff >= 14) return `in ${Math.round(diff / 7)} weeks`;
    return diff > -14 ? `${-diff} days ago` : `${Math.round(-diff / 7)} weeks ago`;
}

/** Whether a yyyy-mm-dd day lies inside the open range (either end may be missing). */
export const inRange = (iso, min, max) => (!min || iso >= min) && (!max || iso <= max);

/** The nearest lesson day before (-1) or after (1) a date; null when none lies within 60 days. */
export function nearestLesson(from, direction, isLesson) {
    for (let i = 1; i <= 60; i += 1) {
        const d = addDays(from, i * direction);
        if (isLesson(d)) return d;
    }
    return null;
}

/**
 * The one-tap days above the calendar. 'plan' looks ahead (a test to come),
 * 'mark' looks back (papers that were written).
 */
export function quickPicks({ mode = 'plan', today, isLesson, min = '', max = '' }) {
    const lesson = nearestLesson(today, mode === 'mark' ? -1 : 1, isLesson);
    const picks = mode === 'mark'
        ? [{ label: 'Today', date: today }, { label: 'Yesterday', date: addDays(today, -1) }, lesson && { label: 'Last lesson', date: lesson, lesson: true }]
        : [lesson && { label: 'Next lesson', date: lesson, lesson: true }, { label: 'In a week', date: addDays(today, 7) }, { label: 'In 2 weeks', date: addDays(today, 14) }];
    const seen = new Set();
    return picks.filter((p) => {
        if (!p) return false;
        const iso = isoOf(p.date);
        if (!inRange(iso, min, max) || seen.has(iso)) return false;
        seen.add(iso);
        return true;
    });
}
