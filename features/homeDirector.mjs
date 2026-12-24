// Home's director: the one place that decides what the computer's Home shows in full, what it shows
// small and what it tucks away. Everything on the first screen asks here; nothing decides for itself.
//
// It weighs four things, in this order:
//   1. What must never go: the next step, the tools (or "More"), a note that waits for a press today.
//   2. What the teacher chose: a piece they opened or folded stays so for the day.
//   3. The moment: while a lesson is on the page is quiet; before and after it there is time to read.
//   4. The room: a piece opens only where it fits without touching its neighbours.
// Small is never gone: every small piece and the notes' "more" open again with one press.
//
// Pure: no DOM, no state. features/homeFolds.js carries it out. Tests: tests/home-director.test.mjs.

/** What can be folded, for each view. */
export const HOME_PIECES = { class: ['road', 'weather'], school: ['medals', 'tale', 'weather'] };

/** The moment, from the next step's kind (features/homeSchoolFacts.mjs). */
export function homeMoment(stepKind) {
    if (['now', 'roll', 'stars'].includes(stepKind)) return 'lesson';
    if (['before', 'next'].includes(stepKind)) return 'before';
    if (['tell', 'done'].includes(stepKind)) return 'after';
    return 'free';
}

/** What deserves to be open at each moment, the most useful first. Anything not named is small. */
const WANTED = {
    class: { lesson: [], before: ['road', 'weather'], after: ['road', 'weather'], free: ['road', 'weather'] },
    school: { lesson: ['medals'], before: ['tale', 'medals', 'weather'], after: ['medals', 'tale', 'weather'], free: ['tale', 'medals', 'weather'] }
};

/** How much a note matters. From `mustSee` up it waits for a press today and is never tucked away. */
export const NOTE_WEIGHT = { ready: 100, start: 95, mustSee: 90, bounty: 85, test: 80, birthday: 75, raid: 65, today: 60, soon: 40, hero: 30, seen: 10 };
const LESSON_NOTE = 60;

/** Room in pixels taken by each piece, open and small, on a low screen and on a tall one (with the gap under it). */
const SIZE = {
    low: { greeting: 118, step: 62, road: [112, 50], medals: [62, 48], tale: [78, 50], weather: [88, 52], note: 45, more: 36 },
    tall: { greeting: 205, step: 76, road: [180, 56], medals: [70, 50], tale: [90, 54], weather: [190, 64], note: 54, more: 40 }
};
const COLUMN = { road: 'left', medals: 'left', tale: 'left', weather: 'right' };

const TOOLS = {
    class: {
        lesson: { left: ['roll-call', 'award-stars', 'team-maker', 'fair-picker'], right: ['teacher-boon', 'bounty', 'hero-duels'], room: 4 },
        // Away from a lesson the classroom games step back into "More"; what stays keeps its place.
        quiet: { left: ['roll-call', 'award-stars'], right: ['teacher-boon', 'roster', 'report'], room: 2 }
    },
    school: { left: ['plan-today', 'new-class', 'student-fixes'], right: ['quiz', 'family', 'hero-archive'], room: 2 }
};

/** More heroes stand in two rows; on a low screen the front row covers the names behind it. */
const ONE_ROW = 13;

/** Rows of tools on each edge; the columns above them must end higher. */
const toolRows = (view, moment) => (view === 'class' && moment !== 'lesson' ? 1 : 2);

/**
 * The plan for one drawing of Home.
 * `room` is the scene in pixels; `facts` say which pieces exist; `choices` are the teacher's own
 * ({ road: 'open' | 'small', notes: 'open' | 'small' }).
 */
export function directHome({ view = 'school', stepKind = '', room = {}, facts = {}, choices = {} } = {}) {
    const width = Number(room.width) || 1366; const height = Number(room.height) || 500;
    const moment = homeMoment(stepKind);
    const low = height < 650;
    const size = SIZE[low ? 'low' : 'tall'];
    // Not worth opening by itself: weather that has not arrived, and numbers that would need two rows.
    const idle = { weather: facts.noWeather, medals: width < 1150 };
    const gem = Math.min(80, Math.max(46, Math.min((height + 152) * 0.07, width * 0.046)));
    const base = height - (low ? 20 : 40) - 54 - toolRows(view, moment) * (gem + 34);
    const quizRow = facts.quiz && width < 1250 ? size.step : 0;
    const free = { left: base - size.greeting - (stepKind ? size.step : 0) - quizRow, right: base };

    const pieces = {};
    const here = HOME_PIECES[view].filter((key) => key !== 'tale' || facts.tale);
    here.forEach((key) => { pieces[key] = 'small'; free[COLUMN[key]] -= size[key][1]; });
    const open = (key) => { pieces[key] = 'open'; free[COLUMN[key]] -= size[key][0] - size[key][1]; };
    // The teacher's own choices first, then what the moment asks for, while there is room.
    here.filter((key) => choices[key] === 'open').forEach(open);
    WANTED[view][moment].filter((key) => here.includes(key) && !choices[key] && !idle[key] && free[COLUMN[key]] >= size[key][0] - size[key][1]).forEach(open);

    const tools = view === 'class' ? TOOLS.class[moment === 'lesson' ? 'lesson' : 'quiet'] : TOOLS.school;
    return {
        moment, pieces, tools,
        notes: { room: Math.max(1, Math.floor((free.right - size.more) / size.note)), most: moment === 'lesson' ? 2 : 3, least: moment === 'lesson' ? LESSON_NOTE : 0, choice: choices.notes || '' },
        // The cheerful line and the name tags step back only where they would crowd the page.
        line: !(low && moment === 'lesson'),
        names: (Number(facts.heroes) || 0) <= (low ? ONE_ROW : 2 * ONE_ROW),
        ownChoices: Object.keys(choices).length > 0
    };
}

/**
 * Which notes hang on the cord, from their weights in page order: the weightiest that fit, still in
 * page order. Returns { shown: boolean[], hidden: number }.
 */
export function directNotes(weights = [], { room = 3, most = 3, least = 0, choice = '' } = {}) {
    if (choice === 'open') return { shown: weights.map(() => true), hidden: 0 };
    const ranked = weights.map((w, i) => ({ w: Number(w) || 0, i })).sort((a, b) => b.w - a.w || a.i - b.i);
    const must = ranked.filter((n) => n.w >= NOTE_WEIGHT.mustSee);
    const count = Math.max(must.length, Math.min(room, most));
    let kept = choice === 'small' ? must : ranked.filter((n, place) => n.w >= NOTE_WEIGHT.mustSee || (place < count && n.w >= least));
    // "1 more" would take the place of the note itself.
    if (choice !== 'small' && kept.length === weights.length - 1 && kept.length < room) {
        const last = ranked.find((n) => !kept.includes(n));
        if (last.w >= least) kept = [...kept, last];
    }
    const on = new Set(kept.map((n) => n.i));
    return { shown: weights.map((_, i) => on.has(i)), hidden: weights.length - on.size };
}
