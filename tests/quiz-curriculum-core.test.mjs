import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, buildQuizGenerationUserPrompt, formatQuizFocusForPrompt, isoWeekKey, mondayFromIsoWeekKey, sanitizeLessonFocus, targetWeekMonday } from '../features/quizCurriculumCore.mjs';

test('weekend prep targets next Monday; ISO week keys round-trip', () => {
    assert.equal(targetWeekMonday('2026-09-23'), '2026-09-21');
    assert.equal(targetWeekMonday('2026-09-26'), '2026-09-28');
    assert.equal(targetWeekMonday('2026-09-27'), '2026-09-28');
    const monday = mondayFromIsoWeekKey('2026-W39');
    assert.equal(isoWeekKey(monday), '2026-W39');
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
