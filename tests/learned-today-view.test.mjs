import test from 'node:test';
import assert from 'node:assert/strict';
import { collectLearnedToday, LEARNED_TODAY_SOURCES, nextQuestSteps } from '../features/learnedTodayCore.mjs';
import { learnedSignSrc, learnedTodayHtml, pictureOfWord, readLearnedItem } from '../features/learnedTodayView.mjs';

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
