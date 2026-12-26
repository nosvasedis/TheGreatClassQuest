/**
 * What today's short diary paragraph is about, decided in code before the Chronicler writes.
 * The day's one real story leads, a few facts are woven in, homework closes, and whatever is left
 * is only named (the page shows it as small "Also today" stamps). Pure: no DOM, no Firestore.
 * Covered by tests/diary-story-plan.test.mjs.
 */

const list = (value) => (Array.isArray(value) ? value : []);

/**
 * How each league reads. `words` = the whole paragraph on a quiet, a normal and a busy day;
 * `sentence` = the longest sentence the children can still read aloud in one breath.
 */
export const DIARY_READING = Object.freeze({
    'Pre-Junior': { words: [[25, 34], [30, 42], [35, 48]], sentence: 8, weave: [1, 2, 2], english: 'One idea in each sentence. Only words a five- to seven-year-old beginner knows. "We" plus simple verbs: we played, we made, we said, we like, we can. No "because", "while" or "although".' },
    'Junior A': { words: [[28, 38], [35, 48], [40, 52]], sentence: 10, weave: [1, 2, 3], english: 'Very simple past and present: played, made, helped, was, is, can. Join ideas only with "and" or "but". Everyday words.' },
    'Junior B': { words: [[32, 45], [42, 55], [48, 62]], sentence: 12, weave: [1, 2, 3], english: 'Simple past and present. Join ideas with "and", "but", "so" or "because". Common words, one livelier verb.' },
    A: { words: [[38, 50], [50, 64], [56, 70]], sentence: 15, weave: [2, 3, 4], english: 'Past simple, with one past continuous at most. "When", "because" and "then" are fine. Clear, friendly words.' },
    B: { words: [[42, 55], [55, 70], [62, 78]], sentence: 17, weave: [2, 3, 4], english: 'Past simple and continuous, "will" and "going to" for what comes next. One or two richer words that the sentence explains.' },
    C: { words: [[48, 62], [64, 80], [72, 88]], sentence: 20, weave: [2, 3, 5], english: 'All common tenses, a relative clause or a present perfect where natural. Lively, exact verbs.' },
    D: { words: [[50, 65], [68, 84], [76, 92]], sentence: 22, weave: [2, 4, 5], english: 'Natural teenage English with varied sentences, one image or light joke if it is true. Never childish, never stiff.' }
});

export const readingFor = (league) => DIARY_READING[league] || DIARY_READING.B;

/** How much each kind of moment matters to a class, before the day's details are looked at. */
const WEIGHT = {
    ceremonies: 95, realmArrival: 92, occasions: 80, quiz: 78, campfire: 76, calendar: 74, assessments: 66, bounties: 64,
    training: 63, stories: 63, wheel: 58, starfall: 57, virtues: 55, holidays: 52, learning: 50, heroSeals: 48, homework: 40, market: 34
};

/** Today's sections, most important first: [{ key, score }]. Ties keep one fixed order. */
export function rankDiaryMoments(sections = {}, keys = Object.keys(sections)) {
    return keys.filter((key) => list(sections[key]?.items).length).map((key) => {
        const items = list(sections[key].items);
        let score = WEIGHT[key] ?? 45;
        if (key === 'virtues' && items.some((i) => i.observedAction || list(i.heroes).some((h) => h.observedAction))) score = 82; // the teacher saw it and wrote it down
        if (key === 'calendar' && items.some((i) => /completed/.test(i.status || ''))) score = 90;
        if (key === 'bounties') score = items.some((i) => /won/.test(i.status || '')) ? 77 : 38;
        if (key === 'stories' && items.some((i) => i.completedStory)) score = 91;
        if (key === 'campfire' && !items.some((i) => i.ritual === 'Hero Campfire')) score = 42;
        return { key, score };
    }).sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));
}

/** Seven ways into the page. `needs` keeps out openings today's facts cannot carry;
 * `otherwise` is one that neither neighbour in the list uses. */
const SHAPES = [
    { id: 'action', how: 'Start in the middle of the main moment, with a strong verb.' },
    { id: 'word', needs: 'words', otherwise: 'end', how: 'Start with one English word from today and what we did with it.' },
    { id: 'question', how: 'Start with one short question that the main moment answers.' },
    { id: 'child', needs: 'child', otherwise: 'shout', how: 'Start with what one named child really did, then widen to all of us.' },
    { id: 'small', how: 'Start with the smallest true fact, then let the main moment arrive.' },
    { id: 'end', how: 'Start with how the main moment ended, then say how we got there.' },
    { id: 'shout', how: 'Start with an exclamation of one to three words, then the main moment.' }
];

function has(need, sections) {
    if (need === 'words') return ['learning', 'quiz', 'stories'].some((key) => list(sections[key]?.items).some((i) => list(i.words).length || list(i.vocabulary).length || i.word));
    if (need === 'child') return list(sections.virtues?.items).some((i) => i.observedAction || list(i.heroes).some((h) => h.observedAction));
    return true;
}

