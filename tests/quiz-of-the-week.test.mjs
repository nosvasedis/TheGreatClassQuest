import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { leagueWordTopics } from '../features/leagueTopics/index.mjs';
import { addDays, buildQuizGenerationUserPrompt, formatQuizFocusForPrompt, mondayFromIsoWeekKey, sanitizeLessonFocus, targetWeekMonday } from '../features/quizCurriculumCore.mjs';
import { balanceAnswerPositions, buildQuizSystemPrompt, countKinds, describeKindMix, hasAllPictures, mixTotal, normalizeAiQuestion, pictureToListenQuestion, planQuizBatches, questionKey, questionKind, QUIZ_MAX_PICTURE_QUESTIONS, quizKindMix, quizPicturePrompt, reorderQuestionOptions } from '../features/quizKindsCore.mjs';
import { buildQuizPlan, canCreateQuiz, choiceFromCurriculum, curriculumFromPlan, readTypedPlan } from '../features/quizPlan.mjs';
import { computeQuestionStats, freshQuestionCount, mergeCarriedQuestions, sanitizeQuizQuestion, selectMissedQuestions, shuffleQuestionOptions, statToCarriedQuestion } from '../features/quizReviewCore.mjs';
import { computeHeroRewards, computeQuizRewardTier, countQuizPrizeWins, pickQuizChampion, QUIZ_BRAVE_GOLD, QUIZ_GOLD_CAP, quizPrizeCandidates } from '../features/quizRewardsCore.mjs';
import { QUIZ_VOICES, quizSpeechRate, quizVoiceFor, quizVoicePool } from '../features/quizVoices.mjs';
import { extractPartialQuestions, readAiQuestions, writeQuizQuestions } from '../features/quizWriterCore.mjs';
import { describeQuizWeek, expectedQuestionCount, planSummaryText, quizTrackHtml, weekLabel, weekRangeLabel } from '../ui/tabs/quizSetupView.mjs';

describe('Quiz curriculum', () => {
test('weekend prep targets next Monday; an ISO week key gives its Monday', () => {
    assert.equal(targetWeekMonday('2026-09-23'), '2026-09-21');
    assert.equal(targetWeekMonday('2026-09-26'), '2026-09-28');
    assert.equal(targetWeekMonday('2026-09-27'), '2026-09-28');
    assert.equal(mondayFromIsoWeekKey('2026-W39'), '2026-09-21');
    assert.equal(addDays('2026-09-21', -7), '2026-09-14');
});

test('a plan made from book pages before the change still reads as it was saved', () => {
    const old = { source: 'book-pages', words: ['friend', 'kind'], grammarPoints: ['present simple'], units: [{ bookId: 'primary-path-2', unit: 4, title: 'What is a friend?', kind: 'coursebook' }], picks: [{ bookId: 'primary-path-2', component: 'sb', unit: 4, pageText: '40-41', label: 'Primary Path 2, unit 4' }] };
    const kept = sanitizeLessonFocus(old);
    assert.equal(kept.source, 'book-pages');
    assert.deepEqual(kept.words, ['friend', 'kind']);
    assert.equal(kept.units[0].unit, 4);
    assert.equal(kept.picks.length, 1);
    assert.equal(sanitizeLessonFocus({ words: ['cat'] }).source, 'book-atlas', 'the oldest plans had no source');
    assert.match(buildQuizGenerationUserPrompt({ curriculum: { type: 'mix', lessonFocus: old } }), /friend, kind/);
});

test('the prompt names the chosen topics, words, grammar and note, and nothing else', () => {
    const focus = sanitizeLessonFocus({ source: 'topics', topics: [{ id: 'animals', label: 'Animals and nature' }], words: ['wolf'], grammarPoints: ['Past simple'], grammarIds: ['past_simple'], note: 'short answers' });
    const prompt = formatQuizFocusForPrompt(focus);
    assert.match(prompt, /Topics: Animals and nature/);
    assert.match(prompt, /wolf/);
    assert.match(prompt, /Past simple/);
    assert.match(prompt, /Teacher note: short answers/);
    assert.match(buildQuizGenerationUserPrompt({ curriculum: { type: 'mix', lessonFocus: focus } }), /USE THESE, do not add others/);
});
});

