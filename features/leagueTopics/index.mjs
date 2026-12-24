// features/leagueTopics/index.mjs — what a class of each Quest League may be asked about. Pure, tested.
// It knows leagues, not lessons: nothing here claims to know what a class did in its coursebook.
// Used by Quiz of the Week (topics to tap), the Showdown's word questions, and the Campfire's words.
import { LEAGUE_KEYS, LEAGUE_LABELS, getLeagueKey } from '../trainingGrounds/leagueKey.mjs';
import { LEAGUE_WORD_TOPICS } from './words.mjs';

export { leagueGrammar, leagueGrammarIds, GRAMMAR_LABELS } from './grammar.mjs';

const POS = { v: 'v', a: 'adj', x: 'other' };

function parseTopic([id, icon, label, lines], index) {
    return {
        id, icon, label, n: index + 1,
        words: lines.trim().split('\n').map((line) => {
            const [w, gr = '', example = '', pos = ''] = line.trim().split('|');
            return { w, gr, example, pos: POS[pos] || 'n' };
        })
    };
}

const cache = new Map();
/** A league's word topics: [{ id, n, icon, label, words: [{ w, gr, example, pos }] }]. */
export function leagueWordTopics(league) {
    const key = getLeagueKey(league);
    if (!cache.has(key)) cache.set(key, LEAGUE_WORD_TOPICS[key].map(parseTopic));
    return cache.get(key);
}

/** One shelf per league, for a picker: [{ id, label }]. */
export const LEAGUE_SHELVES = Object.freeze(LEAGUE_KEYS.map((id) => ({ id, label: LEAGUE_LABELS[id] })));

/** The words of the chosen topics (ids or topic numbers), one topic after another. */
export function wordsForTopics(league, chosen = []) {
    const want = new Set(chosen);
    return leagueWordTopics(league).filter((t) => want.has(t.id) || want.has(t.n)).flatMap((t) => t.words.map((w) => ({ ...w, topic: t.label })));
}

let lookup = null;
/** Meaning and example for a word the bank knows, from the class's own league first (null when unknown). */
export function findBankWord(word, league = '') {
    const key = String(word || '').trim().toLowerCase();
    if (!key) return null;
    const own = leagueWordTopics(league).flatMap((t) => t.words).find((w) => w.w.toLowerCase() === key);
    if (own) return own;
    if (!lookup) {
        lookup = new Map();
        for (const k of LEAGUE_KEYS) for (const t of leagueWordTopics(k)) for (const w of t.words) if (!lookup.get(w.w.toLowerCase())?.example) lookup.set(w.w.toLowerCase(), w);
    }
    return lookup.get(key) || null;
}