/** Steps through the shapes page by page, so two lessons in a row never open the same way. */
export function pickShape(sections, turn = 0) {
    const n = Math.max(0, Math.floor(Number(turn) || 0));
    const shape = SHAPES[n % SHAPES.length];
    return has(shape.needs, sections) ? shape : SHAPES.find((s) => s.id === shape.otherwise);
}

/**
 * The plan for one page.
 * must   = what the paragraph has to contain (the lead, the woven facts and the closing homework)
 * also   = real, but only named if a few words are left
 */
export function planDiaryStory(context, requiredKeys = []) {
    const sections = context?.sections || {};
    const reading = readingFor(context?.league);
    const ranked = rankDiaryMoments(sections, requiredKeys).map((m) => m.key);
    const story = ranked.filter((key) => key !== 'homework');
    const level = story.length <= 2 ? 0 : story.length <= 5 ? 1 : 2;
    const lead = story[0] || (ranked[0] ?? '');
    const weave = story.slice(1, 1 + reading.weave[level]);
    const close = ranked.includes('homework') && lead !== 'homework' ? 'homework' : '';
    const must = [lead, ...weave, close].filter(Boolean);
    return {
        level: ['quiet', 'normal', 'busy'][level],
        lead, weave, close, must,
        also: ranked.filter((key) => !must.includes(key)),
        words: reading.words[level],
        sentence: reading.sentence,
        english: reading.english,
        shape: pickShape(sections, context?.pageNumber)
    };
}

// ─── Length and honesty of what came back ────────────────────────────────────

export const countWords = (text) => (String(text || '').match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu) || []).length;

const ABBREVIATION = /(?:^|[\s(])(?:Mr|Mrs|Ms|Dr|St|vs|etc|p|pp|ex|No|Nr|e\.g|i\.e|a\.m|p\.m)\.$/i;

/** Whole sentences, each with its closing mark. "Mrs. Fox", "p. 12" and "3.5" do not end one. */
export function splitSentences(text) {
    const out = [];
    let start = 0;
    const source = String(text || '').trim();
    for (const match of source.matchAll(/[.!?…]+["”’')\]]*(?=\s+|$)/gu)) {
        const end = match.index + match[0].length;
        const piece = source.slice(start, end);
        if (ABBREVIATION.test(piece) && end < source.length) continue;
        const next = source.slice(end).trimStart();
        // "Ready?" asked Ben. / Wow... and then: the sentence goes on in small letters.
        if (next && /^\p{Ll}/u.test(next)) continue;
        out.push(piece.trim());
        start = end;
    }
    const rest = source.slice(start).trim();
    if (rest) out.push(rest);
    return out;
}

/** A page may run a little over; beyond this it is too long to read aloud together. */
export const wordLimit = (plan) => Math.round(plan.words[1] * 1.15);
/** Below this it is not a page yet. */
export const wordFloor = (plan) => Math.max(14, Math.round(plan.words[0] * 0.6));

/** Whole sentences from the start that fit the limit. '' when not even the first one does. */
export function trimToSentences(text, limit) {
    let words = 0;
    const kept = [];
    for (const sentence of splitSentences(text)) {
        const n = countWords(sentence);
        if (words + n > limit) break;
        words += n;
        kept.push(sentence);
    }
    // A cut-off answer ends without a closing mark: that last piece is not a sentence.
    if (kept.length > 1 && !/[.!?…]["”’')\]]*$/u.test(kept.at(-1))) kept.pop();
    return kept.join(' ');
}

const RESULT = /\b\d+(?:[.,]\d+)?\s*(?:%|percent\b)|\b\d+\s*(?:\/|out of)\s*\d+\b|\b(?:grade|mark|score)s? (?:of|was|were) \d/i;

/** A sentence the diary may never print: a result, or any figure for the youngest leagues. */
export function breaksNumberRule(sentence, early = false, homework = '') {
    // Numbers printed in an assigned page/exercise are instructions, not academic results.
    // Permit only a future assignment reference that the teacher actually recorded.
    const reference = /\b(?:pages?|pp?\.|exercises?|ex\.|units?)\s*\d+(?:\s*[-–]\s*\d+)?/gi;
    const refs = new Set((String(homework).match(reference) || []).map(x => x.toLowerCase().replace(/\s+/g, '')));
    const future = /\b(?:will|shall|going to|homework|next lesson|for (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow))\b/i.test(sentence);
    const ordinary = future ? sentence.replace(reference, match => refs.has(match.toLowerCase().replace(/\s+/g, '')) ? '' : match) : sentence;
    return RESULT.test(sentence) || (early && (/\d/.test(ordinary) || /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty) (?:gold(?:en)? )?stars?\b/i.test(sentence)));
}

/** The text without the sentences that break a number rule. */
export function dropForbiddenSentences(text, early = false, homework = '') {
    return splitSentences(text).filter((s) => !breaksNumberRule(s, early, homework)).join(' ');
}
