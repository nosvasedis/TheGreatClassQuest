import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { diaryTextHtml } from '../features/diaryPageText.mjs';
import { splitSentences } from '../features/diaryStoryPlan.mjs';
import { alsoToday, chooseDiaryWords, contrastOnPaper, diaryEvidence, findDiaryWords, litLimit, WORD_KINDS } from '../features/diaryWords.mjs';
import { applyLearnedTodayEdits, collectLearnedToday, LEARNED_TODAY_SOURCES, nextQuestSteps } from '../features/learnedTodayCore.mjs';
import { learnedSignSrc, learnedTodayHtml, pictureOfWord, readLearnedItem } from '../features/learnedTodayView.mjs';
import { planLivingPage, standInFor } from '../features/livingPage/director.mjs';
import { monthPages, openAt, pageTurn, patchList } from '../ui/tabs/diaryBook.mjs';

describe('Diary book', () => {
test('a month reads from its first page to its newest, without touching the list it was given', () => {
    const logs = [{ id: 'c', t: 3 }, { id: 'a', t: 1 }, { id: 'b', t: 2 }];
    assert.deepEqual(monthPages(logs, (l) => l.t).map((l) => l.id), ['a', 'b', 'c']);
    assert.equal(logs[0].id, 'c');
    assert.deepEqual(monthPages(null, () => 0), []);
});

test('the book opens at the page asked for, else at today, else at the newest, and knows its neighbours', () => {
    const pages = monthPages([{ id: 'a', t: 1 }, { id: 'b', t: 2 }, { id: 'c', t: 3 }], (l) => l.t);
    const middle = openAt(pages, 'b');
    assert.equal(middle.page.id, 'b'); assert.equal(middle.index, 1);
    assert.ok(middle.before && middle.after);
    const newest = openAt(pages, 'gone', 'no such day');
    assert.equal(newest.page.id, 'c'); assert.ok(!newest.after);
    assert.ok(!openAt([], 'a', 'x').page);
});

test('the leaf turns forward for a later month, back for an earlier one, also over New Year', () => {
    assert.equal(pageTurn('12-2026', '01-2027'), 1);
    assert.equal(pageTurn('01-2027', '09-2026'), -1);
    assert.equal(pageTurn('10-2026', '10-2026'), 0);
    assert.equal(pageTurn('', '10-2026'), 0);
});

/** Just enough of a DOM list for patchList. */
function fakeRoot() {
    const children = [];
    const el = (id) => ({
        dataset: { logId: id },
        remove() { children.splice(children.indexOf(this), 1); },
        replaceWith(next) { children[children.indexOf(this)] = next; }
    });
    return {
        children, el,
        insertBefore(node, ref) {
            if (children.includes(node)) children.splice(children.indexOf(node), 1);
            children.splice(ref ? children.indexOf(ref) : children.length, 0, node);
        }
    };
}

test('an unchanged page keeps its element; a changed one is replaced, a removed one goes', () => {
    const root = fakeRoot();
    const make = (html) => root.el(html.split(':')[0]);
    assert.deepEqual(patchList(root, [{ id: 'a', html: 'a:1' }, { id: 'b', html: 'b:1' }], make), ['a', 'b']);
    const [a, b] = root.children;
    assert.deepEqual(patchList(root, [{ id: 'n', html: 'n:1' }, { id: 'a', html: 'a:1' }, { id: 'b', html: 'b:2' }], make), ['n']);
    assert.deepEqual(root.children.map((c) => c.dataset.logId), ['n', 'a', 'b']);
    assert.equal(root.children[1], a);
    assert.notEqual(root.children[2], b);
    patchList(root, [{ id: 'a', html: 'a:1' }], make);
    assert.deepEqual(root.children, [a]);
});
});

describe('Diary words', () => {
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
});

