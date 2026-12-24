import test from 'node:test';
import assert from 'node:assert/strict';
import { LEAGUE_SHELVES, leagueWordTopics, leagueGrammar, leagueGrammarIds, findBankWord, wordsForTopics } from '../features/leagueTopics/index.mjs';
import { FORGE_PATTERNS } from '../features/grammarForge/index.mjs';

test('every league has word topics to tap, with a meaning for every word and an example from Junior A up', () => {
    assert.equal(LEAGUE_SHELVES.length, 7);
    for (const { id } of LEAGUE_SHELVES) {
        const topics = leagueWordTopics(id);
        assert.ok(topics.length >= 8, id);
        assert.equal(new Set(topics.map((t) => t.id)).size, topics.length);
        const words = topics.flatMap((t) => t.words);
        assert.equal(new Set(words.map((w) => w.w.toLowerCase())).size, words.length, id + ': a word appears twice');
        for (const topic of topics) {
            assert.ok(topic.icon && topic.label && topic.words.length >= 8, `${id} ${topic.id}`);
            for (const w of topic.words) assert.ok(w.gr && (id === 'prejunior' || w.example), `${id}: ${w.w}`);
        }
    }
});

test('grammar to tap is grammar the Forge knows; a league can go back, never ahead', () => {
    const known = new Set(FORGE_PATTERNS.map((p) => p.id));
    for (const { id } of LEAGUE_SHELVES) for (const g of leagueGrammarIds(id)) assert.ok(known.has(g), `${id}: ${g}`);
    assert.deepEqual(leagueGrammarIds('Pre-Junior'), []);
    const a = leagueGrammar('A');
    assert.ok(a.fresh.length && a.earlier.length);
    assert.ok(!leagueGrammarIds('Junior A').includes('passive'));
});

test('words are found by topic, and a known word brings its meaning', () => {
    const [first] = leagueWordTopics('B');
    assert.equal(wordsForTopics('B', [first.id]).length, first.words.length);
    assert.equal(findBankWord(first.words[0].w.toUpperCase(), 'B').gr, first.words[0].gr);
    assert.equal(findBankWord('zzzz', 'B'), null);
});
