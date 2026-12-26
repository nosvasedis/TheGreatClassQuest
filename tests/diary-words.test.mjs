import test from 'node:test';
import assert from 'node:assert/strict';
import { alsoToday, chooseDiaryWords, contrastOnPaper, diaryEvidence, findDiaryWords, litLimit, WORD_KINDS } from '../features/diaryWords.mjs';
import { diaryTextHtml } from '../features/diaryPageText.mjs';
import { splitSentences } from '../features/diaryStoryPlan.mjs';

const section = (items) => ({ items, required: true });
const page = (sections, extra = {}) => ({ entryMode: 'ai', hero: 'Maria Vale', chroniclerContext: { version: 5, sections }, ...extra });
const kinds = (text, evidence, options) => findDiaryWords(text, evidence, options).map((f) => `${f.kind}=${text.slice(f.start, f.end)}`);
const byHand = diaryEvidence({});

test('proper names of the app are always recognised, whole and in capitals', () => {
    assert.deepEqual(kinds('Starfall came, then The Torn Map and Fortune’s Wheel. Maria was Hero of the Day.', byHand),
        ['starfall=Starfall', 'training=The Torn Map', 'wheel=Fortune’s Wheel', 'hero=Hero of the Day']);
    assert.deepEqual(kinds('We found a torn map on a round table near the portal.', byHand), []);
    assert.deepEqual(kinds('Owl Wisdom cheered for Dragon Flame in the Silver Peaks.', byHand), ['guild=Owl Wisdom', 'guild=Dragon Flame', 'realm=the Silver Peaks']);
});

test('everyday words that only look like Quest words stay plain', () => {
    const day = diaryEvidence(page({ virtues: section([{ virtue: 'Focus', heroes: [{ hero: 'Ben', stars: 2 }] }, { virtue: 'Respect', heroes: [{ hero: 'Ben', stars: 1 }] }]), assessments: section([{ kind: 'Test', title: 'Unit 2' }]) }));
    for (const evidence of [byHand, day]) {
        for (const plain of ['Please focus on the board.', 'It was a test of courage.', 'We test the ice.', 'We put it to the test.', 'A test tube broke.', 'We must respect the rules.', 'A story about respect for nature.', 'A bounty of apples.']) {
            assert.deepEqual(kinds(plain, evidence), [], plain);
        }
    }
});

test("the day's evidence decides: the same word is lit only when it happened", () => {
    const focus = diaryEvidence(page({ virtues: section([{ virtue: 'Focus', heroes: [{ hero: 'Ben', stars: 4 }, { hero: 'Maria', stars: 2 }] }]) }));
    assert.deepEqual(kinds('We stayed focused and full of focus, with creative ideas for the story.', focus), ['focus=stayed focused', 'focus=focus']);
    const none = diaryEvidence(page({ learning: section([]) }));
    assert.deepEqual(kinds('We stayed focused, full of focus, and wrote a test.', none), []);
    const story = diaryEvidence(page({ stories: section([{ word: 'lantern' }]) }));
    assert.deepEqual(kinds('Our story found a lantern.', story), ['story=Our story', 'word=lantern']);
});

test('pages written by hand need a sentence that leaves no doubt', () => {
    assert.deepEqual(kinds('Six stars for focus and a short vocabulary test. Everyone showed respect.', byHand), ['focus=focus', 'test=test', 'respect=respect']);
    assert.deepEqual(kinds('Then came Focus, and later our dictation and homework.', byHand), ['focus=Focus', 'dictation=dictation', 'homework=homework']);
    assert.deepEqual(kinds('It was Maria’s birthday. The birthday words were easy.', byHand), ['cake=birthday']);
});

test('cards tell the day: stars where numbers are allowed, never for the youngest, never a mark', () => {
    const log = page({ virtues: section([{ virtue: 'Focus', heroes: [{ hero: 'A', stars: 4 }, { hero: 'B', stars: 2 }] }]), assessments: section([{ kind: 'Dictation', title: 'Weather words', score: 95 }]) });
    assert.equal(diaryEvidence(log).kinds.focus, '6 stars today.');
    assert.equal(diaryEvidence(log, { early: true }).kinds.focus, 'We showed it today.');
    assert.equal(diaryEvidence(log).kinds.dictation, 'About: Weather words');
    assert.doesNotMatch(JSON.stringify(diaryEvidence(log).kinds), /95/);
});

