// features/dockRemindersCore.mjs: pure day sums for features/dockReminders.js.

/** Is today's the last lesson a class has up to and including `lastDay`? `meetsOn(date)` knows its timetable. */
export function isLastLessonBy(today, lastDay, meetsOn) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (day > lastDay || !meetsOn(day)) return false;
    for (day.setDate(day.getDate() + 1); day <= lastDay; day.setDate(day.getDate() + 1)) if (meetsOn(day)) return false;
    return true;
}
