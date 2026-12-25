import { getLocalMonthKey, isTeacherBoonWindow } from './utils/teacherBoonWindow.mjs';
import { getQuestLeagueDefinition } from './constants.js';
import { HEADER_WEATHER_CLASSES } from './features/weatherTheme.js';
import { refreshSkyLight } from './features/skyWeatherStage.js';
import { rememberSunTimes, loadingSkyPlan } from './features/skyMemory.mjs';
import { paintHeaderDateTime } from './ui/headerClock.js';
import {
    defaultSolarTimes,
    isNightTime,
    resolveDayPart,
    greetingForDayPart,
    gradientForDayPart
} from './utils/dayPart.mjs';
import { isBeforeSchoolYearOpening } from './utils/schoolYearOpening.mjs';
import { getEffectiveHolidayRanges, toIsoDay } from './utils/schoolCalendar.mjs';

export { isBeforeSchoolYearOpening };

/**
 * Mirror header weather onto the Award expanding sky (and related chrome)
 * so immersive styles do not depend on sibling CSS combinators.
 */
export function syncAwardSkyWeather(sourceEl) {
    const header = sourceEl
        || document.querySelector('#award-header-atmosphere header')
        || document.querySelector('header');
    const next = HEADER_WEATHER_CLASSES.filter((name) => header?.classList?.contains(name));
    for (const id of ['award-immersive-sky', 'app-screen', 'm-teacher-header']) {
        const el = document.getElementById(id);
        if (!el || el === header) continue;
        el.classList.remove(...HEADER_WEATHER_CLASSES);
        if (next.length) el.classList.add(...next);
    }
}

export function simpleHashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return Math.abs(hash);
}

export function getCountdownParts(endsAt, nowMs = Date.now()) {
    const endMs = new Date(endsAt || '').getTime();
    if (Number.isNaN(endMs)) {
        return {
            valid: false,
            expired: true,
            totalMs: 0,
            days: 0,
            hours: 0,
            minutes: 0,
            seconds: 0
        };
    }

    const diff = Math.max(0, endMs - nowMs);
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return {
        valid: true,
        expired: diff <= 0,
        totalMs: diff,
        totalSeconds,
        days,
        hours,
        minutes,
        seconds
    };
}

export function formatCountdownCompact(endsAt, expiredLabel = 'Expired') {
    const parts = getCountdownParts(endsAt);
    if (!parts.valid) return '';
    if (parts.expired) return expiredLabel;
    if (parts.days > 0) {
        return `${parts.days}d ${String(parts.hours).padStart(2, '0')}h ${String(parts.minutes).padStart(2, '0')}m`;
    }
    const totalHours = Math.floor(parts.totalSeconds / 3600);
    return `${String(totalHours).padStart(2, '0')}h ${String(parts.minutes).padStart(2, '0')}m`;
}

export function formatCountdownClock(endsAt, options = {}) {
    const {
        expiredLabel = '00:00',
        includeSeconds = true,
        allowDays = true
    } = options;
    const parts = getCountdownParts(endsAt);
    if (!parts.valid) return '';
    if (parts.expired) return expiredLabel;

    if (allowDays && parts.days > 0) {
        return includeSeconds
            ? `${parts.days}d ${String(parts.hours).padStart(2, '0')}:${String(parts.minutes).padStart(2, '0')}:${String(parts.seconds).padStart(2, '0')}`
            : `${parts.days}d ${String(parts.hours).padStart(2, '0')}:${String(parts.minutes).padStart(2, '0')}`;
    }

    const totalHours = Math.floor(parts.totalSeconds / 3600);
    if (includeSeconds) {
        return `${String(totalHours).padStart(2, '0')}:${String(parts.minutes).padStart(2, '0')}:${String(parts.seconds).padStart(2, '0')}`;
    }
    return `${String(totalHours).padStart(2, '0')}:${String(parts.minutes).padStart(2, '0')}`;
}

export function getCountdownTone(endsAt) {
    const parts = getCountdownParts(endsAt);
    if (!parts.valid || parts.expired) return 'expired';
    if (parts.totalMs <= 60000) return 'critical';
    if (parts.totalMs <= 900000) return 'warning';
    return 'calm';
}

const DEFAULT_WEATHER_LOCATION = {
    name: 'Athens',
    admin1: 'Attica',
    country: 'Greece',
    countryCode: 'GR',
    timezone: 'auto',
    latitude: 37.9667,
    longitude: 23.6667
};

let activeWeatherLocation = { ...DEFAULT_WEATHER_LOCATION };

export function normalizeWeatherLocation(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const latitude = raw.latitude == null || raw.latitude === '' ? NaN : Number(raw.latitude);
    const longitude = raw.longitude == null || raw.longitude === '' ? NaN : Number(raw.longitude);
    const name = typeof raw.name === 'string' ? raw.name.trim() : '';

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !name
        || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
        return null;
    }

    return {
        name,
        admin1: typeof raw.admin1 === 'string' ? raw.admin1 : '',
        country: typeof raw.country === 'string' ? raw.country : '',
        countryCode: typeof raw.countryCode === 'string' ? raw.countryCode : '',
        timezone: typeof raw.timezone === 'string' ? raw.timezone : 'auto',
        latitude,
        longitude
    };
}

export function getDefaultWeatherLocation() {
    return { ...DEFAULT_WEATHER_LOCATION };
}

export function getActiveWeatherLocation() {
    return { ...activeWeatherLocation };
}

