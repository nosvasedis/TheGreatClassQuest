// Home's director: the one place that decides what the computer's Home shows in full, what it shows
// small and what it tucks away, and which cards stand in the lower half. Everything asks here; nothing decides for itself.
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
export const NOTE_WEIGHT = { ready: 100, start: 95, mustSee: 90, bounty: 85, test: 80, birthday: 75, rescue: 65, today: 60, soon: 40, hero: 30, seen: 10 };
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

/** The lower cards the director may add to the ones that always stand there. */
export const HOME_CARDS = { school: ['wonder', 'week', 'news', 'board'], class: ['wonder', 'news'] };

/** Which of them help most at each moment. In a lesson: something to use now. After it: what went well and what is next. */
const WANTED_CARDS = {
    lesson: ['wonder', 'board', 'news', 'week'], before: ['board', 'wonder', 'week', 'news'],
    after: ['news', 'week', 'wonder', 'board'], free: ['week', 'news', 'wonder', 'board']
};
/** Seven days side by side need the wide column. */
const WIDE_ONLY = new Set(['week']);
/** The first of these stands at the top of its column; the rest follow the moment. */
const LEADS = ['story', 'race'];

/**
 * The lower half of Home, in two columns that end at about the same height.
 * `heights` gives each card that has something to say its height in rem, as { main, side } (the two
 * columns differ in width); a card that is missing has nothing to say and is not shown. The story,
 * the race and what is coming always stand there when they exist. Of the others the first two for the
 * moment are always taken; one more (two where there is no story) only where it helps the columns end evenly.
 * Returns { main: keys, side: keys }.
 */
export function directCards({ view = 'school', stepKind = '', heights = {} } = {}) {
    const wanted = WANTED_CARDS[homeMoment(stepKind)].filter((key) => HOME_CARDS[view].includes(key) && heights[key]);
    if (view === 'class') return { main: [], side: [], under: wanted };
    const always = ['story', 'race', 'soon'].filter((key) => heights[key]);
    // What is coming follows the leads; without a story, what the moment wants most leads the wide column.
    const [first, ...rest] = wanted;
    const order = [...always.filter((k) => LEADS.includes(k)), ...(heights.story || !first ? [] : [first]), ...always.filter((k) => !LEADS.includes(k)), ...(heights.story && first ? [first] : []), ...rest];
    const most = heights.story ? 3 : 4;
    const sure = new Set([...always, ...wanted.slice(0, 2)]);
    const fixed = (key) => (key === 'story' || WIDE_ONLY.has(key) ? 'main' : key === 'race' ? 'side' : '');
    let best = null;
    const total = (keys, col) => keys.reduce((sum, key) => sum + heights[key][col] + 2, 0);
    const weigh = (i, main, side) => {
        if (i === order.length) {
            if (main.length + side.length > always.length + most) return;
            const gap = Math.abs(total(main, 'main') - total(side, 'side'));
            // An even end is worth more than one more card, but a fuller page wins between two even ones.
            const cost = gap - (main.length + side.length) * 3 + (main.length ? 0 : 100);
            if (!best || cost < best.cost) best = { cost, main, side };
            return;
        }
        const key = order[i];
        if (fixed(key) !== 'side') weigh(i + 1, [...main, key], side);
        if (fixed(key) !== 'main') weigh(i + 1, main, [...side, key]);
        if (!sure.has(key)) weigh(i + 1, main, side);
    };
    weigh(0, [], []);
    return { main: best.main, side: best.side };
}

/** The phone has one column: the most useful cards for the moment, in order. */
export const directPhoneCards = ({ view = 'school', stepKind = '', heights = {} } = {}) => WANTED_CARDS[homeMoment(stepKind)].filter((key) => HOME_CARDS[view].includes(key) && heights[key]).slice(0, view === 'class' ? 2 : 3);
