/**
 * Words this class has really met inside the app: Story Weavers' Words of the Day, the words of the
 * quizzes it has played, and the words its Adventure Log pages recorded. Never homework, never a guess.
 * Pure; covered by tests/class-words.test.mjs. features/classWordsSource.js reads the live data.
 */
import { splitKeywords, looksLikeVocabulary } from '../utils/vocabularyText.mjs';
import { getLeagueBand } from './languageScaffolds.mjs';
import { findBankWord, leagueGrammarIds } from './leagueTopics/index.mjs';

const FROM = { story: 'our story', quiz: 'a quiz we played', log: 'our diary' };
const tidy = (raw) => String(raw ?? '').replace(/\s+/g, ' ').replace(/^[\s"'“”‘’(]+|[\s"'“”‘’).,;:!?]+$/g, '').slice(0, 40);
const usable = (word) => looksLikeVocabulary(word) && /^[a-z][a-z' -]*$/i.test(word);

/** The words a played quiz was about (its own list; a teacher's sentence is not a word). */
export function quizWords(quiz) {
    const c = quiz?.curriculum || {};
    if (Array.isArray(c.lessonFocus?.words) && c.lessonFocus.words.length) return c.lessonFocus.words;
    return splitKeywords(c.keywords || '');
}

/**
 * @param {{ story?: Array<{ word: string, date?: string }>, quizzes?: Array<{ status, date?, curriculum }>,
 *           logs?: Array<{ date?: string, words?: string[] }> }} sources  dates are YYYY-MM-DD
 * @returns {Array<{ w: string, from: 'story'|'quiz'|'log', label: string, date: string, gr: string, example: string, pos: string }>}
 *   newest first, no word twice
 */
export function wordsTheClassMet({ story = [], quizzes = [], logs = [] } = {}, { league = '', max = 24 } = {}) {
    const rows = [];
    const add = (raw, from, date = '') => { const w = tidy(raw); if (w && usable(w)) rows.push({ w, from, date: date || '' }); };
    story.forEach((s) => add(s?.word, 'story', s?.date));
    quizzes.filter((q) => q?.status === 'completed').forEach((q) => quizWords(q).forEach((w) => add(w, 'quiz', q.date)));
    logs.forEach((l) => (Array.isArray(l?.words) ? l.words : []).forEach((w) => add(w, 'log', l.date)));
    rows.sort((a, b) => b.date.localeCompare(a.date));
    const seen = new Set();
    const out = [];
    for (const row of rows) {
        const key = row.w.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const known = findBankWord(row.w, league);
        out.push({ ...row, label: FROM[row.from], gr: known?.gr || '', example: known?.example || '', pos: known?.pos || '' });
        if (out.length >= max) break;
    }
    return out;
}

/** Quiz categories and grammar points are plain words like "Past simple": the Forge reads them as lines. */
export function quizGrammarLines(quizzes = []) {
    const out = [];
    for (const quiz of quizzes) {
        if (quiz?.status !== 'completed') continue;
        const c = quiz.curriculum || {};
        out.push(...(c.lessonFocus?.grammarIds || []), ...(c.lessonFocus?.grammarPoints || []), ...(c.type === 'vocabulary' ? [] : c.categories || []));
    }
    return [...new Set(out.map((l) => String(l || '').trim()).filter(Boolean))];
}

/**
 * The grammar to ask a class about: `recent` is what its last quizzes practised, `covered` is what a
 * class of its league works on. Both are lines for the Grammar Forge.
 */
export function classGrammar(league, quizzes = []) {
    if (getLeagueBand(league) === 'early') return { recent: [], covered: [] };
    return { recent: quizGrammarLines(quizzes), covered: leagueGrammarIds(league) };
}
