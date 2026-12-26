/**
 * The Rescue's English: hand-written tasks per league, with the class's own quiz words let in first. Pure.
 * Tests: tests/rescue-missions.test.mjs.
 */
import { ACT } from './act.mjs';
import { BUILD } from './build.mjs';
import { GUIDE } from './guide.mjs';
import { shuffled, TASKS } from '../missions.mjs';

const lines = (text) => String(text || '').trim().split('\n').map((l) => l.trim().split('|'));
/** At most this many tasks of a mission are about the class's own quiz words. */
export const QUIZ_TASKS = 2;

/** Every task the bank has: act { secret, say }, build { ask, say }, guide { note, ways: [{ say, pic }] } (first way = right). */
export function bankTasks(kind, league, season) {
    if (kind === 'act') return lines(ACT[league]).map(([secret, say]) => ({ secret, say }));
    if (kind === 'build') return lines(BUILD[season]?.[league]).map(([ask, say]) => ({ ask, say }));
    if (kind === 'guide') return lines(GUIDE[season]?.[league]).map(([note, ...ways]) => ({ note, ways: ways.map((w) => { const [say, pic] = w.split('@'); return { say, pic }; }) }));
    return [];
}

/**
 * Words from played quizzes, the ones somebody got wrong at the first try first: [{ w, pos, missed }].
 * `words`: features/classWords.mjs#wordsTheClassMet. `quizzes`: newest first, with results.questionStats when marked.
 */
export function quizWordsFirst(words = [], quizzes = []) {
    const missed = quizzes.flatMap((q) => (Array.isArray(q?.results?.questionStats) ? q.results.questionStats : []))
        .filter((s) => s?.asked && !s.firstTryCorrect).map((s) => `${s.question || ''} ${s.correctAnswer || ''}`.toLowerCase());
    const isMissed = (w) => { const plain = w.toLowerCase().replace(/[^a-z' -]/g, '').trim(); return Boolean(plain) && missed.some((text) => new RegExp(`\\b${plain}\\b`).test(text)); };
    return words.filter((r) => r?.w && r.from === 'quiz').map((r) => ({ w: r.w, pos: r.pos, missed: isMissed(r.w) })).sort((a, b) => Number(b.missed) - Number(a.missed));
}

function quizTask(kind, league, { w, pos }) {
    if (kind === 'build') return { ask: league === 'prejunior' ? `Say it and show it: ${w}` : `Use this word from our quiz in a sentence: ${w}`, say: '', word: w, quiz: true };
    if (kind === 'act') return { secret: league === 'prejunior' ? w : pos === 'v' ? `Act this word from our quiz: ${w}` : `Show or describe this word without saying it: ${w}`, say: league === 'prejunior' ? `${w}!` : `The word is “${w}”!`, word: w, quiz: true };
    return null;
}

/** The tasks of one mission, in order. `words` from quizWordsFirst. Quiz tasks come second and fourth, never first. */
export function pickItems({ kind, league, season, words = [], rng = Math.random }) {
    const n = TASKS[kind];
    const own = kind === 'guide' || kind === 'ask' ? [] : words.slice(0, QUIZ_TASKS).map((w) => quizTask(kind, league, w)).filter(Boolean);
    const list = shuffled(bankTasks(kind, league, season), rng).slice(0, n - own.length);
    own.forEach((task, i) => list.splice(1 + i * 2, 0, task));
    return list;
}