describe('Quiz kinds', () => {
const pictureRaw = {
    format: 'picture',
    question: 'Which one is a ladder?',
    answer: 'ladder',
    options: ['ladder', 'umbrella', 'bucket', 'kite'],
    pictures: ['a wooden ladder', 'a red umbrella', 'a blue bucket', 'a kite']
};

test('older questions without a kind play as classic choice questions', () => {
    assert.equal(questionKind({ type: 'mcq', question: 'x' }), 'choice');
    assert.equal(questionKind({ kind: 'nonsense' }), 'choice');
    assert.equal(questionKind({ kind: 'listen' }), 'listen');
});

test('younger leagues get more Listen and Picture questions than older ones', () => {
    const early = quizKindMix({ count: 10, band: 'early', type: 'mix' });
    const junior = quizKindMix({ count: 10, band: 'junior', type: 'mix' });
    const senior = quizKindMix({ count: 10, band: 'senior', type: 'mix' });
    const heardAndSeen = (mix) => mix.listen + mix.picture;
    assert.ok(heardAndSeen(early) > heardAndSeen(junior));
    assert.ok(heardAndSeen(junior) > heardAndSeen(senior));
    assert.equal(early.fix, 0, 'Pre-Junior never gets Fix the sentence');
    assert.ok(senior.fix >= 2);
    for (const mix of [early, junior, senior]) assert.equal(mixTotal(mix), 10);
});

test('every mix adds up, keeps pictures within the image limit, and has each format that belongs', () => {
    for (const band of ['early', 'junior', 'mid', 'senior']) {
        for (const type of ['mix', 'grammar', 'vocabulary']) {
            for (let count = 1; count <= 15; count++) {
                const mix = quizKindMix({ count, band, type });
                assert.equal(mixTotal(mix), count, `${band} ${type} ${count}`);
                assert.ok(mix.picture <= QUIZ_MAX_PICTURE_QUESTIONS);
                if (count >= 5) assert.ok(mix.listen >= 1, `${band} ${type} ${count} has a listen question`);
                if (band === 'early') assert.equal(mix.fix, 0);
            }
        }
    }
    const grammar = quizKindMix({ count: 12, band: 'mid', type: 'grammar' });
    const vocab = quizKindMix({ count: 12, band: 'mid', type: 'vocabulary' });
    assert.ok(grammar.fix > vocab.fix);
    assert.ok(vocab.picture > grammar.picture);
});

test('batches stay small for the text service and keep every question', () => {
    const mix = { choice: 4, listen: 5, picture: 4, fix: 2 };
    const batches = planQuizBatches(mix);
    assert.equal(batches.length, 3);
    batches.forEach((batch) => assert.ok(mixTotal(batch) <= 5));
    for (const kind of ['choice', 'listen', 'picture', 'fix']) {
        assert.equal(batches.reduce((sum, batch) => sum + batch[kind], 0), mix[kind]);
    }
    assert.ok(batches.every((batch) => batch.picture >= 1), 'pictures are dealt out');
    assert.deepEqual(planQuizBatches({}), []);
});

test('AI questions are read by their answer text, whatever index the AI wrote', () => {
    const q = normalizeAiQuestion({ format: 'choice', question: 'She ___ to school.', answer: 'goes', options: ['go', 'goes', 'going', 'gone'], correctIndex: 0 });
    assert.equal(q.kind, 'choice');
    assert.equal(q.type, 'mcq');
    assert.equal(q.correctIndex, 1);
    assert.equal(q.correctAnswer, 'goes');
});

test('unfair AI questions are dropped', () => {
    assert.equal(normalizeAiQuestion({ question: 'Pick', answer: 'a', options: ['a', 'b', 'c'] }), null, 'three answers');
    assert.equal(normalizeAiQuestion({ question: 'Pick', answer: 'a', options: ['a', 'A', 'c', 'd'] }), null, 'two the same');
    assert.equal(normalizeAiQuestion({ question: 'Pick', answer: 'z', options: ['a', 'b', 'c', 'd'] }), null, 'no right answer');
    assert.equal(normalizeAiQuestion({ format: 'listen', question: 'Listen.', answer: 'a', options: ['a', 'b', 'c', 'd'] }), null, 'nothing to hear');
    assert.equal(normalizeAiQuestion({ format: 'listen', listen: 'The cat is black.', question: 'The cat is black. What colour?', answer: 'black', options: ['black', 'white', 'red', 'blue'] }), null, 'spoken words printed on screen');
    assert.equal(normalizeAiQuestion({ format: 'fix', answer: 'Go', options: ['Go', 'Goes', 'Went', 'Gone'] }), null, 'fix needs sentences');
});

test('letter prefixes and a fifth answer are tidied', () => {
    const q = normalizeAiQuestion({ question: 'Which is a fruit?', answer: 'apple', options: ['A) chair', 'B) apple', 'C) shoe', 'D) door', 'E) lamp'].slice(0, 4) });
    assert.deepEqual(q.options, ['chair', 'apple', 'shoe', 'door']);
    const five = normalizeAiQuestion({ question: 'Which is a fruit?', answer: 'pear', options: ['chair', 'shoe', 'door', 'lamp', 'pear'] });
    assert.equal(five.options.length, 4);
    assert.equal(five.correctAnswer, 'pear');
});

test('the three new kinds keep what they need', () => {
    const listen = normalizeAiQuestion({ format: 'listen', listen: 'Tom has got a big brown dog.', question: 'Listen. What has Tom got?', answer: 'a dog', options: ['a dog', 'a cat', 'a bike', 'a ball'] });
    assert.equal(listen.kind, 'listen');
    assert.equal(listen.listen, 'Tom has got a big brown dog.');

    const picture = normalizeAiQuestion(pictureRaw);
    assert.equal(picture.kind, 'picture');
    assert.deepEqual(picture.picturePrompts, pictureRaw.pictures);
    assert.equal(picture.optionImages, null);

    const fix = normalizeAiQuestion({ format: 'fix', broken: 'He don\'t like milk.', answer: 'He doesn\'t like milk.', options: ['He doesn\'t like milk.', 'He don\'t likes milk.', 'He not like milk.', 'He doesn\'t likes milk.'] });
    assert.equal(fix.kind, 'fix');
    assert.equal(fix.question, 'Which sentence is correct?');
    assert.equal(fix.broken, 'He don\'t like milk.');
    const fixNoBroken = normalizeAiQuestion({ format: 'fix', broken: 'He doesn\'t like milk', answer: 'He doesn\'t like milk.', options: ['He doesn\'t like milk.', 'He don\'t likes milk.', 'He not like milk.', 'He doesn\'t likes milk.'] });
    assert.equal(fixNoBroken.broken, undefined, 'a "broken" sentence that is the right one is dropped');
});

test('right answers spread over A to D and pictures move with their answers', () => {
    const base = Array.from({ length: 8 }, (_, i) => normalizeAiQuestion({ ...pictureRaw, question: `Which one is a ladder? ${i}` }));
    base.forEach((q) => { q.optionImages = q.options.map((o) => `https://img/${o}.jpg`); });
    let seed = 0.37;
    const random = () => { seed = (seed * 9301 + 0.49297) % 1; return seed; };
    const balanced = balanceAnswerPositions(base, random);
    const positions = balanced.map((q) => q.correctIndex).sort();
    assert.deepEqual(positions, [0, 0, 1, 1, 2, 2, 3, 3]);
    balanced.forEach((q) => {
        assert.equal(q.options[q.correctIndex], 'ladder');
        q.options.forEach((option, i) => {
            assert.equal(q.optionImages[i], `https://img/${option}.jpg`);
            assert.equal(q.picturePrompts[i], pictureRaw.pictures[pictureRaw.options.indexOf(option)]);
        });
    });
});

test('a picture question without all its pictures becomes Listen and choose', () => {
    const picture = { ...normalizeAiQuestion(pictureRaw), id: 'q1', optionImages: ['https://a', null, 'https://c', 'https://d'] };
    assert.equal(hasAllPictures(picture), false);
    const listen = pictureToListenQuestion(picture);
    assert.equal(listen.kind, 'listen');
    assert.equal(listen.listen, 'ladder');
    assert.equal(listen.optionImages, undefined);

    const sanitized = sanitizeQuizQuestion(picture, 'q1');
    assert.equal(sanitized.kind, 'listen', 'the review save and carry-forward apply the same rule');
});

test('sanitize keeps kinds, drops emptied answers with their pictures, and falls back safely', () => {
    const full = { ...normalizeAiQuestion(pictureRaw), optionImages: ['https://a', 'https://b', 'https://c', 'https://d'] };
    const kept = sanitizeQuizQuestion(full, 'q1');
    assert.equal(kept.kind, 'picture');
    assert.equal(kept.optionImages.length, 4);

    const choice = sanitizeQuizQuestion({ question: 'Pick', options: ['a', '', 'c', 'd'], correctIndex: 2 }, 'q2');
    assert.deepEqual(choice.options, ['a', 'c', 'd']);
    assert.equal(choice.correctAnswer, 'c');

    const listenWithoutWords = sanitizeQuizQuestion({ kind: 'listen', question: 'Listen.', options: ['a', 'b'], correctIndex: 0 });
    assert.equal(listenWithoutWords.kind, 'choice');
});

test('missed questions come back next week as the same kind, pictures shuffled with answers', () => {
    const picture = sanitizeQuizQuestion({ ...normalizeAiQuestion(pictureRaw), id: 'q1', optionImages: ['https://ladder', 'https://umbrella', 'https://bucket', 'https://kite'] });
    const listen = sanitizeQuizQuestion({ id: 'q2', kind: 'listen', listen: 'I like red.', question: 'Listen. Which colour?', options: ['red', 'blue', 'green', 'pink'], correctIndex: 0 });
    const stats = computeQuestionStats([picture, listen], []);
    assert.equal(stats[0].kind, 'picture');
    assert.equal(stats[1].listen, 'I like red.');
    const carried = statToCarriedQuestion(stats[0], '2026-W40', 0);
    assert.equal(carried.kind, 'picture');
    const shuffled = shuffleQuestionOptions(carried, () => 0.1);
    shuffled.options.forEach((option, i) => assert.equal(shuffled.optionImages[i], `https://${option}`));
    assert.equal(statToCarriedQuestion(stats[1], '2026-W40', 1).listen, 'I like red.');
});

test('reorder keeps the right answer right', () => {
    const q = normalizeAiQuestion(pictureRaw);
    const moved = reorderQuestionOptions(q, [3, 2, 1, 0]);
    assert.equal(moved.options[moved.correctIndex], 'ladder');
    assert.equal(moved.picturePrompts[moved.correctIndex], 'a wooden ladder');
});

test('the prompt asks for each format, keeps the JSON shape and never leaks unselected words', () => {
    const prompt = buildQuizGenerationUserPrompt({
        curriculum: { type: 'mix', lessonFocus: { source: 'book-atlas', words: ['friend', 'ladder'], grammarPoints: [] } },
        ageDesc: 'children aged 8-9',
        band: 'junior',
        mix: { choice: 1, listen: 2, picture: 1, fix: 1 },
        avoid: ['goes']
    });
    assert.match(prompt, /Write 5 quiz questions/);
    assert.match(prompt, /2 × "listen"/);
    assert.match(prompt, /"pictures"/);
    assert.match(prompt, /"broken"/);
    assert.match(prompt, /Put the right answer FIRST/);
    assert.match(prompt, /do not ask again: goes/);
    assert.equal(/\bkind\b/i.test(prompt), false);
    assert.equal(/\bshare\b/i.test(prompt), false);
    assert.match(buildQuizSystemPrompt(), /\{"questions":\[\.\.\.\]\}/);

    const onlyChoice = buildQuizGenerationUserPrompt({ curriculum: { type: 'grammar' }, questionCount: 6 });
    assert.match(onlyChoice, /6 × "choice"/);
    assert.equal(/"pictures"/.test(onlyChoice), false);
});

test('picture prompts share one style; small helpers', () => {
    const a = quizPicturePrompt('a wooden ladder', 'bright storybook illustration, no text');
    const b = quizPicturePrompt('a red umbrella', 'bright storybook illustration, no text');
    assert.equal(a.replace('a wooden ladder', ''), b.replace('a red umbrella', ''));
    assert.equal(describeKindMix({ choice: 2, listen: 3, picture: 1, fix: 0 }), '3 Listen · 1 Picture · 2 Choose');
    assert.deepEqual(countKinds([{ kind: 'listen' }, {}, { kind: 'fix' }]), { choice: 1, listen: 1, picture: 0, fix: 1 });
    assert.equal(questionKey({ kind: 'listen', listen: 'Hello!', correctAnswer: 'hi' }), questionKey({ kind: 'listen', listen: 'hello', correctAnswer: 'Hi' }));
});
});

