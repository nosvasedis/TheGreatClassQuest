import test from 'node:test';
import assert from 'node:assert/strict';
import { buildQuizPlan, canCreateQuiz, choiceFromCurriculum, curriculumFromPlan, readTypedPlan } from '../features/quizPlan.mjs';
import { leagueWordTopics } from '../features/leagueTopics/index.mjs';

const [one, two] = leagueWordTopics('A').map((t) => t.id);

test('nothing chosen is not a quiz; one tap is; missed questions alone are enough', () => {
    assert.equal(canCreateQuiz(buildQuizPlan({ league: 'A' })), false);
    assert.equal(canCreateQuiz(buildQuizPlan({ league: 'A', topicIds: [one] })), true);
    assert.equal(canCreateQuiz(buildQuizPlan({ league: 'A' }), 2), true);
    assert.equal(canCreateQuiz(buildQuizPlan({ league: 'A', note: 'was and were' })), true);
});

test('the kind of quiz follows the choices until the teacher picks one', () => {
    assert.equal(buildQuizPlan({ league: 'A', topicIds: [one] }).type, 'vocabulary');
    assert.equal(buildQuizPlan({ league: 'A', grammarIds: ['past_simple'] }).type, 'grammar');
    assert.equal(buildQuizPlan({ league: 'A', topicIds: [one], grammarIds: ['past_simple'] }).type, 'mix');
    assert.equal(buildQuizPlan({ league: 'A', topicIds: [one], type: 'mix' }).type, 'mix');
});

test('typed words lead, two topics share the rest, and a word taken off stays off', () => {
    const plan = buildQuizPlan({ league: 'A', topicIds: [one, two], metWords: ['lantern'], own: 'wing, fur', without: ['fur'] });
    assert.deepEqual(plan.words.slice(0, 2), ['wing', 'lantern']);
    assert.equal(plan.words.length, 16);
    const from = (id) => leagueWordTopics('A').find((t) => t.id === id).words.filter((w) => plan.words.includes(w.w)).length;
    assert.ok(Math.abs(from(one) - from(two)) <= 1);
});

test('a pasted sentence becomes a note, nothing typed is lost', () => {
    const typed = readTypedPlan('claw, They must know the story of the lost kingdom\nfeather', 'Keep it short');
    assert.deepEqual(typed.words, ['claw', 'feather']);
    assert.match(typed.note, /lost kingdom/); assert.match(typed.note, /Keep it short/);
});

test('a saved plan opens again exactly as it was made', () => {
    const choice = { topicIds: [one, two], metWords: ['lantern'], grammarIds: ['past_simple'], own: 'wing, fur', note: 'short sentences', without: ['wing'], type: 'mix' };
    const saved = JSON.parse(JSON.stringify(curriculumFromPlan(buildQuizPlan({ league: 'A', ...choice }), 'A')));
    const back = choiceFromCurriculum(saved, 'A');
    const again = curriculumFromPlan(buildQuizPlan({ league: 'A', ...back }), 'A');
    assert.deepEqual(again, saved);
});

test('plans made before the change come back as words and a note', () => {
    const book = choiceFromCurriculum({ type: 'mix', lessonFocus: { source: 'book-pages', words: ['friend', 'kind'], grammarPoints: ['Past simple', 'adverbs'], note: 'go slow' } }, 'A');
    assert.deepEqual(book.grammarIds, ['past_simple']);
    assert.match(book.own, /friend, kind/); assert.match(book.note, /adverbs/); assert.match(book.note, /go slow/);
    const told = choiceFromCurriculum({ type: 'grammar', cover: 'was / were', categories: ['Can / Can\'t'], note: '' }, 'A');
    assert.match(told.note, /was \/ were/); assert.match(told.note, /Can/);
    assert.equal(choiceFromCurriculum(null).own, '');
});
