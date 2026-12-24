// /ui/wallpaperLanguageCards.js — Projector Mode (The Director): English-learning cards.
// Built from the class's own lesson (what we learned today, last quiz, story words, homework)
// plus league-matched scaffolds. Every card returns null when it has nothing real to show.
import * as state from '../state.js';
import * as utils from '../utils.js';
import { gatherLearnedToday } from '../features/learnedToday.js';
import { latestWins, recallQuestion } from '../features/trainingGrounds/recall.mjs';
import { isGrowthStarfallNote } from '../features/growthStarfallCore.mjs';
import {
    getClassroomPhrase,
    getGrammarNugget,
    getLeagueBand,
    getMinimalPair,
    getSentenceStarters,
    getThinkPairShareQuestion,
    pickOne,
    scrambleWord
} from '../features/languageScaffolds.mjs';

export const LANGUAGE_CARD_TYPES = Object.freeze([
    'lang_learned_today',
    'lang_quiz_rewind',
    'lang_word_scramble',
    'lang_training_recall',
    'lang_sentence_starter',
    'lang_think_pair_share',
    'lang_grammar_nugget',
    'lang_minimal_pair',
    'lang_classroom_english',
    'lang_growth_star',
    'lang_next_quest'
]);

/** Plan flag each card needs (cards not listed work on every plan). */
export const LANGUAGE_CARD_FEATURES = Object.freeze({
    lang_quiz_rewind: 'quizOfTheWeek',
    lang_training_recall: 'storyWeavers',
    lang_growth_star: 'scholarScroll'
});

const CLASS_ONLY = new Set(['lang_learned_today', 'lang_quiz_rewind', 'lang_word_scramble', 'lang_training_recall', 'lang_growth_star', 'lang_next_quest']);
const CACHE_MS = 10 * 60 * 1000;
const cache = new Map();

async function cached(key, loader) {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
    const value = await loader();
    cache.set(key, { at: Date.now(), value });
    return value;
}