describe('Learned today', () => {
test('collects language from the quiz, story, quests, trials and homework', () => {
    const learned = collectLearnedToday({
        quiz: { playedToday: true, curriculum: { type: 'grammar', categories: ['Present Perfect', 'Food & Drinks'], keywords: 'ever, never, have you ever tried sushi?' } },
        story: { updatedToday: true, word: 'luminous', sentence: 'The luminous lantern woke the harbour.' },
        quests: [{ label: 'Vocabulary Vault', prompt: 'delicious, spicy' }],
        trials: [{ type: 'test', title: 'Unit 3 Past Simple' }],
        assignment: { createdToday: true, text: 'Workbook page 42' }
    });

    const labels = learned.items.map((item) => item.label);
    assert.ok(labels.includes('Present Perfect'));
    assert.ok(labels.includes('Word of the Day: luminous'));
    assert.ok(labels.includes('Vocabulary Vault: delicious, spicy'));
    assert.ok(labels.includes('Test: Unit 3 Past Simple'));
    assert.ok(labels.includes('Next quest: Workbook page 42'));
    assert.deepEqual(learned.words, ['ever', 'never', 'luminous', 'delicious', 'spicy']);
    assert.match(learned.summary, /Target words: ever, never, luminous/);
});

test('ignores activity that did not happen today', () => {
    const learned = collectLearnedToday({
        quiz: { playedToday: false, curriculum: { categories: ['Past Simple'] } },
        story: { updatedToday: false, word: 'mystery' },
        assignment: { createdToday: false, text: 'Old homework' }
    });
    assert.equal(learned.summary, '');
});

test('deduplicates labels and caps the list', () => {
    const trials = Array.from({ length: 12 }, (_, i) => ({ type: 'test', title: `Quiz ${i}` }));
    const learned = collectLearnedToday({ trials: [...trials, { type: 'test', title: 'Quiz 1' }] });
    assert.equal(learned.items.length, 8);
    assert.equal(new Set(learned.items.map((item) => item.label)).size, 8);
});

test('teacher edits are optional additions and removals', () => {
    const learned = collectLearnedToday({ trials: [{ type: 'dictation', title: 'Animals' }], story: { updatedToday: true, word: 'brave' } });
    const edited = applyLearnedTodayEdits(learned, { removeWords: ['brave'], extraLine: 'Describing animals with adjectives' });
    assert.deepEqual(edited.words, []);
    assert.equal(edited.items.at(-1).source, 'teacher');
    assert.match(edited.summary, /Describing animals/);
    assert.deepEqual(applyLearnedTodayEdits(learned).items, learned.items);
});

test('eight activity slots and a long summary never displace the separate assignment slip', () => {
    const categories = Array.from({length: 9}, (_, i) => `Grammar category ${i} ${'review '.repeat(16)}`);
    const text = 'Read page 12. ' + 'Practise vocabulary and spelling. '.repeat(8);
    const learned = collectLearnedToday({ quiz: { playedToday: true, curriculum: { categories } }, assignment: { createdToday: true, text } });
    assert.equal(learned.items.filter(i => i.source === 'quiz').length, 8);
    assert.equal(learned.items.at(-1).source, 'homework');
    assert.equal(learned.items.at(-1).detail, text.trim());
    assert.match(learned.summary, /Next quest: Read page 12/);
    assert.ok(learned.summary.length <= 600);
});
});

describe('Learned today view', () => {
const LONG = '1. Gram. Book: revision irregular verbs! 2. Stud. Book p.25 neighborhood project! 3. REVISION Unit 1 (all elabs)! MERRY CHRISTMAS to all of you!';

test('a numbered homework becomes its steps, and page numbers are not steps', () => {
    assert.deepEqual(nextQuestSteps({ label: 'Next quest: Read: 1. Workbook p.42 2) Student Book p.35 3. Unit 1' }).steps, ['Workbook p.42', 'Student Book p.35', 'Unit 1']);
    assert.deepEqual(nextQuestSteps({ label: 'Next quest: Workbook page 42' }), { intro: 'Workbook page 42', steps: [] });
    assert.deepEqual(nextQuestSteps({ label: 'Next quest: 1. Only one thing' }), { intro: '1. Only one thing', steps: [] });
    assert.deepEqual(nextQuestSteps({ label: 'Next quest: Unit 1.5 and 2.5' }).steps, []);
});

test('the diary keeps the whole homework; the short label stays short; old cut pages say so', () => {
    const { items } = collectLearnedToday({ assignment: { createdToday: true, text: LONG } });
    assert.ok(items[0].label.length <= 132);
    assert.equal(nextQuestSteps(items[0]).steps.at(-1), 'REVISION Unit 1 (all elabs)! MERRY CHRISTMAS to all of you!');
    assert.match(nextQuestSteps({ label: items[0].label }).steps.at(-1), /…$/);
});

test('homework never stands among the things learned', () => {
    const only = learnedTodayHtml({ items: [{ source: 'homework', label: 'Next quest: Page 4' }], words: [] });
    assert.ok(!only.includes('What we learned today') && only.includes('Our next quest') && only.includes('Page 4'));
    const both = learnedTodayHtml({ items: [{ source: 'quiz', label: 'Present Perfect' }, { source: 'homework', label: 'Next quest: Page 4' }], words: ['cow'] });
    assert.ok(both.indexOf('Present Perfect') < both.indexOf('Our next quest'));
    assert.equal(learnedTodayHtml(null), '');
    assert.equal(learnedTodayHtml({ items: [], words: [] }), '');
});

test('a word card shows a picture only of exactly that word', () => {
    assert.equal(pictureOfWord('cow'), 'cow');
    assert.equal(pictureOfWord('Horses'), 'horse');
    for (const w of ['zebra', 'shark', 'donkey', 'fruit', 'seal', 'have you ever', '']) assert.equal(pictureOfWord(w), '', w);
});

test('an item says what it was, then what about; a teacher\'s own colon is left alone', () => {
    assert.deepEqual(readLearnedItem({ source: 'trial', label: 'Dictation: Animals' }), { about: 'Dictation', text: 'Animals' });
    assert.deepEqual(readLearnedItem({ source: 'teacher', label: 'Verbs: go, went' }), { about: '', text: 'Verbs: go, went' });
    assert.deepEqual(readLearnedItem({ source: 'quiz', label: 'Present Perfect' }), { about: 'Quiz of the Week', text: 'Present Perfect' });
});

test('every source has its own drawing and the text is escaped', () => {
    const srcs = Object.keys(LEARNED_TODAY_SOURCES).map(learnedSignSrc);
    assert.ok(srcs.every((s) => s.startsWith('data:image/svg+xml')));
    assert.equal(new Set(srcs).size, srcs.length);
    const html = learnedTodayHtml({ items: [{ source: 'teacher', label: '<b>x</b>' }, { source: 'homework', label: 'Next quest: <i>' }], words: ['<u>'] });
    assert.ok(!/<b>|<i>|<u>/.test(html));
});
});

