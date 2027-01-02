import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { attachStoryIllustration, buildStoryIllustrationPrompt } from '../features/storyWeaverArtwork.mjs';
import { deriveStoryPages, highlightWord, libraryBookHtml, milestoneHtml, readerLeafHtml, sentenceUsesWord, storySparkHtml, storyThreadHtml } from '../features/storyWeaverView.js';
import { STORY_SPARK, STORY_WORDS } from '../features/trainingGrounds/content/storyContent.mjs';
import { storyPicture } from '../features/trainingGrounds/content/storyPictures.mjs';
import { readFileSync } from './helpers/source.mjs';

describe('Story pictures', () => {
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
});

describe('Story weaver artwork', () => {
test('direct prompts focus on the new scene, retain context and stay bounded', () => {
    const prompt = buildStoryIllustrationPrompt('The fox found a lantern.', 'The fox wore a blue scarf.');
    assert.match(prompt, /Illustrate this scene: The fox found a lantern/);
    assert.match(prompt, /blue scarf/);
    assert.match(prompt, /no text/);
    assert.ok(buildStoryIllustrationPrompt('x'.repeat(9000), 'y'.repeat(9000)).length < 1600);
});

function backend(story = { currentSentence: 'Fox', currentPageId: 'p1' }, page = { sentence: 'Fox' }) {
    const writes = [], storyRef = { id: 'story' }, pageRef = { id: 'p1' };
    const runTransaction = async (_, fn) => fn({ get: async ref => ({ exists: () => (ref === storyRef ? story : page) != null, data: () => ref === storyRef ? story : page }), update: (ref, data) => writes.push({ ref, data }) });
    return { writes, options: { db: {}, runTransaction, storyRef, pageRef, sentence: 'Fox', imageUrl: 'fox.jpg', updatedAt: 'timestamp' } };
}

test('pictures update their own history and the matching current page together', async () => {
    const h = backend();
    assert.equal(await attachStoryIllustration(h.options), true);
    assert.equal(h.writes.length, 2);
    assert.equal(h.writes[1].data.currentImageUrl, 'fox.jpg');
});

test('late pictures cannot overwrite newer pages, including a repeated sentence', async () => {
    for (const currentSentence of ['Owl', 'Fox']) {
        const h = backend({ currentSentence, currentPageId: 'p2' });
        await attachStoryIllustration(h.options);
        assert.equal(h.writes.length, 1);
        assert.equal(h.writes[0].ref.id, 'p1');
    }
    for (const h of [backend(null), backend(undefined, null), backend(undefined, { sentence: 'changed' })]) {
        assert.equal(await attachStoryIllustration(h.options), false);
        assert.equal(h.writes.length, 0);
    }
});

// Execute the actual save handler with a minimal DOM and backend so the order of
// persistence, inference and failure recovery is exercised, rather than source-matched.
function saveHarness({ paint, failSave = false, existing = true } = {}) {
    const events = [], nodes = new Map();
    const node = id => {
        if (!nodes.has(id)) nodes.set(id, { value: id === 'story-input-textarea' ? 'The fox found a lantern.' : '', classList: { add() {}, remove() {}, toggle() {} } });
        return nodes.get(id);
    };
    const values = { globalSelectedClassId: 'class', storyWeaverLockedWord: 'lantern', currentUserId: 'teacher', currentTeacherName: 'Teacher', currentStoryData: { class: existing ? { currentSentence: 'Before', createdBy: { uid: 'teacher' } } : null } };
    const sw = { weaving: false, redrawing: false, shownKey: '' };
    const persist = async () => { events.push('save'); if (failSave) throw new Error('offline'); };
    const deps = {
        sw, db: {}, state: { get: key => values[key], getActiveSchoolYearKey: () => '2026-27' }, canUseFeature: () => true, storyWeaverClassId: () => 'class',
        document: { getElementById: node, dispatchEvent() {} }, CustomEvent: class {}, PUBLIC_DATA_PATH: 'fixture',
        storyWeaverClassData: () => ({}), getTodayDateString: () => '01-10-2026', commitStoryPage: async () => { await persist(); return { saved: true }; }, currentPages: () => [], storyRef: () => ({}), historyRef: () => ({}), doc: () => ({ id: 'page' }),
        increment: () => 1, serverTimestamp: () => 'ts', setDoc: persist,
        writeBatch: () => ({ set() {}, update() {}, commit: persist }), runTransaction: () => {},
        paintStoryPage: async () => { events.push('paint'); return paint?.() || 'fox.jpg'; },
        attachStoryIllustration: async () => { events.push('attach'); },
        modals: { hideModal() {}, showModal() {}, showAnimatedModal: () => events.push('reopen') },
        playSound() {}, stopPageNarration() {}, setLoomStep() {}, highlightWord: text => text,
        showToast: text => events.push(text), resetStoryWeaverWordUI: () => events.push('reset'), renderStoryWeaversUI() {},
        awardTrainingBonusToClass() {}, console: { error() {} }
    };
    const source = readFileSync(new URL('../features/storyWeaver.js', import.meta.url), 'utf8');
    const handler = source.slice(source.indexOf('export async function handleLockInSentence'), source.indexOf('export function handleRevealStory')).replace('export ', '');
    const save = new Function(...Object.keys(deps), handler + '\nreturn handleLockInSentence;')(...Object.values(deps));
    return { save, sw, events, node };
}

test('sentences are saved before inference for first pages and later pages', async () => {
    for (const existing of [false, true]) {
        const h = saveHarness({ existing });
        await h.save();
        assert.ok(h.events.indexOf('save') < h.events.indexOf('paint'));
        assert.ok(h.events.indexOf('paint') < h.events.indexOf('attach'));
    }
});

test('a rejected save spends no inference and keeps the draft and locked word', async () => {
    const h = saveHarness({ failSave: true });
    await h.save();
    assert.equal(h.events.includes('paint'), false);
    assert.equal(h.events.includes('reset'), false);
    assert.ok(h.events.includes('reopen'));
    assert.equal(h.node('story-input-textarea').value, 'The fox found a lantern.');
    assert.equal(h.sw.weaving, false);
});

test('image failures retain the saved sentence and let the teacher redraw later', async () => {
    const h = saveHarness({ paint: () => { throw new Error('busy'); } });
    await h.save();
    assert.equal(h.events[0], 'save');
    assert.equal(h.events.includes('attach'), false);
    assert.ok(h.events.some(event => event.includes('sentence is saved')));
});
});

