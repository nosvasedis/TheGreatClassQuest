// features/oathCalendarLive.js — one class's real lesson days, for features/oathCalendar.mjs.
// Reads the schedule, make-up and cancelled lessons, the school calendar and the class's last day from state.
import * as state from '../state.js';
import { doesClassMeetOnDate, getLocalIsoDateString } from '../utils.js';
import { findClosureRange, weekdayOfIso } from '../utils/schoolCalendar.mjs';
import { classDay } from './oathCalendar.mjs';

/** The calendar of a class right now. Days are remembered while this one object is used. */
export function classCalendar(classId) {
    const classes = [...(state.get('allTeachersClasses') || []), ...(state.get('allSchoolClasses') || [])];
    const days = (classes.find((c) => c.id === classId)?.scheduleDays || []).map(String);
    const overrides = state.get('allScheduleOverrides') || [], holidays = state.get('schoolHolidayRanges') || [];
    const ends = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};
    const seen = new Map();
    return {
        perWeek: days.length || 1,
        meets(iso) {
            if (!seen.has(iso)) seen.set(iso, doesClassMeetOnDate(classId, iso, classes, overrides, holidays, ends));
            return seen.get(iso);
        },
        scheduled: (iso) => days.includes(String(weekdayOfIso(iso))),
        closure: (iso) => findClosureRange(iso, holidays)
    };
}

export const classDayNow = (classId, cal = classCalendar(classId)) => classDay(getLocalIsoDateString(), cal);