describe('Quiz plan', () => {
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
});

describe('Quiz review', () => {
const questions = [
    { id: 'q1', type: 'mcq', question: 'She ___ to school.', options: ['go', 'goes', 'going', 'gone'], correctIndex: 1, correctAnswer: 'goes', explanation: 'he/she + s' },
    { id: 'q2', type: 'mcq', question: 'Which word means happy?', options: ['Sad', 'Joyful', 'Angry', 'Tired'], correctIndex: 1, correctAnswer: 'Joyful' },
    { id: 'q3', type: 'mcq', question: 'I ___ my homework yesterday.', options: ['do', 'did', 'done', 'doing'], correctIndex: 1, correctAnswer: 'did' }
];

test('sanitizeQuizQuestion keeps valid MCQs and repairs the correct index', () => {
    const q = sanitizeQuizQuestion({ question: '  Pick  one ', options: ['a', 'b', '', ''], correctIndex: 7, correctAnswer: 'b' }, 'q9');
    assert.equal(q.id, 'q9');
    assert.equal(q.question, 'Pick one');
    assert.equal(q.correctIndex, 1);
    assert.equal(q.correctAnswer, 'b');
});

test('sanitizeQuizQuestion rejects unplayable questions', () => {
    assert.equal(sanitizeQuizQuestion({ question: '', options: ['a', 'b'] }), null);
    assert.equal(sanitizeQuizQuestion({ question: 'Only one option?', options: ['a'] }), null);
});

test('computeQuestionStats reports first-try results, wrong answers, and skips', () => {
    const attempts = [
        { questionId: 'q1', studentId: 's1', correct: false, attemptNumber: 1, selectedAnswer: 'go' },
        { questionId: 'q1', studentId: 's2', correct: true, attemptNumber: 2, selectedAnswer: 'goes' },
        { questionId: 'q2', studentId: 's3', correct: true, attemptNumber: 1, selectedAnswer: 'Joyful' }
    ];
    const stats = computeQuestionStats(questions, attempts);
    assert.equal(stats[0].firstTryCorrect, false);
    assert.equal(stats[0].solved, true);
    assert.equal(stats[0].topWrongAnswer, 'go');
    assert.equal(stats[1].firstTryCorrect, true);
    assert.equal(stats[2].asked, false);

    const missed = selectMissedQuestions(stats).map((stat) => stat.questionId);
    assert.deepEqual(missed, ['q1', 'q3']);
});

test('carried questions keep their origin and a valid answer after shuffling', () => {
    const [stat] = computeQuestionStats(questions, []);
    const carried = statToCarriedQuestion(stat, '2026-W39', 0);
    assert.deepEqual(carried.carriedFrom, { weekKey: '2026-W39', questionId: 'q1' });

    let seed = 0.9;
    const shuffled = shuffleQuestionOptions(carried, () => { seed = (seed * 7.3) % 1; return seed; });
    assert.equal(shuffled.options[shuffled.correctIndex], 'goes');
    assert.equal(shuffled.correctAnswer, 'goes');
    assert.deepEqual([...shuffled.options].sort(), [...carried.options].sort());
});

test('mergeCarriedQuestions puts reviews first, respects the target, and re-numbers ids', () => {
    const carried = [{ id: 'r1', question: 'R1' }, { id: 'r2', question: 'R2' }];
    const generated = [{ id: 'q1', question: 'N1' }, { id: 'q2', question: 'N2' }, { id: 'q3', question: 'N3' }];
    const merged = mergeCarriedQuestions(generated, carried, 4);
    assert.deepEqual(merged.map((q) => q.question), ['R1', 'R2', 'N1', 'N2']);
    assert.deepEqual(merged.map((q) => q.id), ['q1', 'q2', 'q3', 'q4']);
    assert.equal(freshQuestionCount(8, 3), 5);
    assert.equal(freshQuestionCount(2, 5), 0);
});
});