test('new words are found in their forms, names gently, and the hero wears gold', () => {
    const evidence = diaryEvidence(page({}, { learnedToday: { words: ['berry', 'river', 'a'] } }));
    const text = 'Maria picked berries by two rivers with Ben. Hope is a good word, and Hope smiled at Benedict.';
    const found = findDiaryWords(text, evidence, { names: ['Ben Marsh', 'Hope Reed', 'Maria Vale'] });
    assert.deepEqual(found.map((f) => [f.kind, text.slice(f.start, f.end), !!f.hero]), [['name', 'Maria', true], ['word', 'berries', false], ['word', 'rivers', false], ['name', 'Ben', false], ['name', 'Hope', false]]);
    assert.equal(found.at(-1).start, text.lastIndexOf('Hope'));
});

test('restraint: each meaning once, four to eight words, the important ones first', () => {
    const text = 'Starfall! Focus, Teamwork, Respect and Creativity met at Fortune’s Wheel, the Quiz of the Week, The Great Rescue, The Torn Map, our dictation and our homework. Maria was Hero of the Day. Starfall again, and our homework again.';
    const lit = chooseDiaryWords(text, diaryEvidence({ hero: 'Maria Vale' }));
    assert.ok(lit.length <= 8 && lit.length >= 4);
    assert.equal(lit.length, litLimit(text));
    assert.equal(new Set(lit.map((f) => f.key)).size, lit.length);
    for (const kind of ['hero', 'starfall', 'rescue', 'quiz']) assert.ok(lit.some((f) => f.kind === kind), kind);
    assert.ok(!lit.some((f) => f.kind === 'homework'));
    assert.equal(litLimit('one two three'), 4);
});

test('every colour can be read on the paper', () => {
    for (const [kind, meta] of Object.entries(WORD_KINDS)) assert.ok(contrastOnPaper(meta.ink) >= 4.5, `${kind} ${meta.ink}`);
});

test('the markup escapes everything and keeps the words exactly as written', () => {
    const text = 'We met <script>alert("x")</script> & Focus shone. "Ready?" asked Ben.\n\nMrs. Fox read p. 12 of the book. Bye!';
    const html = diaryTextHtml(text, { evidence: diaryEvidence({ hero: '<b>Zoe</b>' }), names: ['Ben "x"'], tap: true });
    assert.doesNotMatch(html, /<script|<b>/);
    const plain = html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    assert.equal(plain, text);
    assert.equal(diaryTextHtml(''), '');
    assert.deepEqual(splitSentences('"Ready?" asked Ben. Mrs. Fox read p. 12. Bye!'), ['"Ready?" asked Ben.', 'Mrs. Fox read p. 12.', 'Bye!']);
});

test('only an old, long page is folded, at the end of a sentence, and nothing is lost', () => {
    const long = Array.from({ length: 30 }, (_, i) => `We read line number ${i} aloud together.`).join(' ');
    const html = diaryTextHtml(long, { fold: true });
    const [head, rest] = html.split('<span class="dt-rest" hidden>');
    assert.match(head.replace(/<[^>]+>/g, '').trim(), /together\.$/);
    assert.ok(rest.length > head.length);
    assert.equal(html.replace(/<[^>]+>/g, ''), long);
    assert.doesNotMatch(diaryTextHtml(long), /dt-rest/);
    assert.doesNotMatch(diaryTextHtml('Short page.', { fold: true }), /dt-rest/);
});

test('"Also today" names real moments the paragraph left out, and only those', () => {
    const log = page({
        wheel: section([{ outcomes: ['Gold'] }]), bounties: section([{ title: 'Quiet reading', status: 'won today' }]), training: section([{ game: 'The Torn Map' }]),
        quiz: section([{ focus: 'rivers' }]), campfire: section([{ ritual: 'Ember Oaths', activity: 'Private promises were tended today' }])
    }, { title: 'Rivers', text: 'We solved The Torn Map together.', learnedToday: { items: [{ source: 'quiz', label: 'Quiz' }] } });
    assert.deepEqual(alsoToday(log).map((a) => a.label), ['Fortune’s Wheel', 'Bounty: Quiet reading', 'Ember Oaths']);
    assert.deepEqual(alsoToday({ ...log, entryMode: 'manual' }), []);
    assert.deepEqual(alsoToday({ text: 'x' }), []);
});
