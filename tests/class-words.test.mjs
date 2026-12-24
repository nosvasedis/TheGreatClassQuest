import test from 'node:test';
import assert from 'node:assert/strict';
import { classGrammar, wordsTheClassMet } from '../features/classWords.mjs';

const quiz = (words, date, extra = {}) => ({ status: 'completed', date, curriculum: { type: 'mix', lessonFocus: { words, grammarIds: ['past_simple'] } }, ...extra });

test('words met: story, played quizzes and diary, newest first and never twice', () => {
    const met = wordsTheClassMet({
        story: [{ word: 'Lantern', date: '2026-12-15' }],
        quizzes: [quiz(['wolf', 'lantern'], '2026-12-10'), quiz(['secret'], '2026-12-14', { status: 'ready' })],
        logs: [{ date: '2026-12-16', words: ['brave'] }]
    }, { league: 'A' });
    assert.deepEqual(met.map((w) => w.w), ['brave', 'Lantern', 'wolf']);
    assert.equal(met[1].from, 'story');
});

test('a quiz waiting to be played is never given away, and sentences are not words', () => {
    const met = wordsTheClassMet({ quizzes: [quiz(['tiger'], '2026-12-14', { status: 'review' })], logs: [{ words: ['p. 42', 'we read about the long journey home', 'river'] }] });
    assert.deepEqual(met.map((w) => w.w), ['river']);
});

test('grammar: the last quizzes first, the league always there, nothing written for Pre-Junior', () => {
    const g = classGrammar('A', [quiz([], '2026-12-10')]);
    assert.ok(g.recent.includes('past_simple') && g.covered.length > 3);
    assert.deepEqual(classGrammar('A', []).recent, []);
    assert.deepEqual(classGrammar('Pre-Junior', [quiz([], '')]), { recent: [], covered: [] });
});

test('old quizzes made from a book plan still give their words', () => {
    const old = { status: 'completed', date: '2026-11-01', curriculum: { type: 'vocabulary', lessonFocus: { source: 'book-atlas', units: [{ unit: 4 }], words: ['friend', 'share'] } } };
    assert.deepEqual(wordsTheClassMet({ quizzes: [old] }).map((w) => w.w), ['friend', 'share']);
});