export function setWeatherCoordinates(location) {
    const previousKey = getWeatherCacheKey('location', activeWeatherLocation);
    const normalized = normalizeWeatherLocation(location);
    activeWeatherLocation = normalized ? normalized : { ...DEFAULT_WEATHER_LOCATION };
    if (previousKey !== getWeatherCacheKey('location', activeWeatherLocation) && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gcq:weather-location'));
    }
    return getActiveWeatherLocation();
}

export function getWeatherCacheKey(prefix, location) {
    const normalized = normalizeWeatherLocation(location) || activeWeatherLocation;
    const lat = normalized.latitude.toFixed(4);
    const lon = normalized.longitude.toFixed(4);
    return `${prefix}_${lat}_${lon}`;
}

// Global Solar Data (school location)
// Until the API answers, the sun the loading screen painted: this device's
// remembered sunrise and sunset, else worked out for the school (or Athens).
// A fixed 06:30/20:30 guess here once opened the app in daylight on winter
// evenings, then melted it to night when the real times arrived.
function initialSolarData() {
    try {
        const { sun } = loadingSkyPlan();
        if (Number.isFinite(sun?.sunrise) && Number.isFinite(sun?.sunset)) return { sunrise: sun.sunrise, sunset: sun.sunset };
    } catch (_) { /* fall back to the fixed guess */ }
    return defaultSolarTimes();
}
export let solarData = initialSolarData();

export async function fetchSolarCycle() {
    try {
        const lat = activeWeatherLocation.latitude;
        const lng = activeWeatherLocation.longitude;
        const response = await fetch(`https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lng}&formatted=0`);
        const data = await response.json();
        if (data.status === 'OK') {
            solarData.sunrise = new Date(data.results.sunrise).getTime();
            solarData.sunset = new Date(data.results.sunset).getTime();
            rememberSunTimes(solarData, { place: { latitude: lat, longitude: lng } });
        }
    } catch (e) { console.warn("Using default solar times."); }
}

export function getSolarTimes() {
    const fallback = defaultSolarTimes();
    return {
        sunrise: Number.isFinite(solarData?.sunrise) ? solarData.sunrise : fallback.sunrise,
        sunset: Number.isFinite(solarData?.sunset) ? solarData.sunset : fallback.sunset
    };
}

/** Shared day part + greeting so the home greeting always matches the weather card. */
export function getCurrentDayPart(nowTime = Date.now()) {
    const { sunrise, sunset } = getSolarTimes();
    const part = resolveDayPart(nowTime, sunrise, sunset);
    return {
        isNight: part === 'night',
        part,
        greeting: greetingForDayPart(part),
        gradient: gradientForDayPart(part)
    };
}

let lastSkyLightMinute = -1;
let lastSkyLightNight = null;

export function updateDateTime() {
    const now = new Date();
    const header = document.querySelector('#award-header-atmosphere header')
        || document.querySelector('header');
    const wallScreen = document.getElementById('dynamic-wallpaper-screen');

    // 1. Real-Time Solar Check (Greece/Rentis)
    // We use the solarData fetched earlier, or defaults
    const nowTime = now.getTime();
    const { sunrise, sunset } = getSolarTimes();

    // One shared rule: it is night after sunset or before sunrise.
    const isNight = isNightTime(nowTime, sunrise, sunset);

    // 2. The sky first, then the classes, in the same tick: the header's pills, the clouds, the
    // land and the sky all turn on one second (styles/nightfall.css blends them). The light moves
    // once a minute, and at once when the sun sets or rises in the middle of one.
    const minute = Math.floor(nowTime / 60000);
    if (minute !== lastSkyLightMinute || isNight !== lastSkyLightNight) {
        lastSkyLightMinute = minute;
        lastSkyLightNight = isNight;
        refreshSkyLight({ now: nowTime, sunrise, sunset });
    }
    document.querySelectorAll('header.gcq-sky-header').forEach((el) => el.classList.toggle('header-night', isNight));
    if (isNight) {
        document.body.classList.add('night-mode');
        if (header) header.classList.add('header-night');
        if (wallScreen) wallScreen.classList.add('is-night');
    } else {
        document.body.classList.remove('night-mode');
        if (header) header.classList.remove('header-night');
        if (wallScreen) wallScreen.classList.remove('is-night');
    }
    syncAwardSkyWeather(header);

    // Date words and clock digits are painted as glyphs, so a turning minute or hour
    // fades only the digits that changed (ui/headerClock.js). Teacher + School Office.
    paintHeaderDateTime(now);

    // 4. Force Wallpaper Re-Check (updates weather visuals in night mode)
    if (wallScreen && !wallScreen.classList.contains('hidden')) {
        // Dispatch a custom event or call the init function if exported
        // Since we can't easily cross-call here, we rely on the CSS .is-night classes we just set
    }
}