describe('Quiz rewards', () => {
const turn = (studentId, questionId, correct, attemptNumber = 1) => ({ studentId, questionId, correct, attemptNumber });
const byId = (rows) => Object.fromEntries(rows.map((row) => [row.studentId, row]));

test('answers earn Gold: 2 for a first try, 1 for a rescue, 1 for a brave try', () => {
    const { ana, ben, cy } = byId(computeHeroRewards([
        turn('ana', 'q1', true),
        turn('ben', 'q2', false),
        turn('cy', 'q2', true, 2)
    ]));
    assert.deepEqual([ana.gold, ana.firstTry], [2, 1]);
    assert.deepEqual([cy.gold, cy.rescues], [1, 1]);
    assert.equal(ben.gold, QUIZ_BRAVE_GOLD);
    assert.equal(ben.brave, true);
});

test('only the top of the show earns a star', () => {
    const { ana, ben, cy } = byId(computeHeroRewards([
        turn('ana', 'q1', true),
        turn('ben', 'q2', false),
        turn('ana', 'q2', true, 2),
        turn('cy', 'q3', true)
    ]));
    assert.equal(ana.stars, 1, 'first try + rescue beats a single first try');
    assert.equal(cy.stars, 0);
    assert.equal(ben.stars, 0);
});

test('heroes level at the top all get a star; fewer wrong answers settles a points tie', () => {
    const tied = byId(computeHeroRewards([turn('ana', 'q1', true), turn('ben', 'q2', true)]));
    assert.deepEqual([tied.ana.stars, tied.ben.stars], [1, 1]);
    const split = byId(computeHeroRewards([
        turn('ana', 'q1', true), turn('ana', 'q3', false),
        turn('ben', 'q2', true)
    ]));
    assert.deepEqual([split.ana.stars, split.ben.stars], [0, 1]);
});

test('a rescue alone never reaches the top', () => {
    const rows = computeHeroRewards([turn('ana', 'q1', false), turn('ben', 'q1', true, 2)]);
    assert.equal(rows.reduce((sum, row) => sum + row.stars, 0), 0);
});

test('Gold from one quiz is capped', () => {
    const [ana] = computeHeroRewards(['q1', 'q2', 'q3', 'q4', 'q5'].map((q) => turn('ana', q, true)));
    assert.equal(ana.gold, QUIZ_GOLD_CAP);
    assert.equal(ana.stars, 1);
});

test('a hero who never got a turn earns nothing (the rotation favours them next week)', () => {
    assert.equal(computeHeroRewards([turn('ana', 'q1', true)]).some((h) => h.studentId === 'ben'), false);
});

test('tier follows first-try accuracy', () => {
    assert.equal(computeQuizRewardTier(100), 'legendary');
    assert.equal(computeQuizRewardTier(80), 'epic');
    assert.equal(computeQuizRewardTier(60), 'rare');
    assert.equal(computeQuizRewardTier(40), 'common');
    assert.equal(computeQuizRewardTier(39), 'heroic');
});

test('exactly one champion, always from the top of the show: fewest earlier prizes wins a tie', () => {
    const heroes = computeHeroRewards([
        turn('ana', 'q1', true), turn('ben', 'q2', true), turn('cy', 'q3', false), turn('cy', 'q3b', true, 2)
    ]);
    assert.equal(pickQuizChampion(heroes, { prizeWins: { ana: 2, ben: 1 }, random: () => 0.5 }), 'ben');
    assert.ok(['ana', 'ben'].includes(pickQuizChampion(heroes, { prizeWins: {} })));
    const solo = computeHeroRewards([turn('ana', 'q1', true), turn('ana', 'q2', true), turn('ben', 'q3', true)]);
    assert.equal(pickQuizChampion(solo, { prizeWins: { ana: 5 } }), 'ana', 'the single top hero is champion whatever their prize count');
    const rescuerOnly = computeHeroRewards([turn('cy', 'q3', true, 2)]);
    assert.equal(pickQuizChampion(rescuerOnly), null, 'a champion needs one first-try answer');
});

test('prize wins are counted from earlier quizzes', () => {
    assert.deepEqual(countQuizPrizeWins([
        { results: { rewards: { prize: { studentId: 'ana' } } } },
        { results: { rewards: { prize: { studentId: 'ana' } } } },
        { results: {} }
    ]), { ana: 2 });
});

test('the prize comes from stock, never above what the class earned', () => {
    const stall = [
        { id: 'c1', name: 'Pin', price: 12, stock: 3 },
        { id: 'c2', name: 'Sticker', price: 15, stock: 0 },
        { id: 'r1', name: 'Lantern', price: 40, stock: 1 },
        { id: 'l1', name: 'Crown', price: 100, stock: 1 }
    ];
    assert.deepEqual(quizPrizeCandidates(stall, 'common').map((i) => i.id), ['c1']);
    assert.deepEqual(quizPrizeCandidates(stall, 'epic').map((i) => i.id), ['r1', 'c1']);
    assert.ok(!quizPrizeCandidates(stall, 'legendary').some((i) => i.id === 'l1'));
});
});

