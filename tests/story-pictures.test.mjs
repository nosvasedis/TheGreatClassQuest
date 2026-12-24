import test from 'node:test';
import assert from 'node:assert/strict';
import { storyPicture } from '../features/trainingGrounds/content/storyPictures.mjs';
import { STORY_SPARK, STORY_WORDS } from '../features/trainingGrounds/content/storyContent.mjs';
import { libraryBookHtml, readerLeafHtml, storySparkHtml } from '../features/storyWeaverView.js';

test('every Pre-Junior story card and Lucky Dip word has a picture', () => {
    const cards = [...Object.values(STORY_SPARK.prejunior).flat(), ...STORY_WORDS.prejunior.map(([word]) => word)];
    assert.deepEqual(cards.filter((card) => !storyPicture('Pre-Junior', card)), []);
});

test('the picture shows the thing the card is about', () => {
    assert.equal(storyPicture('Pre-Junior', 'a sleepy owl'), '🦉');
    assert.equal(storyPicture('Pre-Junior', 'The hat is in the tree!'), '🎩');
    assert.equal(storyPicture('Pre-Junior', 'in a tree'), '🌳');
    assert.equal(storyPicture('A', 'in a tree'), '');
});

test('the spark draws pictures only where it has them, and escapes titles', () => {
    const html = storySparkHtml({ spark: { hero: 'a red robot' }, decks: ['hero'], pictures: { hero: '🤖' } });
    assert.match(html, /sw-spark__picture[^>]*>🤖/);
    assert.doesNotMatch(storySparkHtml({ spark: { hero: 'x' }, decks: ['hero'] }), /sw-spark__picture/);
    assert.match(libraryBookHtml({ id: '1', title: '<b>' }, 0), /&lt;b&gt;/);
});

test('a turning leaf carries the old page on its front and the new one on its back', () => {
    const halves = { oldLeft: 'OL', oldRight: 'OR', newLeft: 'NL', newRight: 'NR' };
    const order = (html) => html.match(/OL|OR|NL|NR/g);
    assert.deepEqual(order(readerLeafHtml({ ...halves, forward: true })), ['OL', 'OR', 'NL']);
    assert.deepEqual(order(readerLeafHtml({ ...halves, forward: false })), ['OR', 'OL', 'NR']);
});