/** Local calendar day as YYYY-MM-DD (unlike toISOString, which uses UTC). */
export function getLocalIsoDateString(date = new Date()) {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getDDMMYYYY(date = new Date()) {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
}

export function parseDDMMYYYY(dateString) {
    if (!dateString || typeof dateString !== 'string') return new Date();
    const parts = dateString.split(/[-/]/);
    if (parts.length !== 3) return new Date();
    if (parts[0].length === 4) {
        return new Date(parts[0], parts[1] - 1, parts[2]);
    } else {
        return new Date(parts[2], parts[1] - 1, parts[0]);
    }
}

export function getAgeGroupForLeague(league) {
    return getQuestLeagueDefinition(league)?.ageGroup || 'all ages';
}

export function getAgeCategoryForLeague(league) {
    return getQuestLeagueDefinition(league)?.ageCategory || 'senior';
}

export function getAgeTierForLeague(league) {
    return getQuestLeagueDefinition(league)?.ageTier || 'senior';
}

export function isYoungLearnerLeague(league) {
    return getQuestLeagueDefinition(league)?.isYoungLearner === true;
}

export function getLeagueAiAudience(league) {
    return getQuestLeagueDefinition(league)?.aiAudience
        || 'students of mixed ages (clear, fun, and educational language)';
}

export function getLeagueAiVisualStyle(league) {
    return getQuestLeagueDefinition(league)?.aiVisualStyle
        || 'clear, engaging educational illustration for mixed ages, no text';
}

/** Today in canonical DD-MM-YYYY (local). Use with datesMatch/parseFlexibleDate everywhere. */
export function getTodayDateString() {
    return getDDMMYYYY(new Date());
}

/**
 * Parse a 24-hour "H:MM" or "HH:MM" time string to total minutes since midnight.
 * Returns null for missing or malformed input.
 */
export function parseClockToMinutes(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    // Accept common teacher-entered variants: 9:5, 9.05, 09:05:00, 9:05am.
    const m = value
        .trim()
        .toLowerCase()
        .replace(/[\uFF1A\u02D0]/g, ':')
        .match(/^(\d{1,2})(?::|\.)(\d{1,2})(?::\d{1,2})?\s*(am|pm)?$/i);
    if (!m) return null;
    let hours = Number(m[1]);
    const minutes = Number(m[2]);
    const ampm = (m[3] || '').toLowerCase();

    if (ampm) {
        if (hours < 1 || hours > 12) return null;
        if (ampm === 'am') {
            if (hours === 12) hours = 0;
        } else if (ampm === 'pm') {
            if (hours !== 12) hours += 12;
        }
    }

    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
    return (hours * 60) + minutes;
}

export function isClassWindowActiveAt(timeStart, timeEnd, now = new Date()) {
    const s = parseClockToMinutes(timeStart);
    const e = parseClockToMinutes(timeEnd);
    if (s == null || e == null) return false;
    const n = (now.getHours() * 60) + now.getMinutes();
    return n >= s && n <= e;
}

export function findCurrentLessonClass(classes = [], now = new Date()) {
    return (classes || []).find((classData) =>
        isClassWindowActiveAt(classData?.timeStart, classData?.timeEnd, now)
    ) || null;
}

/** Minutes a finished lesson stays selected before follow-schedule falls back to General. */
export const LESSON_END_GRACE_MINUTES = 15;

/**
 * The class in session, or else the lesson that ended within the grace window
 * (latest-ending wins). A lesson in session always takes over from one in grace.
 */
export function findLessonClassWithGrace(classes = [], now = new Date(), graceMinutes = LESSON_END_GRACE_MINUTES) {
    const live = findCurrentLessonClass(classes, now);
    if (live) return live;
    const n = (now.getHours() * 60) + now.getMinutes();
    let best = null;
    let bestEnd = -1;
    for (const classData of classes || []) {
        const s = parseClockToMinutes(classData?.timeStart);
        const e = parseClockToMinutes(classData?.timeEnd);
        if (s == null || e == null) continue;
        const since = n - e;
        if (since > 0 && since <= graceMinutes && e > bestEnd) {
            best = classData;
            bestEnd = e;
        }
    }
    return best;
}

/**
 * Follow today's schedule: the class in session (or just finished, see
 * findLessonClassWithGrace), or General (null) when none is.
 * When follow is off, keep the teacher's pinned class (including General).
 */
export function resolveFollowScheduleClassId(followEnabled, activeLesson, currentClassId = null) {
    if (!followEnabled) return currentClassId ?? null;
    return activeLesson?.id ?? null;
}

/**
 * Returns true when the current local clock is within [timeStart, timeEnd] (inclusive).
 * If either time is missing or cannot be parsed, returns false so callers that require
 * explicit class times (e.g. auto-switching the active class) behave correctly.
 */
export function isNowInClassWindow(timeStart, timeEnd) {
    return isClassWindowActiveAt(timeStart, timeEnd, new Date());
}

export function getStartOfMonthString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const monthStr = month < 10 ? '0' + month : month;
    return `${year}-${monthStr}-01`;
}

export { getLocalMonthKey, isTeacherBoonWindow };

export function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

export function compressImageBase64(base64, maxWidth = 512, maxHeight = 512, quality = 0.7) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.src = base64;
        img.onload = () => {
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > maxWidth) {
                    height *= maxWidth / width;
                    width = maxWidth;
                }
            } else {
                if (height > maxHeight) {
                    width *= maxHeight / height;
                    height = maxHeight;
                }
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            // Fill a light background before exporting as JPEG so transparent PNGs
            // don't become black after alpha is removed.
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);

            resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = (error) => reject(error);
    });
}

export function isLikelyBlackImageBase64(base64, options = {}) {
    const {
        sampleStep = 8,
        darkThreshold = 14,
        darkPixelRatioThreshold = 0.95
    } = options;

    return new Promise((resolve, reject) => {
        const img = new Image();
        img.src = base64;
        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                const width = Math.max(1, img.width);
                const height = Math.max(1, img.height);
                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                ctx.drawImage(img, 0, 0, width, height);

                const { data } = ctx.getImageData(0, 0, width, height);
                let sampled = 0;
                let darkPixels = 0;

                const stride = Math.max(4, sampleStep * 4);
                for (let i = 0; i < data.length; i += stride) {
                    const r = data[i];
                    const g = data[i + 1];
                    const b = data[i + 2];
                    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                    sampled += 1;
                    if (luminance <= darkThreshold) darkPixels += 1;
                }

                if (sampled === 0) {
                    resolve(false);
                    return;
                }

                const darkRatio = darkPixels / sampled;
                resolve(darkRatio >= darkPixelRatioThreshold);
            } catch (error) {
                reject(error);
            }
        };
        img.onerror = (error) => reject(error);
    });
}

