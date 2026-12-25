import test from 'node:test';
import assert from 'node:assert/strict';
import { buntingHtml } from '../features/homeVillage.mjs';
import { dayOnTheGreen } from '../features/homeSchoolFacts.mjs';
import { storyParagraphs, storyCardHtml, toolEdgesHtml } from '../features/homeVillageView.mjs';
import { dayTaleHtml } from '../features/homeTale.mjs';

test('the diary keeps its paragraphs in the story card', () => {
    assert.equal(storyParagraphs('<span>One.</span>\n\n<span>Two.</span>\nThree.'), '<p><span>One.</span></p><p><span>Two.</span></p><p>Three.</p>');
    assert.equal(storyParagraphs(''), '');
});

test('only a long story gets the button that opens it', () => {
    const story = { log: { id: 'l1' }, cls: { id: 'c1', name: 'Foxes', logo: '🦊' }, date: new Date(2026, 11, 22) };
    assert.doesNotMatch(storyCardHtml(story, '<p>Short.</p>'), /data-home-story/);
    assert.match(storyCardHtml(story, `<p>${'word '.repeat(120)}</p>`), /data-home-story/);
});

test('the bunting spells the day, letter by letter, and says it whole to a screen reader', () => {
    const html = buntingHtml({ name: 'Christmas Eve', scene: 'christmas' });
    assert.match(html, /aria-label="Christmas Eve"/);
    assert.equal(html.replace(/<[^>]*>/g, '').replace(/\s/g, '').toUpperCase(), 'CHRISTMASEVE');
    assert.doesNotMatch(buntingHtml({ name: '<b>x</b>', scene: 'holiday' }), /<b>x/);
});

test('an ordinary school day hangs no bunting', () => {
    assert.equal(dayOnTheGreen({ rest: null, info: null, nextLesson: '' }), null);
    assert.equal(dayTaleHtml(null), '');
});

test('tools that do not fit an edge are all inside More', () => {
    const tools = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, action: id, label: `Tool ${id}`, hint: '', icon: 'fa-star' }));
    const edges = toolEdgesHtml(tools, { left: ['a', 'b'], right: ['c'], room: 2 });
    const all = Object.values(edges).join('');
    tools.forEach((t) => assert.match(all, new RegExp(`Tool ${t.id}`)));
});
