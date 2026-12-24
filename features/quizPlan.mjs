/**
 * Quiz of the Week: what a quiz is about, from what the teacher taps and types. Pure, no DOM.
 * The app never guesses it from homework: a quiz is about the league topics the teacher chose, words
 * the class met in the app, and the teacher's own words or note. Covered by tests/quiz-plan.test.mjs.
 */
import { leagueWordTopics, leagueGrammar, GRAMMAR_LABELS, findBankWord } from './leagueTopics/index.mjs';
import { looksLikeVocabulary } from '../utils/vocabularyText.mjs';
import { QUIZ_WORD_CAP, QUIZ_EXAMPLE_CAP, curateQuizWords, sanitizeLessonFocus } from './quizCurriculumCore.mjs';

const tidy = (text, max = 400) => String(text ?? '').replace(/[ \t]+/g, ' ').trim().slice(0, max);

/**
 * The teacher's own words, typed or pasted ("wing, fur, claw"). A piece that is a sentence, not a
 * word, joins the note for the quiz writer: nothing the teacher typed is dropped.
 * @returns {{ words: string[], note: string }}
 */
export function readTypedPlan(own = '', note = '') {
    const parts = tidy(own).split(/[,;\n]+/).map((p) => tidy(p, 200)).filter(Boolean);
    const words = curateQuizWords([parts.filter(looksLikeVocabulary)]);
    const rest = parts.filter((p) => !looksLikeVocabulary(p));
    return { words, note: tidy([...rest, tidy(note)].filter(Boolean).join('. '), 240) };
}

/** Take turns between lists, so three topics share the quiz fairly. */
function interleave(lists) {
    const out = [];
    for (let i = 0; lists.some((l) => i < l.length); i += 1) for (const l of lists) if (i < l.length) out.push(l[i]);
    return out;
}

/**
 * The whole plan, ready to show on the ticket and to save.
 * @param {{ league: string, topicIds?: string[], metWords?: string[], grammarIds?: string[], own?: string, note?: string,
 *           without?: string[], type?: ''|'mix'|'vocabulary'|'grammar' }} choice
 *   without: words the teacher took off the ticket; type: '' lets the choices decide
 */
export function buildQuizPlan({ league = '', topicIds = [], metWords = [], grammarIds = [], own = '', note = '', without = [], type = '' } = {}) {
    const topics = leagueWordTopics(league).filter((t) => topicIds.includes(t.id));
    const { fresh, earlier } = leagueGrammar(league);
    const grammar = [...fresh, ...earlier].filter((g) => grammarIds.includes(g.id));
    const typed = readTypedPlan(own, note);
    const off = new Set(without.map((w) => String(w).toLowerCase()));
    const keep = (list) => list.filter((w) => !off.has(String(w).toLowerCase()));
    // The teacher's own words lead, then words the class met, then the topics in turn.
    const words = curateQuizWords([keep(typed.words), keep(metWords), keep(interleave(topics.map((t) => t.words.map((w) => w.w))))], QUIZ_WORD_CAP);
    const suggested = words.length && !grammar.length && !typed.note ? 'vocabulary' : grammar.length && !words.length ? 'grammar' : 'mix';
    const about = [...topics.map((t) => ({ icon: t.icon, label: t.label })), ...grammar.map((g) => ({ icon: '✏️', label: g.label }))];
    if (metWords.length) about.unshift({ icon: '⭐', label: 'Words we met' });
    if (typed.words.length) about.push({ icon: '🖊️', label: 'Your own words' });
    if (typed.note) about.push({ icon: '📝', label: typed.note.length > 60 ? `${typed.note.slice(0, 58)}…` : typed.note });
    return {
        type: ['mix', 'vocabulary', 'grammar'].includes(type) ? type : suggested,
        topics: topics.map(({ id, label }) => ({ id, label })),
        grammar, words, about, note: typed.note, own: typed.words,
        met: words.filter((w) => metWords.some((m) => m.toLowerCase() === w.toLowerCase())),
        ready: Boolean(words.length || grammar.length || typed.note)
    };
}

/** A plan can become a quiz when it says something, or when missed questions alone come back. */
export function canCreateQuiz(plan, carryCount = 0) {
    return Boolean(plan?.ready) || Number(carryCount) > 0;
}

/** The plan as saved on the quiz (`quiz_of_the_week.curriculum`); a note on its own keeps the older "described" shape. */
export function curriculumFromPlan(plan, league = '') {
    const categories = [...plan.topics.map((t) => t.label), ...plan.grammar.map((g) => g.label)].slice(0, 12);
    if (!plan.words.length && !plan.grammar.length) {
        return { type: plan.type, categories, keywords: plan.note, cover: plan.note, note: '', lessonFocus: null };
    }
    const examples = plan.words.map((word) => ({ word, example: findBankWord(word, league)?.example || '' })).filter((e) => e.example).slice(0, QUIZ_EXAMPLE_CAP);
    const lessonFocus = sanitizeLessonFocus({
        source: 'topics', topics: plan.topics, words: plan.words, met: plan.met, own: plan.own,
        grammarIds: plan.grammar.map((g) => g.id), grammarPoints: plan.grammar.map((g) => g.label),
        examples, type: plan.type, categories, note: plan.note
    });
    return { type: plan.type, categories, keywords: [plan.words.join(', '), plan.note].filter(Boolean).join('; '), cover: null, note: '', lessonFocus };
}

/**
 * A saved plan back on the page. Plans made before (book pages, lessons, described) come back as their
 * own words and note, so nothing the teacher wrote is lost and nothing is guessed.
 */
export function choiceFromCurriculum(curriculum, league = '') {
    const empty = { topicIds: [], metWords: [], grammarIds: [], own: '', note: '', without: [], type: '' };
    if (!curriculum) return empty;
    const focus = curriculum.lessonFocus;
    if (focus?.source === 'topics') {
        const topicIds = (focus.topics || []).map((t) => t.id);
        const met = focus.met || [];
        const had = new Set((focus.words || []).map((w) => w.toLowerCase()));
        const all = buildQuizPlan({ league, topicIds, metWords: met, own: (focus.own || []).join(', ') });
        return { topicIds, metWords: met, grammarIds: focus.grammarIds || [], own: (focus.own || []).join(', '), note: focus.note || '',
            without: all.words.filter((w) => !had.has(w.toLowerCase())), type: curriculum.type || '' };
    }
    if (focus) {
        const byLabel = Object.entries(GRAMMAR_LABELS).filter(([, label]) => (focus.grammarPoints || []).includes(label)).map(([id]) => id);
        const other = (focus.grammarPoints || []).filter((p) => !byLabel.some((id) => GRAMMAR_LABELS[id] === p));
        return { ...empty, grammarIds: byLabel, own: (focus.words || []).join(', '), note: [...other, focus.note].filter(Boolean).join('. '), type: curriculum.type || '' };
    }
    return { ...empty, note: tidy([curriculum.cover ?? curriculum.keywords, (curriculum.categories || []).join(', '), curriculum.note].filter(Boolean).join('. ')), type: curriculum.type || '' };
}