export function compressAvatarImageBase64(base64, targetSize = 256, quality = 0.85) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.src = base64;
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = targetSize;
            canvas.height = targetSize;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, targetSize, targetSize);
            resolve(canvas.toDataURL('image/webp', quality));
        };
        img.onerror = (error) => reject(error);
    });
}

/** Calendar day strictly after configured class last day (end date is inclusive). classEndDates uses DD-MM-YYYY or any parseFlexibleDate form. */
export function isPastClassEndDate(classId, dateInput, classEndDates = {}) {
    const raw = classEndDates[classId];
    if (!raw) return false;
    const target = parseFlexibleDate(dateInput);
    const end = parseFlexibleDate(raw);
    if (!target || !end) return false;
    target.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);
    return target.getTime() > end.getTime();
}

export function toHtmlDateInputValue(canonicalOrAny) {
    const d = parseFlexibleDate(canonicalOrAny);
    if (!d) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
}

/** A one-time lesson (make-up or extra) on the class: its own times, and what it makes up. */
function withOneTimeLesson(classData, override) {
    const timeStart = override.timeStart || classData.timeStart;
    const timeEnd = override.timeEnd || classData.timeEnd;
    if (timeStart === classData.timeStart && timeEnd === classData.timeEnd && !override.makeupFor) return classData;
    return { ...classData, timeStart, timeEnd, lessonOneTime: true, ...(override.makeupFor ? { makeupFor: override.makeupFor } : {}) };
}

