/**
 * The four missions of The Great Rescue as plain state. Pure: the stage (ui/modals/rescueStage.js) draws it.
 *  ask   — pick a clue, say it as a question, guests who do not fit step aside; then name the hidden one.
 *  act   — one hero sees a secret and acts it, the class says it in English.
 *  guide — a note tells the way; the class says it, the teacher taps the way they said.
 *  build — a hero says a good sentence and one piece goes into place.
 * Every mistake costs one spark of the lantern. No sparks left: the mission stops (`phase: 'out'`).
 * Tests: tests/rescue-missions.test.mjs.
 */
import { GUESTS, TRAITS, fits, guestById } from './guests.mjs';

export const TASKS = Object.freeze({ ask: 2, act: 6, guide: 6, build: 6 });
export const GUESTS_SHOWN = 8;

export function shuffled(list, rng = Math.random) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}

/** Clues that still tell the remaining guests apart. */
export function usefulClues(task) {
    const left = task.guests.filter((id) => !task.gone.includes(id)).map(guestById);
    const all = [...Object.keys(TRAITS), ...new Set(left.map((g) => g.colour))];
    return all.filter((c) => !task.asked.some((q) => q.clue === c) && left.some((g) => fits(g, c)) && left.some((g) => !fits(g, c)));
}

/** Six clue cards at most: the ones that split the crowd best come first, colours and things mixed. */
export function clueCards(task, max = 6) {
    const left = task.guests.filter((id) => !task.gone.includes(id)).map(guestById);
    const score = (c) => Math.abs(left.filter((g) => fits(g, c)).length - left.length / 2);
    return usefulClues(task).sort((a, b) => score(a) - score(b) || (a < b ? -1 : 1)).slice(0, max).sort();
}

function askTask(rng, used = []) {
    const secret = shuffled(GUESTS.filter((g) => !used.includes(g.id)), rng)[0].id;
    const guests = shuffled([secret, ...shuffled(GUESTS.filter((g) => g.id !== secret), rng).slice(0, GUESTS_SHOWN - 1).map((g) => g.id)], rng);
    return { type: 'ask', guests, secret, gone: [], asked: [], clue: null, step: 'choose' };
}

/**
 * @param {{ kind, league, sparks, heroes?: string[], items?: object[], rng? }} o  `items`: the bank's tasks for this
 *   class (act, guide, build), already chosen and in order; see bank/index.mjs#pickItems.
 */
export function createMission({ kind, league, sparks, heroes = [], items = [], rng = Math.random }) {
    let tasks;
    if (kind === 'ask') { const one = askTask(rng); tasks = [one, askTask(rng, [one.secret])]; }
    else tasks = items.slice(0, TASKS[kind]).map((item) => (kind === 'guide'
        ? { type: kind, ...item, ways: shuffled(item.ways.map((w, i) => ({ ...w, right: i === 0 })), rng), tried: [], step: 'say' }
        : { type: kind, ...item, step: kind === 'act' ? 'hide' : 'say' }));
    return { kind, league, sparks, max: sparks, heroes, turn: 0, tasks, at: 0, phase: tasks.length ? 'play' : 'done', last: null, mistakes: 0 };
}

export const currentTask = (m) => m.tasks[m.at] || null;
/** The hero whose turn it is. */
export const speaker = (m) => (m.heroes.length ? m.heroes[m.turn % m.heroes.length] : null);

const withTask = (m, patch, more = {}) => ({ ...m, ...more, tasks: m.tasks.map((t, i) => (i === m.at ? { ...t, ...patch } : t)) });
function slip(m, patch = {}, what = 'slip') {
    const sparks = m.sparks - 1;
    return withTask(m, patch, { sparks, mistakes: m.mistakes + 1, last: what, phase: sparks <= 0 ? 'out' : m.phase });
}
const finishTask = (m) => withTask(m, { step: 'done' }, { last: 'done', phase: 'between' });

/** One press on the stage. Unknown or impossible presses change nothing (the same object comes back). */
export function play(m, action) {
    const t = currentTask(m);
    if (action.type === 'swap') return m.heroes.length > 1 && m.phase === 'play' ? { ...m, turn: m.turn + 1, last: null } : m;
    if (action.type === 'next' && m.phase === 'between') {
        const at = m.at + 1;
        return at >= m.tasks.length ? { ...m, phase: 'done', last: null } : { ...m, at, turn: m.turn + 1, phase: 'play', last: null };
    }
    if (m.phase !== 'play' || !t) return m;
    if (t.type === 'ask') return playAsk(m, t, action);
    if (t.type === 'act' && t.step === 'hide' && action.type === 'show') return withTask(m, { step: 'peek' }, { last: null });
    if (t.type === 'act' && t.step === 'peek' && action.type === 'ready') return withTask(m, { step: 'say' }, { last: null });
    if (t.type === 'act' && t.step === 'say' && action.type === 'show') return withTask(m, { step: 'peek' }, { last: null });
    if (t.step !== 'say') return m;
    if (t.type === 'guide' && action.type === 'way') {
        const way = t.ways[action.index];
        if (!way || t.tried.includes(action.index)) return m;
        return way.right ? finishTask(withTask(m, { went: action.index })) : slip(m, { tried: [...t.tried, action.index] });
    }
    if (t.type !== 'guide' && action.type === 'yes') return finishTask(m);
    if (action.type === 'no') return slip(m);
    return m;
}

function playAsk(m, t, a) {
    if (a.type === 'clue' && t.step === 'choose' && usefulClues(t).includes(a.clue)) return withTask(m, { clue: a.clue, step: 'say' }, { last: null });
    if (a.type === 'back' && t.step === 'say') return withTask(m, { clue: null, step: 'choose' }, { last: null });
    if (a.type === 'no' && t.step === 'say') return slip(m);
    if (a.type === 'yes' && t.step === 'say') {
        const yes = fits(guestById(t.secret), t.clue);
        const gone = [...t.gone, ...t.guests.filter((id) => !t.gone.includes(id) && fits(guestById(id), t.clue) !== yes)];
        return withTask(m, { gone, asked: [...t.asked, { clue: t.clue, yes }], clue: null, step: 'choose' }, { last: yes ? 'yes' : 'no', turn: m.turn + 1 });
    }
    if (a.type === 'guess' && t.step === 'choose' && t.guests.includes(a.id) && !t.gone.includes(a.id)) {
        return a.id === t.secret ? finishTask(m) : slip(m, { gone: [...t.gone, a.id] }, 'wrong');
    }
    return m;
}

/** 0 to 1: how far the mission is. */
export function progress(m) {
    if (m.phase === 'done') return 1;
    return Math.min(1, (m.at + (m.phase === 'between' ? 1 : 0)) / Math.max(1, m.tasks.length));
}

/** Who speaks, in order: heroes with stars today first, then the others; those who spoke this week go last. */
export function speakingOrder({ present = [], stars = {}, spoke = [], rng = Math.random }) {
    const rank = (id) => (spoke.includes(id) ? 2 : 0) + ((stars[id] || 0) > 0 ? 0 : 1);
    return shuffled(present, rng).sort((a, b) => rank(a) - rank(b));
}