function esc(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

function getClass(classId) {
    return classId ? (state.get('allSchoolClasses') || []).find((c) => c.id === classId) || null : null;
}

/** Deck entries for the Director. School view gets the league-neutral cards only. */
export function getLanguageCardDeck(classId) {
    if (!classId) {
        return ['lang_sentence_starter', 'lang_think_pair_share', 'lang_grammar_nugget', 'lang_classroom_english'];
    }
    const deck = [...LANGUAGE_CARD_TYPES];
    // What the class learned today is the most useful thing to see again: give it two chances.
    deck.push('lang_learned_today', 'lang_word_scramble');
    return deck;
}

async function getClassWords(classId) {
    const learned = await cached(`learned:${classId}`, () => gatherLearnedToday(classId));
    const words = new Set((learned?.words || []).map((word) => word.trim()).filter(Boolean));
    const story = state.get('currentStoryData')?.[classId];
    if (story?.currentWord) words.add(String(story.currentWord).trim());
    (state.get('allAdventureLogs') || [])
        .filter((log) => log.classId === classId)
        .slice(0, 5)
        .forEach((log) => {
            (log.learnedToday?.words || []).forEach((word) => words.add(String(word).trim()));
        });
    return [...words].filter((word) => /^[A-Za-z][A-Za-z' -]{2,18}$/.test(word));
}

const answer = (text, label = 'Answer') => `<div class="wallpaper-card-answer-blur sc-reveal"><small>${label}</small><p class="sc-answer">${esc(text)}</p></div>`;

// ─── Card builders ───────────────────────────────────────────────────────────

async function learnedTodayCard(classId) {
    const learned = await cached(`learned:${classId}`, () => gatherLearnedToday(classId));
    const items = (learned?.items || []).slice(0, 4);
    const words = (learned?.words || []).slice(0, 6);
    if (!items.length && !words.length) return null;
    return {
        sigil: '🎓',
        title: 'Today we are learning',
        html: `${items.length ? `<ul class="sc-lines">${items.map((item) => `<li>${esc(item.label)}</li>`).join('')}</ul>` : ''}
            ${words.length ? `<div class="sc-chips sc-chips--big">${words.map((word) => `<span class="sc-chip">${esc(word)}</span>`).join('')}</div>` : ''}`
    };
}

async function quizRewindCard(classId) {
    const review = await cached(`quizReview:${classId}`, async () => {
        const { getPreviousQuizReview } = await import('../db/actions/quizOfTheWeek.js');
        return getPreviousQuizReview(classId).catch(() => null);
    });
    // Listen and choose needs the voice of the quiz show, so the wall card skips those.
    const candidate = pickOne((review?.carryCandidates || []).filter((c) => c?.question?.kind !== 'listen'));
    const question = candidate?.question;
    if (!question) return null;
    const letters = ['A', 'B', 'C', 'D'];
    const pictures = question.kind === 'picture' && Array.isArray(question.optionImages) ? question.optionImages : null;
    return {
        sigil: '⏪',
        title: 'Quiz rewind',
        html: `<p class="sc-kicker">This one was tricky last time. Can we get it now?</p>
            <p class="sc-big sc-big--sm">${esc(question.question)}</p>
            ${question.kind === 'fix' && question.broken ? `<p class="sc-text">Fix it: <s>${esc(question.broken)}</s></p>` : ''}
            <div class="sc-options">
                ${question.options.filter(Boolean).map((option, index) => `<span><b>${letters[index]}</b>${pictures?.[index] ? `<img src="${esc(pictures[index])}" alt="" loading="lazy" decoding="async">` : esc(option)}</span>`).join('')}
            </div>
            ${answer(question.correctAnswer)}`,
        timedBlurAnswer: true
    };
}

async function wordScrambleCard(classId) {
    const words = await getClassWords(classId);
    const word = pickOne(words.filter((w) => !/\s/.test(w)));
    if (!word) return null;
    const scrambled = scrambleWord(word);
    if (!scrambled || scrambled.length < 3) return null;
    return {
        sigil: '🔤',
        title: 'Word scramble',
        html: `<p class="sc-kicker">One of our words got mixed up!</p>
            <div class="sc-tiles-word sc-tiles-word--big">${scrambled.split('').map((letter) => `<span>${esc(letter)}</span>`).join('')}</div>
            ${answer(word.toLowerCase())}`,
        timedBlurAnswer: true
    };
}

/** A look back at a win in one of the four Training Grounds games: a missing word, a treasure, a riddle or a question. */
function trainingRecallCard(classId) {
    const cls = (state.get('allSchoolClasses') || []).find((c) => c.id === classId);
    const cards = latestWins({ games: cls?.trainingGrounds, story: state.get('currentStoryData')?.[classId] })
        .map(({ game, win }) => ({ game, q: recallQuestion(game.key, win) }))
        .filter(({ q }) => q);
    const pick = pickOne(cards);
    if (!pick) return null;
    const { game, q } = pick;
    return {
        html: `<div class="text-center w-full">
            <div class="badge-pill bg-cyan-100 text-cyan-800">${esc(q.lead)}</div>
            <div class="${q.picture ? 'text-7xl' : 'text-5xl'} my-3">${esc(q.picture || game.emoji)}</div>
            <p class="font-serif text-2xl text-cyan-900 leading-relaxed">${esc(q.before)}${q.gap ? `<span class="wall-lang-gap">_____</span>${esc(q.after)}` : ''}</p>
            ${q.answer ? `<div class="wallpaper-card-answer-blur mt-4 pt-3 border-t border-cyan-200">
                <div class="text-xs font-bold text-cyan-500 uppercase tracking-widest mb-1">${esc(q.answerLabel)}</div>
                <p class="text-3xl font-bold text-cyan-800">${esc(q.answer)}</p>
            </div>` : `<p class="text-lg text-cyan-700 mt-4">What do you say today?</p>`}
        </div>`,
        css: 'float-card-cyan',
        timedBlurAnswer: Boolean(q.answer)
    };
}

function sentenceStarterCard(questLevel) {
    const starter = pickOne(getSentenceStarters(questLevel));
    if (!starter) return null;
    return {
        sigil: '💬',
        title: 'Finish the sentence',
        html: `<p class="sc-quote sc-quote--big">${esc(starter)}</p>
            <p class="sc-sub">Tell your partner how it ends. Then swap!</p>`
    };
}

function thinkPairShareCard(questLevel) {
    const question = getThinkPairShareQuestion(questLevel);
    if (!question) return null;
    return {
        sigil: '🤔',
        title: 'Think, pair, share',
        html: `<p class="sc-big">${esc(question)}</p>
            <div class="sc-steps"><span><em>🤔</em>Think</span><span><em>👥</em>Pair</span><span><em>🙋</em>Share</span></div>`
    };
}

function grammarNuggetCard(questLevel) {
    const nugget = getGrammarNugget(questLevel);
    if (!nugget) return null;
    return {
        sigil: '💎',
        title: 'Grammar nugget',
        html: `<p class="sc-big">${esc(nugget.title)}</p>
            <p class="sc-sub">${esc(nugget.rule)}</p>
            <p class="sc-quote sc-quote--sm">“${esc(nugget.example)}”</p>`
    };
}

function minimalPairCard(questLevel) {
    const pair = getMinimalPair(questLevel);
    if (!pair) return null;
    return {
        sigil: '👂',
        title: 'Say it right',
        html: `<div class="sc-choice sc-choice--words"><span>${esc(pair.a)}</span><span>${esc(pair.b)}</span></div>
            <p class="sc-sub">${esc(pair.sound)}</p>
            <p class="sc-text">Say both words. Can your partner hear the difference?</p>`
    };
}

function classroomEnglishCard(questLevel) {
    const phrase = getClassroomPhrase(questLevel);
    if (!phrase) return null;
    const young = ['early', 'junior'].includes(getLeagueBand(questLevel));
    return {
        sigil: '🗣️',
        title: 'Classroom English',
        html: `<p class="sc-quote sc-quote--big">“${esc(phrase)}”</p>
            <p class="sc-sub">${young ? 'Can you use it today?' : 'Use it at least once this lesson!'}</p>`
    };
}

function growthStarCard(classId) {
    const classStudentIds = new Set((state.get('allStudents') || []).filter((s) => s.classId === classId).map((s) => s.id));
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recent = (state.get('allAwardLogs') || []).filter((log) => {
        if (!classStudentIds.has(log.studentId) || log.reason !== 'scholar_s_bonus' || !isGrowthStarfallNote(log.note)) return false;
        const day = utils.parseFlexibleDate(log.date);
        return day && day.getTime() >= weekAgo;
    });
    const log = pickOne(recent);
    const student = log ? (state.get('allStudents') || []).find((s) => s.id === log.studentId) : null;
    if (!student) return null;
    return {
        sigil: '🌱',
        title: 'Growing fast',
        html: `<p class="sc-big">${esc(student.name)}</p>
            <p class="sc-sub">climbed higher than ever this week!</p>
            <p class="sc-text">Practice makes progress.</p>`
    };
}

function nextQuestCard(classId) {
    const latest = (state.get('allQuestAssignments') || [])
        .filter((assignment) => assignment.classId === classId && assignment.text)
        .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))[0];
    if (!latest) return null;
    return {
        sigil: '🎒',
        title: 'For next time',
        html: `<p class="sc-quote sc-quote--sm">${esc(latest.text)}</p>`
    };
}

/** Build one language card, or null when there is nothing real to show. */
export async function hydrateLanguageCard(type, classId) {
    if (CLASS_ONLY.has(type) && !classId) return null;
    const questLevel = getClass(classId)?.questLevel || null;
    switch (type) {
        case 'lang_learned_today': return learnedTodayCard(classId);
        case 'lang_quiz_rewind': return quizRewindCard(classId);
        case 'lang_word_scramble': return wordScrambleCard(classId);
        case 'lang_training_recall': return trainingRecallCard(classId);
        case 'lang_sentence_starter': return sentenceStarterCard(questLevel);
        case 'lang_think_pair_share': return thinkPairShareCard(questLevel);
        case 'lang_grammar_nugget': return grammarNuggetCard(questLevel);
        case 'lang_minimal_pair': return minimalPairCard(questLevel);
        case 'lang_classroom_english': return classroomEnglishCard(questLevel);
        case 'lang_growth_star': return growthStarCard(classId);
        case 'lang_next_quest': return nextQuestCard(classId);
        default: return null;
    }
}