export function getClassesOnDay(dateString, allSchoolClasses, allScheduleOverrides, classEndDates = {}) {
    const day = parseDDMMYYYY(dateString).getDay().toString();
    let classes = allSchoolClasses.filter(c => c.scheduleDays && c.scheduleDays.includes(day));
    const overridesForDay = allScheduleOverrides.filter(o => o.date === dateString);
    const cancelledClassIds = overridesForDay.filter(o => o.type === 'cancelled').map(o => o.classId);
    classes = classes.filter(c => !cancelledClassIds.includes(c.id));
    const oneTimes = overridesForDay.filter(o => o.type === 'one-time' && !cancelledClassIds.includes(o.classId));
    oneTimes.forEach(override => {
        const at = classes.findIndex(c => c.id === override.classId);
        const base = at >= 0 ? classes[at] : allSchoolClasses.find(c => c.id === override.classId);
        if (!base) return;
        // A make-up can run at another hour: its own times win, so follow-schedule finds it.
        const lesson = withOneTimeLesson(base, override);
        if (at >= 0) classes[at] = lesson; else classes.push(lesson);
    });
    // School holidays (the built-in calendar and the School Office's breaks) empty the day.
    const holidayRanges = getEffectiveHolidayRanges();
    classes = classes.filter((c) =>
        doesClassMeetOnDate(c.id, dateString, allSchoolClasses, allScheduleOverrides, holidayRanges, classEndDates)
    );
    return classes.sort((a, b) => (a.timeStart || '99:99').localeCompare(b.timeStart || '99:99'));
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function isLessonBlockedByHoliday(date, schoolHolidayRanges = []) {
    const iso = toIsoDay(date);
    return (schoolHolidayRanges || []).some((range) => {
        if (!range?.start || !range?.end) return false;
        if (ISO_DAY.test(range.start) && ISO_DAY.test(range.end)) return iso >= range.start && iso <= range.end;
        const start = parseFlexibleDate(range.start);
        const end = parseFlexibleDate(range.end);
        if (!start || !end) return false;
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        return date >= start && date <= end;
    });
}

export function doesClassMeetOnDate(classId, dateInput, allSchoolClasses = [], allScheduleOverrides = [], schoolHolidayRanges = [], classEndDates = {}) {
    const classData = (allSchoolClasses || []).find((item) => item.id === classId);
    const targetDate = parseFlexibleDate(dateInput);
    if (!classData || !targetDate) return false;

    const dateString = getDDMMYYYY(targetDate);
    const overridesForDay = (allScheduleOverrides || []).filter((override) =>
        override.date === dateString && override.classId === classId
    );

    if (overridesForDay.some((override) => override.type === 'cancelled')) {
        return false;
    }

    // A lesson the teacher added for this one day runs even on a holiday (a make-up lesson).
    if (overridesForDay.some((override) => override.type === 'one-time')) {
        return true;
    }

    if (isLessonBlockedByHoliday(targetDate, schoolHolidayRanges)) {
        return false;
    }

    if (isBeforeSchoolYearOpening(targetDate)) {
        return false;
    }

    if (isPastClassEndDate(classId, targetDate, classEndDates)) {
        return false;
    }

    const dayOfWeek = targetDate.getDay().toString();
    return Array.isArray(classData.scheduleDays) && classData.scheduleDays.includes(dayOfWeek);
}

/**
 * Per-calendar-day status for Attendance Chronicle (holidays, cancellations, term start/end, schedule).
 * Mirrors doesClassMeetOnDate branch order so labels stay consistent with scheduling.
 */
export function getClassDayChronicleInsight(classId, dateInput, allSchoolClasses = [], allScheduleOverrides = [], schoolHolidayRanges = [], classEndDates = {}) {
    const classData = (allSchoolClasses || []).find((item) => item.id === classId);
    const targetDate = parseFlexibleDate(dateInput);
    if (!classData || !targetDate) {
        return { kind: 'off_schedule' };
    }

    const dateString = getDDMMYYYY(targetDate);
    const ranges = schoolHolidayRanges || [];
    const overridesForDay = (allScheduleOverrides || []).filter((override) =>
        override.date === dateString && override.classId === classId
    );
    const cancellation = overridesForDay.find((override) => override.type === 'cancelled');
    const hasCancellation = Boolean(cancellation);
    const oneTime = overridesForDay.find((override) => override.type === 'one-time');
    if (!hasCancellation && oneTime) {
        return { kind: 'lesson', makeupFor: oneTime.makeupFor || null, oneTime: true };
    }

    for (let i = 0; i < ranges.length; i++) {
        const range = ranges[i];
        if (!range?.start || !range?.end) continue;
        const start = parseFlexibleDate(range.start);
        const end = parseFlexibleDate(range.end);
        if (!start || !end) continue;
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        if (targetDate >= start && targetDate <= end) {
            let label = range.name;
            if (!label && range.type === 'christmas') label = 'Winter break';
            if (!label && range.type === 'easter') label = 'Easter break';
            if (!label) label = 'School holiday';
            return { kind: 'school_holiday', label, holidayType: range.type || '' };
        }
    }

    if (hasCancellation) {
        // A lesson that didn't happen (Lesson Change slip): why, and the make-up day if booked.
        const makeup = (allScheduleOverrides || []).find((override) =>
            override.classId === classId && override.type === 'one-time' && override.makeupFor === dateString);
        return { kind: 'class_cancelled', reason: cancellation.reason || null, makeupDate: makeup?.date || null };
    }

    if (isBeforeSchoolYearOpening(targetDate)) {
        return { kind: 'before_term' };
    }

    if (isPastClassEndDate(classId, targetDate, classEndDates)) {
        return { kind: 'after_term' };
    }

    const dayOfWeek = targetDate.getDay().toString();
    const onRotation = Array.isArray(classData.scheduleDays) && classData.scheduleDays.includes(dayOfWeek);
    if (onRotation) {
        return { kind: 'lesson' };
    }

    return { kind: 'off_schedule' };
}

export function getLastLessonDate(classId, allSchoolClasses, allScheduleOverrides = [], schoolHolidayRanges = [], classEndDates = {}) {
    for (let i = 0; i < 45; i++) {
        const checkDate = new Date();
        checkDate.setHours(0, 0, 0, 0);
        checkDate.setDate(checkDate.getDate() - i);
        if (doesClassMeetOnDate(classId, checkDate, allSchoolClasses, allScheduleOverrides, schoolHolidayRanges, classEndDates)) {
            return getDDMMYYYY(checkDate);
        }
    }
    return getTodayDateString();
}

export function getPreviousLessonDate(classId, allSchoolClasses, allScheduleOverrides = [], schoolHolidayRanges = [], classEndDates = {}) {
    for (let i = 1; i <= 45; i++) {
        const checkDate = new Date();
        checkDate.setHours(0, 0, 0, 0);
        checkDate.setDate(checkDate.getDate() - i);
        if (doesClassMeetOnDate(classId, checkDate, allSchoolClasses, allScheduleOverrides, schoolHolidayRanges, classEndDates)) {
            return getDDMMYYYY(checkDate);
        }
    }
    return null;
}

export function getNextLessonDate(classId, allSchoolClasses, allScheduleOverrides = [], schoolHolidayRanges = [], classEndDates = {}, fromDate = new Date()) {
    const checkDate = parseFlexibleDate(fromDate) || new Date();
    checkDate.setHours(0, 0, 0, 0);
    checkDate.setDate(checkDate.getDate() + 1);

    for (let i = 0; i < 45; i++) {
        if (doesClassMeetOnDate(classId, checkDate, allSchoolClasses, allScheduleOverrides, schoolHolidayRanges, classEndDates)) {
            return getDDMMYYYY(checkDate);
        }
        checkDate.setDate(checkDate.getDate() + 1);
    }

    return null;
}

export function getHeroLegendTierInfo(heroOfDayWins = 0) {
    const wins = Number(heroOfDayWins) || 0;

    if (wins >= 10) {
        return {
            key: 'mythic',
            label: 'Mythic Legend',
            extraDiscount: 15,
            minWins: 10,
            nextThreshold: null,
            accent: 'from-fuchsia-500 to-indigo-600'
        };
    }

    if (wins >= 5) {
        return {
            key: 'golden',
            label: 'Golden Legend',
            extraDiscount: 10,
            minWins: 5,
            nextThreshold: 10,
            accent: 'from-amber-400 to-orange-500'
        };
    }

    if (wins >= 3) {
        return {
            key: 'rising',
            label: 'Rising Legend',
            extraDiscount: 5,
            minWins: 3,
            nextThreshold: 5,
            accent: 'from-sky-400 to-cyan-500'
        };
    }

    return {
        key: 'none',
        label: 'Future Legend',
        extraDiscount: 0,
        minWins: 0,
        nextThreshold: 3,
        accent: 'from-slate-300 to-slate-500'
    };
}

export function getSeasonalShopPriceMeta(basePrice, { isReigningHero = false, heroOfDayWins = 0 } = {}) {
    const safeBasePrice = Number(basePrice) || 0;
    const legendTier = getHeroLegendTierInfo(heroOfDayWins);
    const heroDiscount = isReigningHero ? 25 : 0;
    const legendDiscount = legendTier.extraDiscount || 0;
    const totalDiscount = Math.min(40, heroDiscount + legendDiscount);
    const finalPrice = Math.max(0, Math.floor(safeBasePrice * ((100 - totalDiscount) / 100)));

    return {
        basePrice: safeBasePrice,
        finalPrice,
        totalDiscount,
        heroDiscount,
        legendDiscount,
        legendTier
    };
}

export function debounce(func, wait) {
    let timeout;

    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };

        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

export async function uploadImageToStorage(base64String, path, options = {}) {
    const { storage, ref, uploadString, getDownloadURL } = await import('./firebase.js');
    try {
        const match = String(base64String || '').match(/^data:(image\/[a-z0-9.+-]+);base64,([a-z0-9+/=\s]+)$/i);
        if (!match) throw new Error('Only base64 image uploads are allowed.');
        const byteLength = Math.floor((match[2].replace(/\s/g, '').length * 3) / 4);
        if (byteLength > 1024 * 1024) {
            throw new Error('The generated image is larger than the 1 MiB upload limit. Please regenerate it.');
        }
        if (byteLength > 500 * 1024) {
            console.warn(`Generated image is above the 500 KiB target (${Math.ceil(byteLength / 1024)} KiB).`);
        }
        const storageRef = ref(storage, path);
        const metadata = options.cacheControl ? { cacheControl: options.cacheControl } : undefined;
        await uploadString(storageRef, base64String, 'data_url', metadata);
        const downloadURL = await getDownloadURL(storageRef);
        return downloadURL;
    } catch (error) {
        console.error("Error uploading image:", error);
        throw error;
    }
}

/**
 * SMART DATE PARSER — use everywhere in the app for any date string or Date.
 * Handles: YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, Date instances.
 * Parses as LOCAL date so "today" and calendar day comparisons are correct in all timezones.
 */
export function parseFlexibleDate(dateInput) {
    if (!dateInput) return null;
    if (dateInput instanceof Date) return isNaN(dateInput.getTime()) ? null : dateInput;

    const str = typeof dateInput === 'string' ? dateInput.trim() : String(dateInput);
    if (!str) return null;

    // YYYY-MM-DD: parse as local date to avoid UTC-midnight timezone bugs
    if (str.match(/^\d{4}-\d{2}-\d{2}$/)) {
        const [y, m, d] = str.split('-').map(Number);
        return new Date(y, m - 1, d);
    }

    const parts = str.split(/[^0-9]/).filter(Boolean);
    if (parts.length === 3) {
        const p1 = parseInt(parts[0], 10);
        const p2 = parseInt(parts[1], 10);
        const p3 = parseInt(parts[2], 10);
        if (p2 < 1 || p2 > 12) return null;
        if (p3 > 1000) return new Date(p3, p2 - 1, p1);  // DD-MM-YYYY
        if (p1 > 1000) return new Date(p1, p2 - 1, p3);  // YYYY-MM-DD (already handled above, but safe)
    }

    const rawParse = new Date(str);
    return !isNaN(rawParse.getTime()) ? rawParse : null;
}

/** Returns canonical DD-MM-YYYY from any date input. Use for storage or string comparison. */
export function normalizeToDateString(dateInput) {
    const d = parseFlexibleDate(dateInput);
    return d ? getDDMMYYYY(d) : '';
}

export function isSpecialOccasion(dateStr, scheduleDays) {
    if (!dateStr) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Parse "YYYY-MM-DD" or "0000-MM-DD"
    const parts = dateStr.split('-');
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);

    const currentYearOccasion = new Date(today.getFullYear(), month, day);

    // Check Today
    if (currentYearOccasion.getTime() === today.getTime()) return true;

    // Check +/- 1 Day logic based on schedule
    const diff = (today - currentYearOccasion) / (1000 * 60 * 60 * 24);

    // If today is NOT the birthday (diff != 0), checks if we should celebrate today instead
    // e.g. Birthday was yesterday (Sunday), today is Monday (Lesson day). diff is +1.
    // e.g. Birthday is tomorrow (Saturday), today is Friday (Lesson day). diff is -1.

    if (Math.abs(diff) === 1) {
        // Was there a lesson on the actual birthday?
        const bdayDayOfWeek = currentYearOccasion.getDay().toString();

        // If the actual birthday was NOT a lesson day, allow celebration today
        if (!scheduleDays.includes(bdayDayOfWeek)) {
            return true;
        }
    }

    return false;
}

