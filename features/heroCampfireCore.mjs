/**
 * Hero Campfire: pure script shaping (choosing the question and the words, session merging).
 * No DOM or Firestore; covered by tests/hero-campfire-core.test.mjs.
 *
 * The question is chosen from what the app saw the class do today (campfireDay.mjs), then from its
 * league's own shelf (campfire/questionBank.mjs). Recently used questions are skipped, so the ritual
 * never feels repetitive. Nothing here claims to know what the coursebook lesson was.
 */
import { getLeagueBand } from './languageScaffolds.mjs';
import { pickFairRotation } from '../utils/fairRotation.mjs';
import { getLeagueKey } from './trainingGrounds/leagueKey.mjs';
import { BY_LEAGUE, BY_MOMENT, NEXT_TIME, FIRE_TALES, CLOSING_LINES } from './campfire/questionBank.mjs';

/** The evening in four steps: what we did, a question, our promises, good night. */
export const CAMPFIRE_STAGES = ['today', 'talk', 'promises', 'night'];
export const RECENT_QUESTION_MEMORY = 14;
export const cleanCampfireText = (s, max = 220) => typeof s === 'string' ? s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : '';

function fill(template, slots) {
    return template.replace(/\{(\w+)\}/g, (_, key) => slots[key] ?? '');
}
function hashSeed(text) {
    let h = 2166136261;
    for (const c of String(text)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
}
export function questionKey(question) {
    return hashSeed(cleanCampfireText(question, 220).toLowerCase()).toString(36);
}

/**
 * Pick one closing question: about something that happened today if there is one the class has not
 * just had, else from its league's shelf.
 * @param {{ league?: string, kinds?: string[], words?: string[], recentKeys?: string[], seed?: string }} input
 *   kinds: what the day offers, most telling first (campfireDay.mjs)
 * @returns {{ question: string, followUp: string, starters: string[], kind: string, key: string }}
 */
export function pickReflectionQuestion({ league = '', kinds = [], words = [], recentKeys = [], seed = '' } = {}) {
    const band = getLeagueBand(league);
    const slots = {
        word: cleanCampfireText(words[0] || '', 40),
        words: words.slice(0, 3).map(w => cleanCampfireText(w, 30)).filter(Boolean).join(', ')
    };
    const pools = [...new Set(kinds)].filter(kind => kind !== 'words' || slots.words)
        .map(kind => ({ kind, entries: BY_MOMENT[kind]?.[band] || [] }));
    pools.push({ kind: 'league', entries: BY_LEAGUE[getLeagueKey(league)] });
    const recent = new Set(recentKeys);
    const candidates = pools.flatMap(pool => pool.entries.map(entry => {
        const [q, f, s] = entry.map(part => Array.isArray(part) ? part.map(p => fill(p, slots)) : fill(part, slots));
        return { kind: pool.kind, question: cleanCampfireText(q), followUp: cleanCampfireText(f), starters: s.map(x => cleanCampfireText(x, 100)).filter(Boolean) };
    }));
    const fresh = candidates.filter(c => !recent.has(questionKey(c.question)));
    const usable = fresh.length ? fresh : candidates;
    const best = usable.filter(c => c.kind === usable[0].kind);
    const choice = best[hashSeed(seed) % best.length];
    return { ...choice, key: questionKey(choice.question) };
}

/** Remember the last few question keys (newest last), without duplicates. */
export function rememberQuestion(recentKeys = [], key) {
    return [...recentKeys.filter(k => k !== key), key].slice(-RECENT_QUESTION_MEMORY);
}

const steady = (list, seed) => list[hashSeed(seed) % list.length];
/** The goodnight line about next time: a small invitation, never a promise about the next lesson. */
export function buildTomorrowSpark({ band = 'mid', seed = '' } = {}) {
    return steady(NEXT_TIME[band] || NEXT_TIME.mid, seed);
}

// ─── Words ─────────────────────────────────────────────────────────────────────
const STOP_WORDS = new Set(['the', 'a', 'an', 'and', 'or', 'to', 'of', 'in', 'on', 'at', 'is', 'are', 'it', 'this', 'that', 'page', 'unit', 'lesson', 'exercise', 'ex', 'homework', 'read', 'write', 'learn', 'study', 'do']);
/**
 * Choose the few words that go into the fire, in the order given. Keeps real vocabulary only: short,
 * no numbers, no instructions, no duplicates. Little ones get fewer, shorter words.
 */
export function curateCampfireWords(sources = [], band = 'mid') {
    const max = band === 'early' ? 4 : band === 'junior' ? 5 : 6;
    const seen = new Set(), out = [];
    for (const list of sources) for (const raw of (Array.isArray(list) ? list : [])) {
        const word = cleanCampfireText(String(raw ?? ''), 40).replace(/^[\s"'“”‘’(]+|[\s"'“”‘’).,;:!?]+$/g, '');
        const key = word.toLowerCase();
        const parts = word.split(/\s+/);
        if (!word || word.length < 2 || word.length > 28 || /\d/.test(word) || STOP_WORDS.has(key) || seen.has(key)) continue;
        if (parts.length > (band === 'early' || band === 'junior' ? 2 : 3)) continue;
        seen.add(key); out.push(word);
        if (out.length >= max) return out;
    }
    return out;
}
/** Clear classroom antonyms only. Word-ember "Opposite?" is never guessed by AI. */
const OPPOSITE_PAIRS = [
    ['hot', 'cold'], ['big', 'small'], ['happy', 'sad'], ['old', 'new'], ['old', 'young'], ['fast', 'slow'], ['open', 'close'], ['open', 'closed'],
    ['in', 'out'], ['up', 'down'], ['left', 'right'], ['day', 'night'], ['light', 'dark'], ['long', 'short'], ['high', 'low'], ['near', 'far'],
    ['full', 'empty'], ['clean', 'dirty'], ['early', 'late'], ['easy', 'hard'], ['easy', 'difficult'], ['loud', 'quiet'], ['hard', 'soft'],
    ['wet', 'dry'], ['same', 'different'], ['first', 'last'], ['more', 'less'], ['always', 'never'], ['yes', 'no'], ['true', 'false'],
    ['right', 'wrong'], ['strong', 'weak'], ['rich', 'poor'], ['win', 'lose'], ['come', 'go'], ['give', 'take'], ['ask', 'answer'],
    ['buy', 'sell'], ['start', 'finish'], ['begin', 'end'], ['remember', 'forget'], ['arrive', 'leave'], ['appear', 'disappear'],
    ['love', 'hate'], ['friend', 'enemy'], ['before', 'after'], ['yesterday', 'tomorrow'], ['morning', 'evening'], ['summer', 'winter'],
    ['day', 'night'], ['boy', 'girl'], ['man', 'woman'], ['father', 'mother'], ['brother', 'sister'], ['on', 'off'], ['stop', 'go'],
    ['sit', 'stand'], ['push', 'pull'], ['add', 'subtract'], ['plus', 'minus'], ['inside', 'outside'], ['above', 'below'], ['over', 'under'],
    ['front', 'back'], ['top', 'bottom'], ['north', 'south'], ['east', 'west'], ['good', 'bad'], ['kind', 'unkind'], ['polite', 'rude'],
    ['safe', 'dangerous'], ['alive', 'dead'], ['asleep', 'awake'], ['present', 'absent'], ['enter', 'exit'], ['accept', 'refuse'],
    ['empty', 'full'], ['noisy', 'quiet'], ['thick', 'thin'], ['wide', 'narrow'], ['deep', 'shallow'], ['heavy', 'light'], ['sweet', 'sour'],
    ['catch', 'throw'], ['raise', 'lower'], ['increase', 'decrease'], ['success', 'failure'], ['public', 'private']
];
const OPPOSITES = (() => {
    const map = new Map();
    for (const [a, b] of OPPOSITE_PAIRS) { if (!map.has(a)) map.set(a, b); if (!map.has(b)) map.set(b, a); }
    return map;
})();
export function oppositeOf(word) {
    return OPPOSITES.get(cleanCampfireText(String(word || ''), 40).toLowerCase()) || '';
}
const WORD_TASKS = {
    early: [['🗣️', 'Say it'], ['🙌', 'Show it']],
    junior: [['🗣️', 'Say it'], ['🎭', 'Act it'], ['💬', 'Sentence']],
    other: [['💬', 'Sentence'], ['🗣️', 'Explain it'], ['🎭', 'Act it']]
};
/** Tiny projector task for a word ember. "Opposite?" only when the word is in the classroom antonym list. */
export function campfireWordHint(word, band = 'mid', index = 0) {
    if (band !== 'early' && oppositeOf(word)) return ['🔁', 'Opposite?'];
    const tasks = WORD_TASKS[band] || WORD_TASKS.other;
    return tasks[Math.abs(Number(index) || 0) % tasks.length];
}
/** Elite may reorder or trim the words, but only from the verified list: AI never adds a word. */
export function keepOnlyKnownWords(candidate, known) {
    const allowed = new Map(known.map(w => [w.toLowerCase(), w]));
    const chosen = (Array.isArray(candidate) ? candidate : []).map(w => allowed.get(String(w ?? '').trim().toLowerCase())).filter(Boolean);
    return chosen.length >= Math.min(3, known.length) ? [...new Set(chosen)] : known;
}

/** Ideas, grammar, time and feelings are not picture-book things. Nouns the word bank knows (pos n) may be. */
const NON_DEPICTABLE = new Set([
    'always', 'never', 'often', 'sometimes', 'usually', 'already', 'still', 'just', 'also', 'very', 'too', 'much', 'many',
    'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth',
    'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety', 'hundred',
    'o\'clock', 'half past', 'quarter past', 'quarter to', 'today', 'tomorrow', 'yesterday', 'morning', 'evening', 'night',
    'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december',
    'discover', 'together', 'content', 'question', 'oracy', 'presentation', 'in common', 'ground rules', 'magic', 'famous',
    'extinct', 'handsome', 'curious', 'kindness', 'courage', 'idea', 'ideas', 'pattern', 'review',
    'happy', 'sad', 'hungry', 'thirsty', 'young', 'old', 'fast', 'slow', 'strong', 'weak', 'good', 'bad', 'kind', 'unkind',
    'hot', 'cold', 'warm', 'cool', 'big', 'small', 'long', 'short', 'new', 'early', 'late', 'easy', 'hard', 'loud', 'quiet',
    'cry', 'laugh', 'sit', 'sleep', 'drive', 'wear', 'win', 'dance', 'sing', 'sew', 'skate', 'skip', 'shout', 'talk',
    'touch', 'listen', 'run', 'catch', 'find', 'give', 'hear', 'live', 'love', 'see', 'eat', 'drink', 'grow up', 'wake up',
    'be quiet', 'dress up', 'put on', 'text', 'write', 'read', 'draw', 'sail', 'watch', 'play', 'go', 'come', 'make',
    'get up', 'get dressed', 'do homework', 'make the bed', 'brush my teeth', 'wash my face', 'go home', 'go to school',
    'have breakfast', 'have lunch', 'take a photo', 'go fishing', 'go snowboarding', 'play chess', 'play table tennis',
    'sing a song', 'catch a fish', 'be', 'have', 'got', 'am', 'is', 'are', 'do', 'does', 'did', 'will', 'can', 'must'
]);
export function exampleContainsWord(example, word) {
    const w = cleanCampfireText(word, 40);
    if (!w) return false;
    return new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(cleanCampfireText(example, 160));
}
/** A picture only when the word is a thing a child can see. Known nouns win; adjectives/verbs/ideas never do. */
export function isDepictableCampfireWord(word, pos = '') {
    const w = cleanCampfireText(word, 40).toLowerCase();
    if (!w || w.length < 3 || w.split(/\s+/).length > 2 || NON_DEPICTABLE.has(w) || /\d/.test(w)) return false;
    const kind = String(pos || '').toLowerCase();
    if (kind.startsWith('n')) return true;
    if (kind && !kind.startsWith('n')) return false;
    return true;
}
/**
 * Grounded Word Ember extras: the word bank's example sentences first, pictures only for concrete nouns.
 * AI may polish an example later, but it may never invent a new word to illustrate.
 */
export function buildWordEmbellishments(words = [], knownWords = []) {
    const meta = new Map();
    for (const item of knownWords || []) {
        const key = cleanCampfireText(item?.w || item?.word || '', 40).toLowerCase();
        if (key && !meta.has(key)) meta.set(key, item);
    }
    return (words || []).map(word => {
        const item = meta.get(String(word).toLowerCase()) || {};
        const example = cleanCampfireText(item.example || '', 120);
        const pos = String(item.pos || '');
        return {
            word,
            example: example && exampleContainsWord(example, word) ? example : '',
            depict: isDepictableCampfireWord(word, pos)
        };
    }).filter(e => e.example || e.depict);
}
/** Merge Elite examples onto the grounded extras. Unknown words are dropped; the bank's examples are kept. */
export function mergeWordEmbellishments(base = [], candidate = [], known = []) {
    const allowed = new Map((known || []).map(w => [String(w).toLowerCase(), w]));
    const fromAi = new Map();
    for (const item of candidate || []) {
        const word = allowed.get(cleanCampfireText(item?.word, 40).toLowerCase());
        if (!word) continue;
        const example = cleanCampfireText(item.example, 120);
        if (example && exampleContainsWord(example, word)) fromAi.set(word.toLowerCase(), example);
    }
    const byWord = new Map((base || []).map(e => [String(e.word).toLowerCase(), { word: e.word, example: e.example || '', depict: !!e.depict }]));
    for (const word of known) {
        const key = String(word).toLowerCase();
        const cur = byWord.get(key) || { word, example: '', depict: isDepictableCampfireWord(word) };
        if (!cur.example && fromAi.has(key)) cur.example = fromAi.get(key);
        if (!Object.prototype.hasOwnProperty.call(cur, 'depict')) cur.depict = isDepictableCampfireWord(word);
        byWord.set(key, cur);
    }
    return [...byWord.values()].filter(e => e.example || e.depict);
}

// ─── Kindling ────────────────────────────────────────────────────────────────
export function campfireSessionId(classId, date) {
    if (!classId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('A class and lesson date are required.');
    return classId + '_' + date;
}
export function shouldKindleCampfire({ visible = true, enabled = true, existing = false, remainingMinutes, elapsedMinutes, lessonMinutes, stars = 0 } = {}) {
    return visible && enabled && !existing && Number.isFinite(remainingMinutes) && remainingMinutes >= 0 &&
        (remainingMinutes <= 15 || (elapsedMinutes >= lessonMinutes / 2 && stars > 0));
}

/**
 * The complete offline script. AI (Elite) may only polish its wording afterwards.
 * words: [{ w, example?, pos? }] or plain strings, best first; kinds: what the day offers for a question.
 */
export function buildCampfireScript({ league, date = '', words = [], kinds = [], presentIds = [], rotation = {}, priorityIds = [],
    recentQuestionKeys = [], random } = {}) {
    const band = getLeagueBand(league);
    const known = words.map(w => (typeof w === 'string' ? { w } : w)).filter(w => w?.w);
    const allWords = curateCampfireWords([known.map(w => w.w)], band);
    const picked = pickReflectionQuestion({ league, kinds, words: allWords, recentKeys: recentQuestionKeys, seed: date });
    const circle = pickFairRotation({ presentIds, cycleIds: rotation?.cycleIds, lastIds: rotation?.lastIds, priorityIds, count: 4, random });
    return {
        question: picked.question, followUp: picked.followUp, starters: picked.starters.slice(0, 3),
        words: allWords,
        embellishments: buildWordEmbellishments(allWords, known),
        circle: band === 'early' ? [] : circle.selectedIds,
        // Sessions saved before 2027 may carry a coursebook target or a grammar pattern; new ones never do.
        rotation: circle, readyOathIds: [], lessonTarget: null,
        fireTale: steady(FIRE_TALES, 'tale' + date),
        closingLine: steady(CLOSING_LINES, 'close' + date),
        tomorrowSpark: buildTomorrowSpark({ band, seed: date }),
        classPromise: 'We listen, we help, and we try together.'
    };
}
export function sanitizeCampfireScript(candidate, fallback) {
    const result = { ...fallback };
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return result;
    for (const key of ['question', 'followUp', 'fireTale', 'closingLine', 'tomorrowSpark']) {
        const value = cleanCampfireText(candidate[key]);
        if (value.length >= 5) result[key] = value;
    }
    // AI may only choose among the verified words (never invent one).
    if (Array.isArray(candidate.words)) result.words = keepOnlyKnownWords(candidate.words, fallback.words || []);
    const starters = Array.isArray(candidate.starters) ? candidate.starters.map(s => cleanCampfireText(s, 100)).filter(Boolean).slice(0, 3) : [];
    if (starters.length) result.starters = starters;
    result.embellishments = mergeWordEmbellishments(fallback.embellishments || [], candidate.embellishments, result.words);
    return result;
}
export function mergeSessionProgress(current, patch) {
    const statuses = ['kindled', 'lit', 'skipped', 'completed'];
    const status = statuses.indexOf(patch.status) > statuses.indexOf(current.status) ? patch.status : current.status;
    return { ...current, ...patch, status,
        checkedInIds: [...new Set([...(current.checkedInIds || []), ...(patch.checkedInIds || [])])],
        keptOathIds: [...new Set([...(current.keptOathIds || []), ...(patch.keptOathIds || [])])]
    };
}

/** Firestore rejects `undefined`; drop it recursively (arrays keep their order). */
export function stripUndefined(value) {
    if (Array.isArray(value)) return value.filter(v => v !== undefined).map(stripUndefined);
    if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
        return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => [k, stripUndefined(v)]));
    }
    return value;
}

/** Stars lit today, capped for the kindling animation. */
export function kindlingSparkCount(totalStars) {
    const n = Math.round(Number(totalStars) || 0);
    return Math.max(6, Math.min(30, n));
}