// The planner of a diary page's living picture (features/livingPage/director.mjs).
describe('Living page', () => {
const students = ['Maria K.', 'Alex P.', 'Eleni S.', 'Nikos D.', 'Zoe K.'].map((name, i) => ({ id: `s${i}`, name, classId: 'c1' }));
const STORIES = ['The cow and the horse joined our lesson. Maria opened her eyes wide.', 'Alex and Eleni worked together on a big map.', 'We wrote a test in silence.',
    'It was a rainy day, but Nikos sang a song about a bus.', 'We sat at the Hero Campfire and looked at the moon.', 'Zoe turned one and everyone ate cake.', 'We learned the past simple.', ''];
const log = (n, text = STORIES[n % STORIES.length]) => ({ id: `log${n}`, classId: 'c1', date: `${String(1 + (n % 28)).padStart(2, '0')}-12-2026`, title: 'Our day', text, hero: students[n % 5].name });
const file = (name) => fs.existsSync(new URL(`../assets/pages/${name}.webp`, import.meta.url));

test('every plan stands on real pictures, plain numbers and children of the class, and stays small', () => {
    for (const league of ['Pre-Junior', 'Junior A', 'B', 'D']) for (let n = 0; n < 60; n++) {
        const plan = planLivingPage(log(n), { students, league, recent: [] });
        const walk = (v, at) => { assert.notEqual(v, undefined, at); if (typeof v === 'number') assert.ok(Number.isFinite(v), at); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, `${at}.${k}`)); };
        walk(plan, `log${n}`);
        assert.ok(file(`at-${plan.place}`), plan.place);
        plan.things.forEach((t) => assert.ok(file(t.t), t.t));
        plan.cast.forEach((c) => assert.ok(students.some((s) => s.id === c.id)));
        assert.equal(new Set(plan.cast.map((c) => c.id)).size, plan.cast.length, 'nobody is in the picture twice');
        assert.ok(plan.cast.some((c) => c.id === students[n % 5].id), 'the Hero of the Day is in it');
        const played = plan.cast.map((c) => c.as || standInFor(c.id)); assert.equal(new Set(played).size, played.length, 'no two children look the same');
        assert.ok(JSON.stringify(plan).length < 4000);
    }
});

test('the same page always gives the same picture, and "again" another one', () => {
    const one = JSON.stringify(planLivingPage(log(1), { students, league: 'B' }));
    assert.equal(JSON.stringify(planLivingPage(log(1), { students, league: 'B' })), one);
    const others = new Set([1, 2, 3, 4].map((again) => JSON.stringify(planLivingPage(log(1), { students, league: 'B', again }))));
    assert.equal(others.size, 4); assert.ok(!others.has(one));
});

test('a class does not see the same place and camera two lessons running', () => {
    const recent = []; let same = 0;
    for (let n = 0; n < 40; n++) {
        const plan = planLivingPage(log(n), { students, league: 'B', recent: recent.slice(-3) }); const last = recent.at(-1);
        if (last && last.place === plan.place && last.shot === plan.shot) same += 1;
        recent.push(plan);
    }
    assert.equal(same, 0);
    assert.ok(new Set(recent.map((p) => p.shot)).size >= 5);
});

test('what the page says is in the picture', () => {
    const { things } = planLivingPage(log(0), { students, league: 'Junior A' });
    assert.ok(things.some((t) => t.t === 'cow') && things.some((t) => t.t === 'horse'));
});
});