/** Compare two date inputs (any format). Use everywhere instead of string === or raw Date. */
export function datesMatch(dateInput1, dateInput2) {
    const d1 = parseFlexibleDate(dateInput1);
    const d2 = parseFlexibleDate(dateInput2);
    if (!d1 || !d2) return false;
    return d1.getDate() === d2.getDate() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getFullYear() === d2.getFullYear();
}

/** True if dateInput is the same calendar day as today (local). */
export function isToday(dateInput) {
    return datesMatch(dateInput, getTodayDateString());
}

/**
 * SOURCE OF TRUTH: Calculates the dynamic goal for a class based on global holidays and class-specific cancellations.
 */
export function calculateMonthlyClassGoal(classData, studentCount, schoolHolidayRanges, allScheduleOverrides) {
    return calculateMonthlyClassGoalForDate(classData, studentCount, schoolHolidayRanges, allScheduleOverrides, new Date());
}

function normalizeMonthDate(dateInput = new Date()) {
    if (dateInput instanceof Date) {
        return new Date(dateInput.getFullYear(), dateInput.getMonth(), 1);
    }

    if (typeof dateInput === 'string' && /^\d{4}-\d{2}$/.test(dateInput)) {
        const [year, month] = dateInput.split('-').map(Number);
        return new Date(year, month - 1, 1);
    }

    const parsed = new Date(dateInput);
    return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
}

