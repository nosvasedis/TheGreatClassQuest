import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCampfireScript, sanitizeCampfireScript, shouldKindleCampfire, campfireSessionId, mergeSessionProgress } from '../features/heroCampfireCore.mjs';
test('kindling only happens in a visible, enabled active lesson near its end', () => {
    const base = { remainingMinutes: 14, elapsedMinutes: 46, lessonMinutes: 60 };
    assert.equal(shouldKindleCampfire(base), true);
    for (const extra of [{ visible: false }, { enabled: false }, { existing: true }, { remainingMinutes: -1 }, { remainingMinutes: NaN }]) assert.equal(shouldKindleCampfire({ ...base, ...extra }), false);
    assert.equal(shouldKindleCampfire({ remainingMinutes: 25, elapsedMinutes: 35, lessonMinutes: 60, stars: 1 }), true);
    assert.equal(shouldKindleCampfire({ remainingMinutes: 25, elapsedMinutes: 35, lessonMinutes: 60, stars: 0 }), false);
});
test('each band has a complete offline script; early years have no public names', () => {
    for (const league of ['Pre-Junior', 'Junior A', 'A', 'C', 'D']) {
        const script = buildCampfireScript({ league, date: '2026-09-27', presentIds: ['a','b','c','d','e'], random: () => 0,
            words: ['cat','cat', ...Array.from({ length: 20 }, (_, i) => 'word' + String.fromCharCode(97 + i))] });
        assert.equal(script.words.length, { 'Pre-Junior': 4, 'Junior A': 5 }[league] || 6);
        assert.equal(new Set(script.words.map(w => w.toLowerCase())).size, script.words.length);
        assert.ok(script.question && script.closingLine && script.fireTale && script.tomorrowSpark);
        assert.equal(script.circle.length, league === 'Pre-Junior' ? 0 : 4);
        assert.equal(new Set(script.circle).size, script.circle.length);
    }
});
test('partial AI JSON never overwrites verified words or roster; bad fields fall back', () => {
    const base = buildCampfireScript({ league: 'A', words: ['practice'], presentIds: ['one'] });
    const got = sanitizeCampfireScript({ question: '<b>What helped today?</b>', followUp: 5, words: ['invented'], circle: ['other'], starters: [null, 'I noticed…'] }, base);
    assert.equal(got.question, 'What helped today?'); assert.equal(got.followUp, base.followUp);
    assert.deepEqual(got.words, ['practice']); assert.deepEqual(got.circle, ['one']);
    assert.deepEqual(got.starters, ['I noticed…']);
    assert.deepEqual(sanitizeCampfireScript(null, base), base);
});
test('relight and racing retries preserve completion and union receipts', () => {
    const current = { status: 'completed', checkedInIds: ['a'], keptOathIds: ['o'] };
    const result = mergeSessionProgress(current, { status: 'lit', checkedInIds: ['a','b'], keptOathIds: ['o'] });
    assert.equal(result.status, 'completed'); assert.deepEqual(result.checkedInIds, ['a','b']); assert.deepEqual(result.keptOathIds, ['o']);
    assert.equal(campfireSessionId('abc', '2026-09-27'), 'abc_2026-09-27');
    assert.throws(() => campfireSessionId('abc', '27-09-2026'));
});

import { pickReflectionQuestion, rememberQuestion, questionKey, buildTomorrowSpark, stripUndefined, kindlingSparkCount, RECENT_QUESTION_MEMORY } from '../features/heroCampfireCore.mjs';
import { BY_LEAGUE, BY_MOMENT } from '../features/campfire/questionBank.mjs';

test('Firestore payloads never contain undefined, and the kindling spark count is bounded', () => {
    const cleaned = stripUndefined({ a: 1, b: undefined, c: { d: undefined, e: [1, undefined, { f: undefined }] } });
    assert.deepEqual(cleaned, { a: 1, c: { e: [1, {}] } });
    assert.equal(kindlingSparkCount(0), 6); assert.equal(kindlingSparkCount(12), 12); assert.equal(kindlingSparkCount(500), 30);
});
test('campfire words are real vocabulary in priority order, and AI can only choose among them', async () => {
    const { curateCampfireWords, keepOnlyKnownWords } = await import('../features/heroCampfireCore.mjs');
    const words = curateCampfireWords([['bakery', 'Market', 'p.42', 'unit 4'], ['market', 'read the text carefully please', 'the', 'baker'], ['x']], 'mid');
    assert.deepEqual(words, ['bakery', 'Market', 'baker']);
    assert.deepEqual(keepOnlyKnownWords(['baker', 'dragon', 'BAKERY', 'market'], words), ['baker', 'bakery', 'Market']);
    assert.deepEqual(keepOnlyKnownWords(['dragon'], words), words);
});


import { oppositeOf, campfireWordHint } from '../features/heroCampfireCore.mjs';
test('Opposite? is only offered for words with a classroom antonym; AI never invents one', () => {
    assert.equal(oppositeOf('hot'), 'cold');
    assert.equal(oppositeOf('Cold'), 'hot');
    assert.equal(oppositeOf('discover'), '');
    assert.equal(oppositeOf('together'), '');
    assert.equal(oppositeOf('courage'), '');
    assert.deepEqual(campfireWordHint('discover', 'mid', 3), ['💬', 'Sentence']);
    assert.deepEqual(campfireWordHint('hot', 'mid', 0), ['🔁', 'Opposite?']);
    assert.deepEqual(campfireWordHint('hot', 'early', 0), ['🗣️', 'Say it']);
    assert.deepEqual(campfireWordHint('curious', 'junior', 1), ['🎭', 'Act it']);
});