describe('Quiz setup view', () => {
const questions = (n, carried = 0) => Array.from({ length: n }, (_, i) => ({ id: `q${i}`, ...(i < carried ? { carriedFrom: { questionId: `p${i}` } } : {}) }));

test('no quiz yet: plan step, no actions', () => {
    const m = describeQuizWeek({ quiz: null });
    assert.equal(m.phase, 1);
    assert.deepEqual(m.actions, []);
});

test('review waits on the teacher and offers approve + delete', () => {
    const m = describeQuizWeek({ quiz: { status: 'review', questions: questions(8, 2), curriculum: { type: 'mix' } } });
    assert.equal(m.phase, 3);
    assert.deepEqual(m.actions, ['review', 'reset']);
    assert.match(m.title, /8 questions/);
    assert.ok(m.facts.some((f) => f.text === '2 back from last time'));
});

test('ready names the next lesson, or says no lesson is left this week', () => {
    const quiz = { status: 'ready', questions: questions(7) };
    const withLesson = describeQuizWeek({ quiz, nextLesson: { date: new Date(2026, 9, 5), timeStart: '17:00' } });
    assert.ok(withLesson.facts.some((f) => f.text === 'Next lesson Mon 5 Oct, 17:00'));
    assert.match(describeQuizWeek({ quiz }).sub, /No lessons left/);
});

test('generating and errors override the stored status', () => {
    const quiz = { status: 'ready', questions: questions(7) };
    assert.equal(describeQuizWeek({ quiz, generating: true }).status, 'generating');
    assert.equal(describeQuizWeek({ quiz, error: 'boom' }).sub, 'boom');
});

test('completed quiz shows its score and offers only the results', () => {
    const m = describeQuizWeek({ quiz: { status: 'completed', questions: questions(8), results: { tier: 'epic', firstTryCorrectPct: 88, allParticipating: ['a'] } } });
    assert.equal(m.phase, 5);
    assert.deepEqual(m.actions, ['results']);
    assert.ok(m.facts.some((f) => f.text === '1 hero'));
});

test('track marks done, current and skipped steps', () => {
    const html = quizTrackHtml(4, { skippedCheck: true });
    assert.equal((html.match(/is-done/g) || []).length, 3);
    assert.match(html, /is-skipped/);
    assert.match(html, /aria-current="step"/);
});

test('labels and plan summary', () => {
    assert.equal(weekLabel('2026-W41'), 'Week of 5 Oct');
    assert.equal(weekRangeLabel('2026-09-28'), '28 Sep – 2 Oct');
    assert.equal(planSummaryText({ type: 'vocabulary', lessonFocus: { source: 'book-atlas', units: [{ unit: 4 }], words: ['a', 'b', 'c', 'd'] } }), 'Vocabulary · Unit 4 · a, b, c +1');
    assert.equal(planSummaryText({ type: 'grammar', categories: ['Can / Can\'t'], lessonFocus: null }), 'Grammar · Can / Can\'t');
    assert.equal(expectedQuestionCount(12), 9);
});
});