/**
 * The class's own lesson month: how many lessons its weekly rotation puts in the month
 * (`scheduled`) and how many of THOSE it loses (`lost`) to a school holiday or a cancellation.
 * A holiday on a day the class has no lesson costs it nothing. A one-time (make-up) lesson
 * gives back a lost lesson: on a lost day it simply runs, on another day it makes up one loss,
 * and a make-up beside the class's own running lesson is a second lesson that day.
 * Every lesson counts in the month it is held: a lesson missed in one month and made up in the
 * next is lost to the first month (a smaller goal) and added to the second (a bigger one).
 */
export function getMonthlyLessonBalanceForDate(classData, schoolHolidayRanges, allScheduleOverrides, date = new Date()) {
    const targetDate = normalizeMonthDate(date);
    const year = targetDate.getFullYear();
    const month = targetDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const rotation = new Set((Array.isArray(classData?.scheduleDays) ? classData.scheduleDays : []).map(String));
    const ranges = schoolHolidayRanges || [];

    const overridesByDate = new Map();
    (allScheduleOverrides || []).forEach((override) => {
        if (!override || override.classId !== classData?.id) return;
        const oDate = parseDDMMYYYY(override.date);
        if (!oDate || oDate.getMonth() !== month || oDate.getFullYear() !== year) return;
        const types = overridesByDate.get(oDate.getDate()) || new Set();
        types.add(override.type);
        // A make-up booked on a day the class already has its own lesson is a second lesson.
        if (override.type === 'one-time' && override.makeupFor) types.add('makeup');
        overridesByDate.set(oDate.getDate(), types);
    });

    let scheduled = 0;
    let lost = 0;
    let makeUps = 0;
    for (let day = 1; day <= daysInMonth; day += 1) {
        const current = new Date(year, month, day);
        const types = overridesByDate.get(day) || new Set();
        const onRotation = rotation.has(String(current.getDay()));
        const cancelled = types.has('cancelled');
        const oneTime = types.has('one-time') && !cancelled;
        if (onRotation) {
            scheduled += 1;
            const blocked = cancelled || isLessonBlockedByHoliday(current, ranges);
            if (!oneTime && blocked) lost += 1;
            // Its own lesson runs AND a make-up runs beside it: that day holds two lessons.
            if (oneTime && !blocked && types.has('makeup')) makeUps += 1;
        } else if (oneTime) {
            makeUps += 1;
        }
    }
    // `ran`: the lessons that really happen (lost ones given back by make-ups, extra ones added).
    return { scheduled, lost: Math.max(0, lost - makeUps), ran: scheduled - lost + makeUps };
}

/** Lessons this class loses this month (only its own lesson days count). */
export function calculateMonthlyDaysLostForDate(classData, schoolHolidayRanges, allScheduleOverrides, date = new Date()) {
    return getMonthlyLessonBalanceForDate(classData, schoolHolidayRanges, allScheduleOverrides, date).lost;
}

/**
 * From this month on, a goal follows the lessons a class really has that month, measured against
 * an average month for its weekly rotation. Before, a month with five Mondays gave a Monday class
 * an extra lesson for the same goal (and a month with four Tuesdays cost a Tuesday class one),
 * so the weekday a class meets on could decide the Team Quest. Months before it keep the goals
 * they were played (and locked) with.
 */
export const FAIR_LESSON_GOALS_FROM = '2026-12';
const FAIR_GOAL_MIN = 0.6;
const FAIR_GOAL_MAX = 1.2;
export const STANDARD_LESSONS_PER_WEEK = 2;
let schoolLessonsPerWeek = STANDARD_LESSONS_PER_WEEK;

function weeklyLessonCount(classData) {
    return new Set((classData?.scheduleDays || []).map(String).filter((d) => /^[0-6]$/.test(d))).size;
}

/**
 * Each school's own rhythm: the usual goal is made for the number of lessons a week most of
 * ITS classes have (the median of its classes' weekly days; 2 until classes are known), so a
 * school where classes meet three times a week is not asked for 1.5 times the stars.
 * state.setAllSchoolClasses calls this whenever the school's classes load or change.
 */
export function setSchoolLessonRhythm(classes = []) {
    const counts = (classes || []).map(weeklyLessonCount).filter((n) => n > 0).sort((a, b) => a - b);
    if (!counts.length) { schoolLessonsPerWeek = STANDARD_LESSONS_PER_WEEK; return schoolLessonsPerWeek; }
    const mid = Math.floor(counts.length / 2);
    schoolLessonsPerWeek = counts.length % 2 ? counts[mid] : (counts[mid - 1] + counts[mid]) / 2;
    return schoolLessonsPerWeek;
}

export function getSchoolLessonsPerWeek() {
    return schoolLessonsPerWeek;
}

/**
 * How much of the usual monthly goal the class needs, always half in June.
 * From FAIR_LESSON_GOALS_FROM: the lessons that run that month (its own lesson days, minus
 * holidays and cancellations, plus make-ups) over an average month of its rotation
 * (lessons per week × days in month ÷ 7), between 0.6 and 1.2, so every class needs the same
 * stars per lesson whichever weekday it meets on; then scaled by its lessons per week against
 * the school's usual number (setSchoolLessonRhythm; with two: once a week half the goal,
 * three a week one and a half).
 * Before: the share of its own lessons that still run (never below 0.6, never above 1).
 */