test('word pictures and examples stay on the verified list and concrete nouns', async () => {
    const { isDepictableCampfireWord, buildWordEmbellishments, mergeWordEmbellishments, sanitizeCampfireScript, buildCampfireScript } = await import('../features/heroCampfireCore.mjs');
    assert.equal(isDepictableCampfireWord('lion'), true);
    assert.equal(isDepictableCampfireWord('family', 'n'), true);
    assert.equal(isDepictableCampfireWord('discover'), false);
    assert.equal(isDepictableCampfireWord('together'), false);
    assert.equal(isDepictableCampfireWord('oracy', 'n'), false);
    assert.equal(isDepictableCampfireWord('happy', 'adj'), false);
    const atlas = buildWordEmbellishments(['family', 'discover'], [{ w: 'family', pos: 'n', example: 'We are five people in my family.' }, { w: 'discover', pos: 'v', example: 'I discover a cave.' }]);
    assert.equal(atlas.find(e => e.word === 'family').example, 'We are five people in my family.');
    assert.equal(atlas.find(e => e.word === 'family').depict, true);
    assert.ok(!atlas.find(e => e.word === 'discover')?.depict);
    const merged = mergeWordEmbellishments(atlas, [{ word: 'dragon', example: 'A dragon flies.' }, { word: 'family', example: 'Invented.' }, { word: 'lion', example: 'A lion sleeps in the sun.' }], ['family', 'lion']);
    assert.ok(!merged.some(e => e.word === 'dragon'));
    assert.equal(merged.find(e => e.word === 'family').example, 'We are five people in my family.');
    assert.equal(merged.find(e => e.word === 'lion').example, 'A lion sleeps in the sun.');
    const base = buildCampfireScript({ league: 'A', words: [{ w: 'lion', pos: 'n', example: 'A lion lives in the wild.' }] });
    const polished = sanitizeCampfireScript({ question: 'Which word will you keep: lion?', words: ['lion', 'dragon'], embellishments: [{ word: 'lion', example: 'Look at the lion.' }] }, base);
    assert.deepEqual(polished.words, ['lion']);
    assert.equal(polished.embellishments.find(e => e.word === 'lion').example, 'A lion lives in the wild.');
});

test('the question comes from what the class really did, then from its league', () => {
    const trial = pickReflectionQuestion({ league: 'A', kinds: ['trial', 'words'], words: ['wolf'], seed: 'x' });
    assert.equal(trial.kind, 'trial');
    const words = pickReflectionQuestion({ league: 'A', kinds: ['words'], words: ['aunt', 'brother'], seed: 'x' });
    assert.equal(words.kind, 'words');
    assert.equal(pickReflectionQuestion({ league: 'A', kinds: ['words'], words: [], seed: 'x' }).kind, 'league', 'no words: no question about words');
    assert.equal(pickReflectionQuestion({ league: 'D', seed: 'x' }).kind, 'league', 'an evening with nothing recorded still has a question');
});
test('a question heard lately waits until the others have had a turn', () => {
    let recent = [];
    const seen = new Set();
    for (let lesson = 0; lesson < 8; lesson++) {
        const q = pickReflectionQuestion({ league: 'B', recentKeys: recent, seed: 'day' });
        assert.ok(!seen.has(q.key), 'repeated too early: ' + q.question);
        seen.add(q.key); recent = rememberQuestion(recent, q.key);
    }
    assert.equal(rememberQuestion(Array.from({ length: 20 }, (_, i) => 'k' + i), 'new').length, RECENT_QUESTION_MEMORY);
    assert.equal(questionKey(' What  helped? '), questionKey('What helped?'));
});
test('every question in the banks fills its slots, fits the saved shape and never mentions a book or a page', () => {
    const leagues = { early: 'Pre-Junior', junior: 'Junior A', mid: 'A', upper: 'D' };
    for (const [league, entries] of Object.entries(BY_LEAGUE)) assert.ok(entries.length >= 8, league);
    for (const kind of Object.keys(BY_MOMENT)) for (const [band, league] of Object.entries(leagues)) {
        const size = (BY_MOMENT[kind][band] || []).length;
        // Pre-Junior writes no trials and plays no quiz: those evenings use its own league's questions.
        assert.ok(size > 0 || band === 'early', `${kind} ${band}`);
        for (let n = 0; n < size * 3; n++) {
            const q = pickReflectionQuestion({ league, kinds: [kind], words: ['wave', 'shell'], seed: 's' + n });
            const all = [q.question, q.followUp, ...q.starters].join(' ');
            assert.ok(q.question.length > 5 && q.question.length <= 220 && !/[{}]/.test(all), all);
            assert.ok(q.starters.length <= 3 && !/\b(unit|page|coursebook|homework)\b/i.test(all), all);
        }
    }
    for (const band of Object.keys(leagues)) assert.ok(buildTomorrowSpark({ band, seed: 'x' }).length > 10);
});
