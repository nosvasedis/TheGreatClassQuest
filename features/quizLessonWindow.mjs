// Live quiz eligibility follows the same local lesson calendar as Home. Weekend preparation
// remains a separate operation: never play or pay next Monday's curriculum on Saturday.
import { getClassesOnDay, getDDMMYYYY, parseClockToMinutes } from '../utils.js';

export function quizLessonWindow(classId, { classes = [], overrides = [], endDates = {}, now = new Date() } = {}) {
    const cls = classes.find((c) => c.id === classId);
    if (!cls) return { first: false, within: false };
    // Older quiz records can carry numeric weekdays; the canonical school calendar uses strings.
    const calendarClass = Array.isArray(cls.scheduleDays) && cls.scheduleDays.some((d) => typeof d === 'number')
        ? { ...cls, scheduleDays: cls.scheduleDays.map(String) } : cls;
    const ownOverrides = overrides.filter((o) => o.classId === classId);
    const lessonOn = (d) => getClassesOnDay(getDDMMYYYY(d), [calendarClass], ownOverrides, endDates)[0];
    const today = lessonOn(now);
    if (!today) return { first: false, within: false };
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const day = date.getDay() || 7;
    date.setDate(date.getDate() - day + 1);
    let first = true;
    for (let i = 1; i < day; i++, date.setDate(date.getDate() + 1)) {
        if (lessonOn(date)) { first = false; break; }
    }
    const start = parseClockToMinutes(today.timeStart), end = parseClockToMinutes(today.timeEnd);
    const minutes = now.getHours() * 60 + now.getMinutes();
    // Existing legacy classes with unspecified/malformed hours keep all-day eligibility.
    return { first, within: start == null || end == null || (start <= minutes && minutes <= end) };
}
