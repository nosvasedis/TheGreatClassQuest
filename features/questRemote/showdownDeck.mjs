// features/questRemote/showdownDeck.mjs — the Showdown's question deck (pure, tested).
// The teacher may let the Showdown bring its own questions instead of asking out loud:
//  · Quiz of the Week: questions from quizzes the class has ALREADY played (this week's quiz stays a
//    secret until it is played), the ones the class missed on the first try coming first: a revision race.
//  · Topic words: quick questions made on the spot from the league's word topics and the words the class
//    met in the app (gap-fills from an example sentence, meanings in Greek and back).
// No AI call, no new document: the quizzes are read once when the show opens, the words ship with the app.

export const DECK_MAX = 30;
const KEEP_KINDS = new Set(['choice', 'fix', undefined, null, '']);

function clean(text, max = 160) {
    return String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function shuffled(list, rng = Math.random) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

/** One card: the options shuffled with the right one followed, so a re-used quiz never has the same letter. */
function makeCard({ q, opts, correct, why = '', src = '', tag = '', missed = false }, rng) {
    const list = opts.map((t, i) => ({ t: clean(t, 70), right: i === correct })).filter((o) => o.t);
    if (list.length < 2 || !list.some((o) => o.right)) return null;
    const mixed = shuffled(list, rng).slice(0, 4);
    if (!mixed.some((o) => o.right)) mixed[mixed.length - 1] = list.find((o) => o.right);
    return {
        q: clean(q, 160),
        opts: mixed.map((o) => o.t),
        correct: mixed.findIndex((o) => o.right),
        why: clean(why, 140),
        src: clean(src, 40),
        tag,
        missed: Boolean(missed)
    };
}

/**
 * Cards from Quiz of the Week documents. quizzes: [{ weekKey, status, questions[], results? }].
 * Only played (completed) quizzes count; picture and listening questions stay in the quiz (the arena has
 * no pictures or voice), and a question the class missed on the first try comes first.
 */
export function quizDeckCards(quizzes = [], { rng = Math.random } = {}) {
    const missed = [];
    const rest = [];
    const seen = new Set();
    for (const quiz of quizzes || []) {
        if (!quiz || quiz.status !== 'completed') continue;
        const stats = new Map((Array.isArray(quiz.results?.questionStats) ? quiz.results.questionStats : []).map((s) => [s?.questionId, s]));
        const label = quiz.weekKey ? `Quiz · ${String(quiz.weekKey).replace(/^\d{4}-W/, 'week ')}` : 'Quiz of the Week';
        for (const raw of Array.isArray(quiz.questions) ? quiz.questions : []) {
            if (!raw || !KEEP_KINDS.has(raw.kind) || (raw.type && raw.type !== 'mcq')) continue;
            const options = Array.isArray(raw.options) ? raw.options : [];
            const correct = Number.isInteger(raw.correctIndex) ? raw.correctIndex : options.indexOf(raw.correctAnswer);
            const q = clean(raw.question);
            const key = q.toLowerCase();
            if (!q || correct < 0 || seen.has(key)) continue;
            seen.add(key);
            const stat = stats.get(raw.id);
            const wasMissed = Boolean(stat && stat.asked !== false && stat.firstTryCorrect === false);
            const card = makeCard({ q, opts: options, correct, why: raw.explanation, src: wasMissed ? `${label} · missed` : label, tag: 'quiz', missed: wasMissed }, rng);
            if (card) (wasMissed ? missed : rest).push(card);
        }
    }
    return [...shuffled(missed, rng), ...shuffled(rest, rng)];
}

function escapeRe(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Up to `n` other words to stand beside the right one (same part of speech first). */
function distractors(words, word, n, pick, rng) {
    const others = words.filter((w) => w !== word && pick(w) && pick(w).toLowerCase() !== pick(word).toLowerCase());
    const same = shuffled(others.filter((w) => w.pos && w.pos === word.pos), rng);
    const any = shuffled(others.filter((w) => !(w.pos && w.pos === word.pos)), rng);
    const out = [];
    for (const w of [...same, ...any]) {
        if (out.length >= n) break;
        if (!out.some((o) => pick(o).toLowerCase() === pick(w).toLowerCase())) out.push(w);
    }
    return out;
}

/** The kinds of word question. 'define' needs an English definition (word.def), which the league bank does not have. */
export const WORD_KINDS = Object.freeze([
    { key: 'meaning', label: 'Meanings', hint: 'Greek ↔ English' },
    { key: 'define', label: 'Definitions', hint: 'Which word means…' },
    { key: 'gap', label: 'Gap-fills', hint: 'A sentence to finish' },
    { key: 'spell', label: 'Spelling', hint: 'Which is spelled right?' },
    { key: 'letter', label: 'Missing letter', hint: 'k _ t e' }
]);
const KIND_KEYS = WORD_KINDS.map((k) => k.key);

/** A "definition ● example" line split in two. */
function splitDef(def) {
    const [meaning, example] = String(def || '').split('●');
    return { meaning: clean(meaning, 120), example: clean(example, 150) };
}

const VOWELS = 'aeiou';
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

/** Up to `n` believable misspellings of a word (a doubled, swapped, dropped or changed letter). */
export function misspellings(word, n = 3, rng = Math.random) {
    const w = String(word || '');
    const lower = w.toLowerCase();
    const out = new Set();
    const tries = [];
    for (let i = 1; i < w.length; i++) {
        if (/[a-z]/i.test(w[i])) tries.push(w.slice(0, i) + w[i] + w.slice(i)); // doubled
        if (i < w.length - 1 && /[a-z]/i.test(w[i]) && /[a-z]/i.test(w[i + 1]) && w[i] !== w[i + 1]) tries.push(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2)); // swapped
        // dropped (only from longer words: "hurt" without its r is the real word "hut")
        if (w.length > 5 && /[a-z]/i.test(w[i])) tries.push(w.slice(0, i) + w.slice(i + 1));
        if (VOWELS.includes(lower[i])) {
            for (const v of VOWELS) if (v !== lower[i]) tries.push(w.slice(0, i) + v + w.slice(i + 1)); // changed vowel
        }
    }
    for (const t of shuffled(tries, rng)) {
        if (out.size >= n) break;
        if (t.toLowerCase() !== lower && t.length >= 2) out.add(t);
    }
    return [...out];
}

/**
 * One card for a word, of one kind (null when this word cannot make that kind).
 * list: every word of the chosen topics (distractors come from them).
 */
function wordCard(word, kind, list, { n, rng, flip }) {
    const src = word.src || 'Topic words';
    const isWord = /^[a-z][a-z' -]*$/i.test(word.w) && word.w.replace(/[^a-z]/gi, '').length >= 3;
    if (kind === 'meaning') {
        if (!word.gr) return null;
        const other = (pick) => distractors(list, word, n, pick, rng);
        if (flip) {
            const o = other((x) => x.w);
            if (o.length < 2) return null;
            return makeCard({ q: `How do you say “${word.gr}” in English?`, opts: [word.w, ...o.map((x) => x.w)], correct: 0, why: `${word.gr} = ${word.w}`, src, tag: 'english' }, rng);
        }
        const o = other((x) => x.gr);
        if (o.length < 2) return null;
        return makeCard({ q: `What does “${word.w}” mean?`, opts: [word.gr, ...o.map((x) => x.gr)], correct: 0, why: `${word.w} = ${word.gr}`, src, tag: 'meaning' }, rng);
    }
    if (kind === 'define') {
        if (!word.meaning || word.meaning.length < 8) return null;
        const o = distractors(list, word, n, (x) => x.w, rng);
        if (o.length < 2) return null;
        return makeCard({ q: `Which word means: “${word.meaning}”?`, opts: [word.w, ...o.map((x) => x.w)], correct: 0, why: word.example || `${word.w}: ${word.meaning}`, src, tag: 'define' }, rng);
    }
    if (kind === 'gap') {
        const re = new RegExp(`\\b${escapeRe(word.w)}\\b`, 'i');
        if (!word.example || !re.test(word.example) || word.example.length < word.w.length + 8) return null;
        const o = distractors(list, word, n, (x) => x.w, rng);
        if (o.length < 2) return null;
        return makeCard({ q: `Fill the gap: ${word.example.replace(re, '_____')}`, opts: [word.w, ...o.map((x) => x.w)], correct: 0, why: word.example, src, tag: 'gap' }, rng);
    }
    if (kind === 'spell') {
        if (!isWord || /\s/.test(word.w)) return null;
        const wrong = misspellings(word.w, n, rng).filter((m) => !list.some((x) => x.w.toLowerCase() === m.toLowerCase()));
        if (wrong.length < 2) return null;
        return makeCard({ q: 'Which word is spelled right?', opts: [word.w, ...wrong], correct: 0, why: word.gr ? `${word.w} = ${word.gr}` : `${word.w}`, src, tag: 'spell' }, rng);
    }
    if (kind === 'letter') {
        if (!isWord || /\s/.test(word.w) || word.w.length < 3) return null;
        const spots = [...word.w].map((ch, i) => (i > 0 && /[a-z]/i.test(ch) ? i : -1)).filter((i) => i > 0);
        if (!spots.length) return null;
        const at = spots[Math.floor(rng() * spots.length)];
        const right = word.w[at].toLowerCase();
        const pool = shuffled([...(VOWELS.includes(right) ? VOWELS : LETTERS)].filter((ch) => ch !== right && !VOWELS.includes(ch) === !VOWELS.includes(right)), rng);
        const shown = [...word.w].map((ch, i) => (i === at ? '_' : ch)).join(' ');
        return makeCard({ q: `Which letter is missing? ${shown}`, opts: [right, ...pool.slice(0, n)], correct: 0, why: word.w, src, tag: 'letter' }, rng);
    }
    return null;
}

/**
 * Cards from words ([{ w, pos?, gr?, example?, def?, src? }], several topics pooled so the
 * wrong options come from every chosen unit). `kinds` are the kinds the teacher chose; each word tries
 * them in turn (the next kind when a word cannot make one). `young` (the junior leagues) keeps to three options.
 */
export function wordDeckCards(words = [], { kinds = KIND_KEYS, src = 'Topic words', young = false, rng = Math.random, max = DECK_MAX } = {}) {
    const list = [];
    const seen = new Set();
    for (const w of words || []) {
        const word = clean(w?.w, 40);
        if (!word || seen.has(word.toLowerCase())) continue;
        seen.add(word.toLowerCase());
        const def = splitDef(w.def);
        list.push({ w: word, pos: w.pos || '', gr: clean(w.gr, 50), example: clean(w.example, 150) || def.example, meaning: def.meaning, src: clean(w.src, 40) || src });
    }
    const chosen = (Array.isArray(kinds) ? kinds : []).filter((k) => KIND_KEYS.includes(k));
    if (list.length < 3 || !chosen.length) return [];
    const n = young ? 2 : 3;
    const cards = [];
    shuffled(list, rng).forEach((word, i) => {
        if (cards.length >= max) return;
        // take turns between the chosen kinds, falling back to the next one this word can make
        for (let k = 0; k < chosen.length; k++) {
            const card = wordCard(word, chosen[(i + k) % chosen.length], list, { n, rng, flip: i % 2 === 1 });
            if (card) { cards.push(card); break; }
        }
    });
    return cards;
}

/**
 * Grammar cards (from the Grammar Forge) slipped in among the word cards: one after every `every`
 * word cards, up to `max` in all. items: { q, opts (right first), correct, why, src }.
 */
export function withGrammarCards(words = [], items = [], { every = 3, rng = Math.random, max = DECK_MAX } = {}) {
    const grammar = (items || []).map((it) => makeCard({ ...it, tag: 'grammar' }, rng)).filter(Boolean);
    if (!grammar.length) return words.slice(0, max);
    const out = [];
    let g = 0;
    words.forEach((w, i) => {
        out.push(w);
        if ((i + 1) % every === 0 && g < grammar.length) out.push(grammar[g++]);
    });
    // a short word list still gets a few grammar cards
    while (g < grammar.length && out.length < Math.max(words.length + 3, 6)) out.push(grammar[g++]);
    return out.slice(0, max);
}

/** The deck for a show: one source, or both shuffled together (quiz questions and words taking turns). */
export function buildShowdownDeck(source, { quiz = [], words = [], max = DECK_MAX } = {}) {
    if (source === 'quiz') return quiz.slice(0, max);
    if (source === 'words') return words.slice(0, max);
    if (source !== 'mix') return [];
    const out = [];
    for (let i = 0; out.length < max && (i < quiz.length || i < words.length); i++) {
        if (quiz[i]) out.push(quiz[i]);
        if (words[i] && out.length < max) out.push(words[i]);
    }
    return out;
}

/** The topic number of "Words we met" (Word of the Day, quizzes, diary) on the word panel; a league's own topics count from 1. */
export const MET_TOPIC = 99;

/** The kinds a league's words can make: Pre-Junior has pictures of words, not sentences. */
export function wordKindsForLeague(league = '') {
    return league === 'prejunior' ? ['meaning', 'letter'] : ['meaning', 'gap', 'spell', 'letter'];
}

/**
 * The Forge's starting choice of topic words for a class (the teacher can change all of it): its own
 * league, every topic and the words it met in the app, and every kind of question.
 * shelves: [{ id, topics: [{ n }] }]; league: a league key.
 */
export function defaultWordChoice({ shelves = [], league = '' } = {}) {
    const shelf = shelves.find((s) => s.id === league) || shelves[0];
    if (!shelf?.topics?.length) return null;
    return { book: shelf.id, units: [...shelf.topics.map((t) => t.n), MET_TOPIC], kinds: wordKindsForLeague(shelf.id) };
}

/**
 * The teacher's choice made safe (unknown topics dropped, kinds limited to what the league can make).
 * `book` and `units` keep their old names because a phone and a projector may run different versions;
 * a choice saved before (a coursebook and its units) is simply not known here and starts afresh.
 */
export function cleanWordChoice(choice, { shelves = [] } = {}) {
    const shelf = shelves.find((s) => s.id === choice?.book);
    if (!shelf) return null;
    const known = new Set([...shelf.topics.map((t) => t.n), MET_TOPIC]);
    const units = [...new Set((choice.units || []).map(Number))].filter((u) => known.has(u)).sort((a, b) => a - b);
    const can = wordKindsForLeague(shelf.id);
    const kinds = (Array.isArray(choice.kinds) ? choice.kinds : can).filter((k) => can.includes(k));
    return units.length ? { book: shelf.id, units, kinds: kinds.length ? kinds : can } : null;
}