export function getMonthlyGoalModifierForDate(classData, schoolHolidayRanges, allScheduleOverrides, date = new Date()) {
    const targetDate = normalizeMonthDate(date);
    if (targetDate.getMonth() === 5) return 0.5;
    const { scheduled, lost, ran } = getMonthlyLessonBalanceForDate(classData, schoolHolidayRanges, allScheduleOverrides, targetDate);
    if (!scheduled) return 1;
    if (getMonthKey(targetDate) >= FAIR_LESSON_GOALS_FROM) {
        const weekly = weeklyLessonCount(classData);
        const daysInMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0).getDate();
        const average = (weekly * daysInMonth) / 7;
        if (!(average > 0)) return 1;
        const share = Math.max(FAIR_GOAL_MIN, Math.min(FAIR_GOAL_MAX, ran / average));
        // The usual goal is made for the school's usual lessons a week (setSchoolLessonRhythm,
        // two in most schools): a class meeting half as often needs half of it, and so on,
        // so stars per lesson match across the school.
        const perWeek = Math.min(5, weekly) / (schoolLessonsPerWeek || STANDARD_LESSONS_PER_WEEK);
        return Math.round(share * perWeek * 1000) / 1000;
    }
    if (!lost) return 1;
    return Math.max(0.6, Math.min(1.0, (scheduled - lost) / scheduled));
}

export function getHistoricalDifficultyForMonth(classData, date = new Date(), questHistoryRecords = []) {
    const targetMonthKey = getMonthKey(normalizeMonthDate(date));
    const dbDifficulty = Number(classData?.difficultyLevel) || 0;

    const completionsFromTargetMonth = (questHistoryRecords || []).filter(record => {
        return record.classId === classData?.id && typeof record.monthKey === 'string' && record.monthKey >= targetMonthKey;
    }).length;

    if (completionsFromTargetMonth > 0) {
        return Math.max(0, dbDifficulty - completionsFromTargetMonth);
    }

    if (classData?.questCompletedAt) {
        const completedDate = typeof classData.questCompletedAt.toDate === 'function'
            ? classData.questCompletedAt.toDate()
            : new Date(classData.questCompletedAt);
        if (getMonthKey(completedDate) >= targetMonthKey) {
            return Math.max(0, dbDifficulty - 1);
        }
    }

    return dbDifficulty;
}

export function calculateMonthlyClassGoalForDate(classData, studentCount, schoolHolidayRanges, allScheduleOverrides, date = new Date(), questHistoryRecords = []) {
    if (studentCount === 0) return 18;

    const BASE_GOAL = 18;
    const SCALING_FACTOR = 2.5;
    const targetDate = normalizeMonthDate(date);
    const monthModifier = getMonthlyGoalModifierForDate(classData, schoolHolidayRanges, allScheduleOverrides, targetDate);

    const effectiveDifficulty = getHistoricalDifficultyForMonth(classData, targetDate, questHistoryRecords);
    const adjustedGoalPerStudent = (BASE_GOAL + (effectiveDifficulty * SCALING_FACTOR)) * monthModifier;
    return Math.round(Math.max(18, studentCount * adjustedGoalPerStudent));
}

export function getMonthKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * First day of the previous calendar month (local timezone).
 * Month-key archives (Hero Logs, Prodigy hall, Team Quest history) never include the live/current month — only completed months.
 */
export function getLatestCompletedMonthStart(ref = new Date()) {
    const d = new Date(ref.getFullYear(), ref.getMonth(), 1);
    d.setMonth(d.getMonth() - 1);
    return d;
}

export function getClassQuestBonusForMonth(classData, date = new Date()) {
    return Number(classData?.teamQuestBonuses?.[getMonthKey(date)]) || 0;
}

export function getClassMonthlyQuestStars(classData, studentsInClass, allStudentScores, date = new Date(), scoresByStudentId = null) {
    const ref = date instanceof Date ? date : new Date();
    const monthStart = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, '0')}-01`;
    const studentStars = (studentsInClass || []).reduce((sum, student) => {
        const scoreData = scoresByStudentId
            ? scoresByStudentId.get(student.id)
            : (allStudentScores || []).find(score => score.id === student.id);
        if (!scoreData) return sum;
        // monthlyStars is reset lazily by the first award of a new month, so until
        // then it still holds last month's total and must not count toward this one.
        if (scoreData.lastMonthlyResetDate && scoreData.lastMonthlyResetDate !== monthStart) return sum;
        return sum + (Number(scoreData.monthlyStars) || 0);
    }, 0);
    const classBonus = getClassQuestBonusForMonth(classData, date);
    return {
        studentStars,
        classBonus,
        // A Wheel setback can make the bonus negative, but the map never goes back past its start.
        totalStars: Math.max(0, studentStars + classBonus)
    };
}

const TEAM_QUEST_PROGRESS_EPSILON = 0.01;

function getTeamQuestStars(entry) {
    return Number(entry?.score ?? entry?.currentMonthlyStars ?? entry?.stars ?? entry?.totalStars ?? 0) || 0;
}

/**
 * SOURCE OF TRUTH: deterministic Team Quest ordering.
 * Teams/classes never share ranks: near-equal progress falls through to stars, then stable identity.
 */
export function sortTeamQuestEntries(a, b) {
    const progressA = Number(a?.progress) || 0;
    const progressB = Number(b?.progress) || 0;
    const progressDelta = progressB - progressA;
    if (Math.abs(progressDelta) > TEAM_QUEST_PROGRESS_EPSILON) return progressDelta;

    const starsDelta = getTeamQuestStars(b) - getTeamQuestStars(a);
    if (starsDelta !== 0) return starsDelta;

    const nameDelta = String(a?.name || '').localeCompare(String(b?.name || ''), undefined, { sensitivity: 'base' });
    if (nameDelta !== 0) return nameDelta;

    return String(a?.id || '').localeCompare(String(b?.id || ''), undefined, { sensitivity: 'base' });
}

export function assignUniqueTeamQuestRanks(entries = []) {
    return [...entries]
        .sort(sortTeamQuestEntries)
        .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

// Hero ranking and tie-break rules live in features/heroRanking.js.
