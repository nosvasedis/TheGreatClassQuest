// features/classWordsSource.js — reads what a class met in the app for classWords.mjs.
// One read of the played quizzes and one of the class story, kept for a few minutes: several screens ask.
import * as state from '../state.js';
import { db, doc, getDoc } from '../firebase.js';
import { PUBLIC_DATA_PATH } from '../utils/tenant.mjs';
import { canUseFeature } from '../utils/subscription.js';
import { adventureDateKey } from './adventureLogContextCore.mjs';
import { wordsTheClassMet, classGrammar } from './classWords.mjs';

const KEEP_MS = 5 * 60 * 1000;
const kept = new Map();

async function playedQuizzes(classId) {
    if (!canUseFeature('quizOfTheWeek')) return [];
    const { getQuizHistory } = await import('../db/actions/quizOfTheWeek.js');
    return (await getQuizHistory(classId, 4)).map((q) => ({ ...q, date: adventureDateKey(q.completedAt) }));
}

async function storyWords(classId) {
    if (!canUseFeature('storyWeavers')) return [];
    let story = state.get('currentStoryData')?.[classId];
    if (!story) {
        const snap = await getDoc(doc(db, `${PUBLIC_DATA_PATH}/story_data`, classId));
        story = snap.exists() ? snap.data() : null;
    }
    return story?.currentWord ? [{ word: story.currentWord, date: adventureDateKey(story.updatedAt) }] : [];
}

/** Forget what was read (a quiz has just been played, or the teacher changed). */
export function forgetClassWords() { kept.clear(); }

/**
 * { quizzes, words, grammar: { recent, covered } } for a class. Never throws: a source that cannot be
 * read is left out, and the league's own bank always remains.
 */
export async function loadClassMet(classId) {
    const league = [...(state.get('allSchoolClasses') || []), ...(state.get('allTeachersClasses') || [])].find((c) => c.id === classId)?.questLevel || '';
    const key = `${state.get('currentUserId')}|${classId}`;
    let entry = kept.get(key);
    if (!entry || Date.now() - entry.at > KEEP_MS) {
        entry = { at: Date.now(), read: Promise.all([
            playedQuizzes(classId).catch((e) => { console.warn('Class words: quizzes', e); return []; }),
            storyWords(classId).catch((e) => { console.warn('Class words: story', e); return []; })
        ]) };
        kept.set(key, entry);
    }
    const [quizzes, story] = await entry.read;
    const logs = (state.get('allAdventureLogs') || []).filter((l) => l.classId === classId)
        .map((l) => ({ date: adventureDateKey(l.date), words: l.learnedToday?.words || [] }));
    return { league, quizzes, words: wordsTheClassMet({ story, quizzes, logs }, { league }), grammar: classGrammar(league, quizzes) };
}
