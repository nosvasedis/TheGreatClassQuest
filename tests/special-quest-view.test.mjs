import test from 'node:test';
import assert from 'node:assert/strict';
import { reduceQuestProgress } from '../features/specialQuestEngine.js';
import { litPieces, mergeRunUpdate, questBoardHtml, questControlsHtml, questRecipientHtml, questRunPhase, questStageHtml } from '../ui/modals/specialQuestView.mjs';

const count = (html, needle) => html.split(needle).length - 1;

test('reaching the goal leaves the quest ready for its reward, not finished', () => {
    assert.equal(questRunPhase({ status: 'active', progress: { completed: false } }), 'active');
    assert.equal(questRunPhase({ status: 'active', progress: { completed: true } }), 'ready');
    assert.equal(questRunPhase({ status: 'completed', progress: { completed: true } }), 'completed');
    assert.equal(questRunPhase({ status: 'reversed', progress: { completed: true } }), 'reversed');
    assert.equal(questRunPhase({ status: 'reversing', progress: { completed: true } }), 'reversing');
    assert.match(questControlsHtml('vocabulary_vault', 'reversing'), /Finish Undo/);
    assert.match(questControlsHtml('vocabulary_vault', 'ready'), /press Complete Quest/);
});

test('the boards read the same fields the quest engine writes', () => {
    const sketch = reduceQuestProgress({ type: 'scribes_sketch' }, {}, { step: 2 });
    assert.deepEqual(litPieces('scribes_sketch', sketch, 4), [false, false, true, false]);
    let chain = {};
    for (const action of ['success', 'success', 'success', 'break', 'success']) chain = reduceQuestProgress({ type: 'unbroken_chain' }, chain, action);
    const html = questBoardHtml('unbroken_chain', chain, chain.target);
    assert.match(html, /Best chain: 3/);
    assert.equal(count(html, 'is-lit'), 1);
});

test('only the piece just won pops', () => {
    const before = litPieces('vocabulary_vault', { current: 2 }, 5);
    assert.equal(count(questBoardHtml('vocabulary_vault', { current: 3 }, 5, { previous: before }), 'is-new'), 1);
    assert.equal(count(questBoardHtml('vocabulary_vault', { current: 3 }, 5), 'is-new'), 0);
});

test('the children the teacher unticked stay unticked after the next step', () => {
    const merged = mergeRunUpdate({ finalRecipientIds: ['a'] }, { status: 'active', finalRecipientIds: ['a', 'b'], progress: { current: 2 } });
    assert.deepEqual(merged.finalRecipientIds, ['a']);
    assert.equal(merged.progress.current, 2);
    const paying = mergeRunUpdate({ finalRecipientIds: ['a'] }, { status: 'active', finalRecipientIds: ['b'], rewardSummary: { startedPaying: true } });
    assert.deepEqual(paying.finalRecipientIds, ['b'], 'once paying begins the saved list wins');
});

test('the projector never shows sentences, and names are escaped', () => {
    const progress = { current: 1, sentences: ['Once <b>upon</b> a time'] };
    assert.match(questBoardHtml('five_sentence_saga', progress, 5), /Once &lt;b&gt;upon/);
    assert.doesNotMatch(questStageHtml({ type: 'five_sentence_saga', title: 'Saga', prompt: '', progress, target: 5 }), /Once|<button|<input/);
    assert.doesNotMatch(questRecipientHtml({ id: 'x', name: '<img src=x>' }), /<img src=x>/);
});
