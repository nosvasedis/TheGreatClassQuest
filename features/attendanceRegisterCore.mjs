// The Attendance Chronicle's rules, with no page and no app state: what the month's lessons look
// like, who was here, what one day's card says. Drawn by ui/modals/attendanceView.mjs, fed by
// ui/modals/attendance.js. A record exists only for an absence. Dates are DD-MM-YYYY.

const WEEKDAY_MONDAY_FIRST = (date) => (date.getDay() + 6) % 7;
const GRACE_MS = 15000;

export function parseDay(key) {
    const [d, m, y] = String(key || '').split('-').map(Number);
    return y ? new Date(y, m - 1, d) : null;
}

export function dayLabel(key, options = { weekday: 'short', day: 'numeric', month: 'short' }) {
    const date = parseDay(key);
    return date ? date.toLocaleDateString('en-GB', options) : String(key || '');
}

export const markKey = (studentId, date) => `${studentId}|${date}`;

/**
 * Saved records with the teacher's latest taps on top, so a slow save never flips a lantern back.
 * marks: Map(markKey → { studentId, date, absent, savedAt? }). Marks the records already agree with
 * are forgotten here.
 */
export function withMarks(records = [], marks = new Map(), now = Date.now()) {
    let out = records;
    for (const [key, mark] of [...marks]) {
        const mine = (r) => String(r.studentId) === String(mark.studentId) && r.date === mark.date;
        const saved = records.some(mine);
        if (mark.savedAt != null && (saved === mark.absent || now - mark.savedAt > GRACE_MS)) { marks.delete(key); continue; }
        if (mark.absent && !saved) out = [...out, { studentId: mark.studentId, date: mark.date }];
        else if (!mark.absent && saved) out = out.filter((r) => !mine(r));
    }
    return out;
}

const CANCELLED_WHY = { teacher: 'The teacher could not hold it.', class: 'The class did not meet.', school: 'The school was closed.' };

/** What kind of day it is, in the words the lesson card uses. */
export function describeDay({ key, date, insight }, todayMs) {
    const upcoming = date.getTime() > todayMs;
    switch (insight.kind) {
        case 'lesson': {
            const name = insight.makeupFor ? `Make-up lesson for ${dayLabel(insight.makeupFor)}` : insight.oneTime ? 'Extra lesson' : 'Lesson day';
            return upcoming ? { type: 'upcoming', name: 'Coming up', line: `${name}. Its lanterns are lit on the day.` } : { type: 'lesson', name, line: '' };
        }
        case 'school_holiday': return { type: 'break', name: insight.label || 'School holiday', line: 'The school is on a break. Nobody is counted away.' };
        case 'class_cancelled': return {
            type: 'cancelled',
            name: 'No lesson this day',
            line: [CANCELLED_WHY[insight.reason] || 'The lesson was cancelled.', 'Nobody is counted away.', insight.makeupDate ? `Made up on ${dayLabel(insight.makeupDate)}.` : ''].filter(Boolean).join(' '),
        };
        case 'before_term': return { type: 'outside', name: 'Before lessons began', line: 'The school year had not opened yet.' };
        case 'after_term': return { type: 'outside', name: 'After the class ended', line: 'This is past the class end date in your settings.' };
        default: return { type: 'off', name: 'No lesson', line: 'This class does not meet on this weekday.' };
    }
}

/** The day the window opens on: today's lesson, else the last lesson held, else today, else the 1st. */
export function pickDay(wanted, { days, lessonDates, todayKey }) {
    if (days.some((d) => d.key === wanted)) return wanted;
    if (lessonDates.includes(todayKey)) return todayKey;
    return lessonDates[lessonDates.length - 1] || (days.some((d) => d.key === todayKey) ? todayKey : days[0]?.key) || null;
}

/**
 * The whole month as the window shows it.
 * @param {{ students: Array, records: Array, lessonDates: string[], days: Array<{key, date, insight}>,
 *           todayKey: string, selected?: string, sort?: 'name'|'away' }} input
 */
export function buildRegister({ students = [], records = [], lessonDates = [], days = [], todayKey, selected = null, sort = 'name' }) {
    const todayMs = parseDay(todayKey)?.getTime() ?? 0;
    const held = new Set(lessonDates);
    const roster = new Set(students.map((s) => String(s.id)));
    const awayByDay = new Map(lessonDates.map((key) => [key, new Set()]));
    for (const r of records) {
        if (held.has(r.date) && roster.has(String(r.studentId))) awayByDay.get(r.date).add(String(r.studentId));
    }
    const pick = pickDay(selected, { days, lessonDates, todayKey });
    const insightOf = new Map(days.map((d) => [d.key, d.insight]));

    const rows = students.map((s) => {
        const marks = lessonDates.map((key) => ({ key, absent: awayByDay.get(key).has(String(s.id)) }));
        const away = marks.filter((m) => m.absent).length;
        return { id: s.id, name: String(s.name || ''), avatar: s.avatar || '', marks, away, here: marks.length - away, always: marks.length > 0 && !away };
    }).sort((a, b) => (sort === 'away' ? b.away - a.away : 0) || a.name.localeCompare(b.name));

    const columns = lessonDates.map((key) => ({
        key,
        day: parseDay(key).getDate(),
        weekday: dayLabel(key, { weekday: 'short' }),
        away: awayByDay.get(key).size,
        isToday: key === todayKey,
        makeupFor: insightOf.get(key)?.makeupFor || null,
        selected: key === pick,
    }));

    const cells = days.map((d) => {
        const lessonHeld = held.has(d.key);
        const story = describeDay(d, todayMs);
        return {
            key: d.key,
            day: d.date.getDate(),
            type: lessonHeld ? 'lesson' : story.type,
            name: lessonHeld && story.type !== 'lesson' ? 'Extra lesson' : story.name,
            line: lessonHeld ? '' : story.line,
            away: lessonHeld ? awayByDay.get(d.key).size : 0,
            isToday: d.key === todayKey,
            selected: d.key === pick,
        };
    });

    const possible = students.length * lessonDates.length;
    const away = rows.reduce((sum, r) => sum + r.away, 0);
    const chosen = cells.find((c) => c.key === pick) || null;
    return {
        rows,
        columns,
        calendar: { lead: days.length ? WEEKDAY_MONDAY_FIRST(days[0].date) : 0, cells },
        facts: {
            heroes: students.length,
            lessons: lessonDates.length,
            rate: possible ? Math.round(((possible - away) / possible) * 100) : null,
            always: rows.filter((r) => r.always).length,
            daysOff: cells.filter((c) => c.type === 'break').length,
        },
        chosen: chosen && { ...chosen, awayHeroes: rows.filter((r) => r.marks.some((m) => m.key === pick && m.absent)) },
        sort,
    };
}
