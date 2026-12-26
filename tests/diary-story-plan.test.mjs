import test from 'node:test';
import assert from 'node:assert/strict';
import { countWords, DIARY_READING, dropForbiddenSentences, pickShape, planDiaryStory, rankDiaryMoments, splitSentences, trimToSentences } from '../features/diaryStoryPlan.mjs';
import { buildAdventureLogContext, buildChroniclerPrompts, parseChroniclerDiary, requiredAdventureSections, diaryPlan } from '../features/adventureLogContextCore.mjs';
import { QUEST_LEAGUE_DEFINITIONS } from '../constants.js';

const some = (...items) => ({ items: items.length ? items : [{ title: 'x' }] });
const year = '2026-2027';
const row = (extra) => ({ classId: 'c', schoolYearKey: year, date: '02-10-2026', ...extra });
const lesson = (questLevel, extra = {}) => buildAdventureLogContext({ classData: { id: 'c', name: 'Lanterns', questLevel, ...extra.classData }, date: '02-10-2026', schoolYearKey: year, hero: 'Anna', students: [row({ id: 'a', name: 'Anna' }), row({ id: 'b', name: 'Ben' })], ...extra, ...(extra.classData ? { classData: { id: 'c', questLevel, ...extra.classData } } : {}) });

test('the rarest and most human moment leads; everyday facts are woven in; homework closes', () => {
    const sections = { homework: some(), virtues: some({ virtue: 'Focus', heroes: [{ hero: 'Ben' }] }), quiz: some(), market: some(), realmArrival: some() };
    assert.deepEqual(rankDiaryMoments(sections).map((m) => m.key), ['realmArrival', 'quiz', 'virtues', 'homework', 'market']);
    const plan = planDiaryStory({ league: 'B', sections }, Object.keys(sections));
    assert.equal(plan.lead, 'realmArrival'); assert.deepEqual(plan.weave, ['quiz', 'virtues', 'market']); assert.equal(plan.close, 'homework'); assert.deepEqual(plan.also, []);
    const seen = { ...sections, virtues: some({ virtue: 'Teamwork', heroes: [{ hero: 'Ben', observedAction: 'Helped a friend find the page' }] }) };
    assert.equal(rankDiaryMoments(seen)[1].key, 'virtues');
    assert.equal(rankDiaryMoments({ bounties: some({ status: 'posted today' }), wheel: some() })[0].key, 'wheel');
    assert.equal(rankDiaryMoments({ bounties: some({ status: 'won today' }), wheel: some() })[0].key, 'bounties');
});

test('a very busy day never asks a small child for more than two facts beside the story', () => {
    const sections = Object.fromEntries(['quiz', 'calendar', 'wheel', 'bounties', 'stories', 'virtues', 'market', 'homework', 'training'].map((k) => [k, some()]));
    const little = planDiaryStory({ league: 'Pre-Junior', sections }, Object.keys(sections));
    const big = planDiaryStory({ league: 'D', sections }, Object.keys(sections));
    assert.equal(little.must.length, 4); assert.equal(big.must.length, 7);
    for (const plan of [little, big]) assert.deepEqual([...plan.must, ...plan.also].sort(), Object.keys(sections).sort());
    assert.ok(little.words[1] <= 50 && big.words[1] <= 92);
});

test('every league has its own length, and longer never comes before older', () => {
    let before = 0;
    for (const { name } of QUEST_LEAGUE_DEFINITIONS) {
        const reading = DIARY_READING[name];
        assert.ok(reading, name);
        assert.ok(reading.words[0][1] <= reading.words[1][1] && reading.words[1][1] <= reading.words[2][1]);
        assert.ok(reading.words[2][1] > before && reading.words[2][1] <= 92, name);
        before = reading.words[2][1];
    }
});

test('two lessons in a row never open the same way, and an opening needs its facts', () => {
    const empty = {};
    for (let i = 0; i < 20; i++) { const [a, b] = [pickShape(empty, i).id, pickShape(empty, i + 1).id]; assert.ok(a !== b, `${i} ${a}`); }
    assert.ok(!Array.from({ length: 14 }, (_, i) => pickShape(empty, i).id).includes('word'));
    const full = { learning: some({ words: ['river'] }), virtues: some({ virtue: 'Focus', heroes: [{ hero: 'Ben', observedAction: 'x' }] }) };
    const ids = Array.from({ length: 8 }, (_, i) => pickShape(full, i).id);
    assert.equal(new Set(ids.slice(0, 7)).size, 7);
    for (let i = 1; i < ids.length; i++) assert.notEqual(ids[i], ids[i - 1]);
});