describe('Story weaver view', () => {
test('the Word of the Day is found in its simple forms', () => {
    assert.ok(sentenceUsesWord('The lanterns glowed.', 'lantern'));
    assert.ok(sentenceUsesWord('Everyone was dancing!', 'dance'));
    assert.ok(sentenceUsesWord('A Luminous moon rose.', 'luminous'));
    assert.ok(!sentenceUsesWord('The cat slept.', 'dragon'));
    assert.ok(!sentenceUsesWord('anything', ''));
});

test('highlighting escapes the sentence and marks only the word', () => {
    const html = highlightWord('<b>The dragon</b> met two dragons.', 'dragon');
    assert.ok(html.startsWith('&lt;b&gt;The <mark class="sw-word-mark">dragon</mark>'));
    assert.equal((html.match(/<mark/g) || []).length, 2);
    assert.equal(highlightWord('Hi & bye', ''), 'Hi &amp; bye');
});

test('story pages ignore pages left behind by an older Start New', () => {
    const history = [1, 2, 3, 4, 5].map((n) => ({ id: `p${n}`, sentence: `Page ${n}`, word: 'w', imageUrl: '' }));
    const pages = deriveStoryPages({ currentSentence: 'Page 5', storyAdditionsCount: 2 }, history);
    assert.deepEqual(pages.map((p) => p.id), ['p4', 'p5']);
    assert.equal(deriveStoryPages({ currentSentence: '' }, history).length, 0);
    const legacy = deriveStoryPages({ currentSentence: 'Only this', currentWord: 'x', currentImageUrl: 'u' }, []);
    assert.deepEqual(legacy, [{ id: null, sentence: 'Only this', word: 'x', imageUrl: 'u' }]);
});

test('the page thread ends with a bead for the next page', () => {
    const html = storyThreadHtml([{ sentence: 'a', imageUrl: '' }, { sentence: 'b', imageUrl: 'x.jpg' }], 1, { canWrite: true });
    assert.equal((html.match(/data-page-index=/g) || []).length, 2);
    assert.match(html, /data-page-next="1"[\s\S]*Write page 3/);
    assert.match(html, /sw-bead is-active[^"]*" role="listitem" data-page-index="1"/);
    assert.match(milestoneHtml(1), /One more day with a new page/);
    assert.doesNotMatch(milestoneHtml(1), /knot is tied/);
    assert.match(milestoneHtml(1, { countedToday: true }), /Today’s knot is tied/);
});

test('reveal prompts quote the Word of the Day once', async () => {
    const { getDialogicPrompts } = await import('../features/languageScaffolds.mjs');
    for (const league of ['Junior A', 'B', 'D']) {
        const prompts = getDialogicPrompts(league, { word: 'lantern', random: () => 0.99 });
        prompts.forEach((p) => assert.ok(!p.text.includes('""'), p.text));
    }
});
});
