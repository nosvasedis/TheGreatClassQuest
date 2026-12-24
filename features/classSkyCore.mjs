// features/classSkyCore.mjs
// Pure rules behind the header's class picker, the "Class Sky" (ui/classSky.js draws and moves it):
//   lessonNow       where a class is in today's lesson (soon / live with minutes left / done)
//   dayRoad         today's lessons as beads on a cord, with the sun at the present moment
//   nextLessonDays  the next day each class meets, in as few calendar look-ups as possible
//   nextLessonLabel "Tomorrow 17:00", "Fri 17:00", "Thu 7 Jan 17:00"
//   foldName / matchesName / typeAhead   finding a class by name, accents and Greek included
//   gridStep        arrow keys on a grid of tiles
//   unfurlFrames    how the sheet of sky comes down (transform only, so it stays smooth)

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_MS = 86400000;

/** 545 → "09:05". */
export function clockLabel(minutes) {
    if (!Number.isFinite(minutes)) return '';
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/**
 * @param {number|null} start minutes since midnight
 * @param {number|null} end   minutes since midnight
 * @param {number} now        minutes since midnight
 * @returns {{ status:'soon'|'live'|'done'|'today', left:number, progress:number }}
 *   left = minutes to the start (soon) or to the bell (live); progress = 0–1 of the lesson.
 */
export function lessonNow(start, end, now) {
    if (start == null) return { status: 'today', left: 0, progress: 0 };
    if (now < start) return { status: 'soon', left: start - now, progress: 0 };
    if (end == null || end <= start) return { status: 'today', left: 0, progress: 0 };
    if (now > end) return { status: 'done', left: 0, progress: 1 };
    return { status: 'live', left: end - now, progress: (now - start) / (end - start) };
}

/**
 * Today's lessons as beads, evenly spaced (times are written under them, so the names never
 * collide), with `sun` = where the present moment falls between them, 0–100 like `x`.
 * @param {{ id:string, start:number|null, end:number|null }[]} lessons in order of time
 */
export function dayRoad(lessons, now) {
    const timed = (lessons || []).filter((l) => l.start != null);
    if (!timed.length) return { beads: [], sun: null };
    const step = 100 / timed.length;
    const beads = timed.map((l, i) => ({ ...l, x: step * (i + 0.5), ...lessonNow(l.start, l.end, now) }));
    const half = step / 2;
    let sun = null;
    for (let i = 0; i < beads.length; i++) {
        const b = beads[i];
        if (b.status === 'live') { sun = b.x; break; }
        if (b.start > now) {
            const from = i ? beads[i - 1].x : 0;
            sun = i ? (from + b.x) / 2 : b.x - half * 0.8;
            break;
        }
    }
    if (sun === null) sun = 100 - half * 0.2;
    return { beads, sun };
}

/**
 * The next day (after today) each class meets.
 * @param {string[]} ids
 * @param {(date:Date) => {id:string}[]} lessonsOn  the calendar: holidays, make-ups and all
 * @returns {Map<string, { date:Date, lesson:object }>}
 */
export function nextLessonDays(ids, lessonsOn, from = new Date(), horizon = 28) {
    const waiting = new Set(ids);
    const found = new Map();
    for (let n = 1; n <= horizon && waiting.size; n++) {
        const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + n, 12);
        for (const lesson of lessonsOn(date) || []) {
            if (!waiting.has(lesson.id)) continue;
            waiting.delete(lesson.id);
            found.set(lesson.id, { date, lesson });
        }
    }
    return found;
}

export function nextLessonLabel(date, minutes, from = new Date()) {
    const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    const b = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    const days = Math.round((b - a) / DAY_MS);
    let day = DAY_NAMES[date.getDay()];
    if (days === 1) day = 'Tomorrow';
    else if (days > 6) day = `${day} ${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`;
    const time = clockLabel(minutes);
    return time ? `${day} ${time}` : day;
}

/** Small letters, no accents, one kind of sigma: "Οι Ήρωες" is found by "ηρωεσ". */
export function foldName(text) {
    return String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ').trim();
}

/** Every word typed must be somewhere in the name (or the league). */
export function matchesName(folded, query) {
    return foldName(query).split(/\s+/).filter(Boolean).every((word) => folded.includes(word));
}

/** The item a few typed letters mean: a word that starts with them first, then anywhere. -1 = none. */
export function typeAhead(foldedNames, typed) {
    const q = foldName(typed);
    if (!q) return -1;
    const starts = foldedNames.findIndex((n) => n.split(/\s+/).some((word) => word.startsWith(q)) || n.startsWith(q));
    return starts >= 0 ? starts : foldedNames.findIndex((n) => n.includes(q));
}

/**
 * Where an arrow key leads from tile `at` in a grid of `count` tiles.
 * -1 = off the top (to the switch above); the bottom and the sides stay put.
 */
export function gridStep(at, key, columns, count) {
    if (!count) return -1;
    if (key === 'Home') return 0;
    if (key === 'End') return count - 1;
    if (key === 'ArrowLeft') return Math.max(0, at - 1);
    if (key === 'ArrowRight') return Math.min(count - 1, at + 1);
    if (key === 'ArrowUp') return at - columns < 0 ? -1 : at - columns;
    if (key === 'ArrowDown') {
        if (at + columns < count) return at + columns;
        const lastRow = Math.floor((count - 1) / columns);
        return Math.floor(at / columns) < lastRow ? count - 1 : at;
    }
    return at;
}

/** Tiles in a row: three once there are more than eight, so ten classes still fit a small laptop. */
export function columnsFor(count, viewportWidth) {
    if (count <= 1) return 1;
    return count > 8 && viewportWidth >= 1100 ? 3 : 2;
}

// ---- Motion -------------------------------------------------------------------

/** A spring that starts at 0, passes 1 once by a little, and rests on 1. */
function spring(t, damping, swing) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    const settle = 1 - t * t * t;
    return 1 - Math.exp(-damping * t) * Math.cos(swing * t) * settle;
}

/**
 * The sheet comes down as a window that grows while what is in it stands still, so nothing looks
 * squashed: the window is scaled by { x, y } and its content by the exact inverse.
 * The gold hem rides on the lower edge. Same origin (0 0 at the pill) for all of them.
 * @param {{ fromX:number, steps?:number, closing?:boolean }} o  fromX = pill width ÷ sheet width
 */
export function unfurlFrames({ fromX, steps = 44, closing = false }) {
    const startX = Math.min(1, Math.max(0.08, fromX));
    const startY = 0.03;
    const frames = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        let x;
        let y;
        if (closing) {
            const up = t * t * (3 - 2 * t);
            y = 1 - (1 - startY) * up;
            x = 1 - (1 - startX) * Math.pow(t, 2.6);
        } else {
            x = startX + (1 - startX) * spring(t, 8.5, 5.2);
            y = startY + (1 - startY) * spring(t, 6.2, 5.6);
        }
        frames.push({ offset: t, x, y });
    }
    return frames;
}