test('trimming keeps whole sentences and never ends in the middle of a thought', () => {
    const text = 'We read with Mrs. Fox on p. 12. "Is it a river?" asked Ben. It was 3.5 metres long. Then the answer was cut in the mid';
    assert.equal(splitSentences(text).length, 4);
    assert.equal(trimToSentences(text, 100), 'We read with Mrs. Fox on p. 12. "Is it a river?" asked Ben. It was 3.5 metres long.');
    assert.equal(trimToSentences(text, 15), 'We read with Mrs. Fox on p. 12. "Is it a river?" asked Ben.');
    assert.equal(trimToSentences(text, 3), '');
    assert.equal(countWords("We're on p. 12, aren't we?"), 6);
});

test('results never pass, and the youngest pages carry no figures', () => {
    assert.equal(dropForbiddenSentences('We wrote a test. Ben got 95%. Anna had 18 out of 20. We smiled.'), 'We wrote a test. We smiled.');
    assert.equal(dropForbiddenSentences('We played. We won five stars. We sang 3 songs. Bye!', true), 'We played. Bye!');
    assert.equal(dropForbiddenSentences('Focus gave us 6 stars.'), 'Focus gave us 6 stars.');
    const context = lesson('Pre-Junior', { awards: [row({ studentId: 'a', reason: 'focus', stars: 2 })] });
    const answer = { title: 'We play', paragraph: 'We played a big game with our friends. We looked and we looked. Anna won 5 stars today. Anna is our hero! We like our class. We can play again.', highlights: ['Our game', 'Anna is hero', '5 stars'], keywords: ['play', 'game', 'hero'], coveredSections: diaryPlan(context).must };
    const page = parseChroniclerDiary(JSON.stringify(answer), context);
    assert.doesNotMatch(page.entry + page.highlights.join(), /\d/);
    assert.equal(page.brokeRule, true);
});

test('Starfall is told without a name or a result, and training games are told by their name', () => {
    const context = lesson('B', { awards: [
        row({ studentId: 'a', reason: 'scholar_s_bonus', stars: 1, note: 'Awarded for exceptional performance on a test.' }),
        row({ studentId: 'b', reason: 'focus', stars: 0.5, trainingMilestone: 'hoard_c_2026-10-02_2' }),
        row({ studentId: 'b', reason: 'quiz_of_the_week', stars: 1, note: 'Quiz of the Week: top of the show (1st)' })
    ] });
    assert.deepEqual(context.sections.starfall.items, [{ moment: 'Starfall' }]);
    assert.equal(context.sections.training.items[0].game, 'The Vanishing Hoard');
    assert.doesNotMatch(JSON.stringify(context), /exceptional|performance|top of the show|1st/);
    assert.doesNotMatch(JSON.stringify(context.sections.starfall) + JSON.stringify(context.sections.training), /Anna|Ben/);
});

test('the prompt stays inside its limits for every league and still carries every rule', () => {
    for (const { name, aiAudience } of QUEST_LEAGUE_DEFINITIONS) {
        const context = { ...lesson(name), audience: aiAudience };
        const { systemPrompt, userPrompt } = buildChroniclerPrompts(context);
        assert.ok(systemPrompt.length < 8000 && userPrompt.length < 8000, `${name} ${systemPrompt.length}`);
        for (const rule of [/ONE short paragraph/, /never mention marks, results/, /fair rotation/, /quote private notes/, /only if campfire is in "today"/, /did not happen today/, /under 400 output tokens/]) assert.match(systemPrompt, rule);
        assert.ok(requiredAdventureSections(context).length === 0);
    }
});

test('grade in title fails closed; exactly assigned page numbers survive in junior homework; removed claims lose coverage', () => {
    const context = lesson('Pre-Junior', { assignments: [row({createdAt:new Date(2026,9,2),text:'Read page 12'})] });
    const answer = { title:'Our English lesson', paragraph:'We read with our friends. We like our book and we play together. For Monday we will read page 12.', highlights:['Our reading','Our friends','Next lesson'], keywords:['read','book','lesson'], coveredSections:diaryPlan(context).must };
    assert.deepEqual(diaryPlan(context).must, ['homework']);
    assert.equal(parseChroniclerDiary(JSON.stringify({...answer,title:'Maria 10/10'}),context),null);
    const good = parseChroniclerDiary(JSON.stringify(answer),context);
    assert.match(good.entry,/page 12/);
    assert.deepEqual(good.coveredSections,['homework']);
    const wrong = parseChroniclerDiary(JSON.stringify({...answer,paragraph:'We read with our good friends. We like our book and we play together. We were glad to be here. For Monday we will read page 99.'}),context);
    assert.ok(wrong.brokeRule);
    assert.doesNotMatch(wrong.entry,/99/);
    assert.deepEqual(wrong.coveredSections,[]);
    const older = lesson('C', {});
    assert.equal(parseChroniclerDiary(JSON.stringify({...answer,title:'Maria 10/10',paragraph:'We worked with our friends and practised our English together. We liked our book and several of us read the story aloud together. We look forward to another lesson.',coveredSections:diaryPlan(older).must}),older),null);
});