describe('Quiz voices', () => {
test('each question keeps its narrator and a quiz hears several voices', () => {
    assert.equal(quizVoiceFor('q-7', 'senior').id, quizVoiceFor('q-7', 'senior').id);
    const heard = new Set(Array.from({ length: 12 }, (_, i) => quizVoiceFor(`question-${i}`).id));
    assert.ok(heard.size >= 5, `only ${heard.size} voices`);
});

test('younger leagues hear a smaller, clearer cast at a gentler pace', () => {
    const early = quizVoicePool('early').map((v) => v.id);
    assert.ok(early.length >= 4 && !early.includes('angus'));
    for (let i = 0; i < 40; i++) assert.ok(early.includes(quizVoiceFor(`q${i}`, 'early').id));
    assert.equal(quizVoicePool('').length, QUIZ_VOICES.length);
    assert.ok(quizSpeechRate('early') < quizSpeechRate('junior'));
    assert.ok(quizSpeechRate('junior') < quizSpeechRate(''));
});
});

describe('Quiz writer', () => {
const choice = (n) => ({ format: 'choice', question: `Word ${n}: pick it`, answer: `right${n}`, options: [`right${n}`, `wrong${n}a`, `wrong${n}b`, `wrong${n}c`], explanation: 'because' });
const listen = (n) => ({ format: 'listen', listen: `I can hear number ${n}.`, question: 'Listen. Which number?', answer: `n${n}`, options: [`n${n}`, 'x1', 'x2', 'x3'] });
const picture = (n) => ({ format: 'picture', question: `Which one is thing ${n}?`, answer: `thing${n}`, options: [`thing${n}`, 'cup', 'hat', 'car'], pictures: [`a thing ${n}`, 'a cup', 'a hat', 'a car'] });
const fix = (n) => ({ format: 'fix', broken: `He go ${n}.`, answer: `He goes ${n}.`, options: [`He goes ${n}.`, `He go ${n}.`, `He going ${n}.`, `He gone ${n}.`] });
const MAKERS = { choice, listen, picture, fix };

/** A fake AI that answers each request with what its prompt asks for. */
function fakeAi({ breakAt = -1, dropPerPart = 0 } = {}) {
    let calls = 0;
    let n = 0;
    const prompts = [];
    const ask = async (system, user) => {
        calls += 1;
        prompts.push(user);
        if (calls === breakAt) throw new Error('provider down');
        const list = [];
        for (const kind of ['choice', 'listen', 'picture', 'fix']) {
            const count = Number((user.match(new RegExp(`- (\\d+) × "${kind}"`)) || [])[1] || 0);
            for (let i = 0; i < count; i++) list.push(MAKERS[kind](++n));
        }
        return JSON.stringify({ questions: list.slice(0, Math.max(0, list.length - dropPerPart)) });
    };
    return { ask, prompts, get calls() { return calls; } };
}

test('a reply cut off mid-way still gives back the finished questions', () => {
    const full = JSON.stringify({ questions: [choice(1), listen(2), fix(3)] });
    const cut = full.slice(0, full.length - 30);
    const found = extractPartialQuestions(cut);
    assert.equal(found.length, 2);
    assert.equal(readAiQuestions('```json\n' + full + '\n```').length, 3);
    assert.equal(readAiQuestions('Here you go! ' + full + ' Enjoy.').length, 3);
    assert.equal(readAiQuestions(JSON.stringify([choice(1)])).length, 1);
    assert.equal(readAiQuestions('{"data":{"items":[' + JSON.stringify(choice(1)) + ']}}').length, 1);
    assert.deepEqual(readAiQuestions('no json here'), []);
    // Braces inside strings do not confuse the reader.
    assert.equal(extractPartialQuestions(JSON.stringify([{ ...choice(4), question: 'Odd {brace} here ___' }])).length, 1);
});

test('a long quiz is written in parts at the same time, each small, with the mix the league needs', async () => {
    const ai = fakeAi();
    const progress = [];
    const { questions, mix } = await writeQuizQuestions({
        curriculum: { type: 'mix' }, freshCount: 15, band: 'junior', ageDesc: 'children aged 8-9',
        askAi: ai.ask, onProgress: (p) => progress.push(p)
    });
    assert.equal(questions.length, 15);
    assert.equal(ai.calls, 3);
    ai.prompts.forEach((prompt) => {
        const total = Number(prompt.match(/Write (\d+) quiz questions/)[1]);
        assert.ok(total <= 5);
    });
    const kinds = questions.reduce((acc, q) => ({ ...acc, [q.kind]: (acc[q.kind] || 0) + 1 }), {});
    assert.deepEqual(kinds, Object.fromEntries(Object.entries(mix).filter(([, n]) => n > 0)));
    assert.equal(mixTotal(mix), 15);
    // The parts run together, so each is told it is one part of several.
    ai.prompts.forEach((prompt, i) => assert.match(prompt, /This is part \d of 3, written alongside the others/));
    assert.deepEqual(progress.map((p) => p.done), [0, 1, 2, 3]);
    // Right answers are spread over A to D.
    const positions = new Set(questions.map((q) => q.correctIndex));
    assert.equal(positions.size, 4);
    questions.forEach((q) => assert.equal(q.options[q.correctIndex], q.correctAnswer));
});

test('missing questions are topped up once, and a failed part does not sink the quiz', async () => {
    const short = fakeAi({ dropPerPart: 1 });
    const res = await writeQuizQuestions({ freshCount: 10, band: 'mid', askAi: short.ask });
    assert.equal(short.calls, 3, 'two parts and one top-up');
    assert.ok(res.questions.length >= 9);

    const broken = fakeAi({ breakAt: 1 });
    const res2 = await writeQuizQuestions({ freshCount: 10, band: 'senior', askAi: broken.ask });
    assert.ok(res2.questions.length >= 5, 'the second part and the top-up still arrive');

    await assert.rejects(() => writeQuizQuestions({ freshCount: 5, askAi: async () => { throw Object.assign(new Error('API failed with status 429'), { status: 429 }); } }), /429/);
});

test('duplicates and unfair questions are left out', async () => {
    const ask = async () => JSON.stringify({ questions: [choice(1), choice(1), { question: 'bad', options: ['a', 'b'] }, listen(2)] });
    const res = await writeQuizQuestions({ freshCount: 3, band: 'mid', askAi: ask });
    const keys = res.questions.map((q) => q.correctAnswer);
    assert.equal(new Set(keys).size, keys.length);
});

test('never more than four picture questions, even when the AI writes more', async () => {
    const ask = async (system, user) => {
        const total = Number(user.match(/Write (\d+) quiz questions/)[1]);
        return JSON.stringify({ questions: Array.from({ length: total }, (_, i) => picture(Math.random().toString(36).slice(2, 7) + i)) });
    };
    const res = await writeQuizQuestions({ freshCount: 12, band: 'early', askAi: ask });
    assert.ok(res.questions.filter((q) => q.kind === 'picture').length <= 4);
    assert.ok(res.questions.filter((q) => q.kind === 'listen').every((q) => q.listen));
});

test('parallel parts share out the words so they do not repeat each other', async () => {
    const ai = fakeAi();
    await writeQuizQuestions({
        curriculum: { type: 'vocabulary', lessonFocus: { source: 'book-pages', words: ['cat', 'dog', 'cow', 'hen', 'pig', 'fox'] } },
        freshCount: 10, band: 'mid', askAi: ai.ask
    });
    assert.match(ai.prompts[0], /mainly on: cat, cow, pig\./);
    assert.match(ai.prompts[1], /mainly on: dog, hen, fox\./);
});
});
