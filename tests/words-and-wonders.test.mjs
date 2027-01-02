import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { classGrammar, wordsTheClassMet } from '../features/classWords.mjs';
import { EARLY_CHUNKS, FORGE_PATTERNS, forgeAnchors, forgeBand, forgeChoices, forgeCount, forgeRiddles, forgeShowdownItems, patternsForGrammar } from '../features/grammarForge/index.mjs';
import { getClassroomPhrase, getDialogicPrompts, getGrammarNugget, getLeagueBand, getMinimalPair, getSentenceStarters, getThinkPairShareQuestion, scrambleWord, STRUCTURE_HINTS } from '../features/languageScaffolds.mjs';
import { findBankWord, LEAGUE_SHELVES, leagueGrammar, leagueGrammarIds, leagueWordTopics } from '../features/leagueTopics/index.mjs';
import { withGrammarCards } from '../features/questRemote/showdownDeck.mjs';
import { buildQuizGenerationUserPrompt } from '../features/quizCurriculumCore.mjs';
import { onThisDay, pickWonder, WONDER_KINDS, wonderBand, wonderCount, wonderShelf } from '../features/wonderLibrary/index.mjs';
import { ON_THIS_DAY } from '../features/wonderLibrary/onThisDay.mjs';
import { buildDailyQuoteUserPrompt, cleanGeneratedQuote, CURATED_DAILY_QUOTES, DAILY_QUOTE_IMAGES, DAILY_QUOTE_THEMES, DAILY_QUOTE_VOICES, getCuratedDailyQuote, getDailyQuoteRecipe, isCuratedDailyQuote, isTooSimilarQuote, isUsableQuote } from '../utils/dailyQuote.mjs';

describe('League topics', () => {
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
    assert.equal(findBankWord(first.words[0].w.toUpperCase(), 'B').gr, first.words[0].gr);
    assert.equal(findBankWord('zzzz', 'B'), null);
});
});

describe('Class words', () => {
const quiz = (words, date, extra = {}) => ({ status: 'completed', date, curriculum: { type: 'mix', lessonFocus: { words, grammarIds: ['past_simple'] } }, ...extra });

test('words met: story, played quizzes and diary, newest first and never twice', () => {
    const met = wordsTheClassMet({
        story: [{ word: 'Lantern', date: '2026-12-15' }],
        quizzes: [quiz(['wolf', 'lantern'], '2026-12-10'), quiz(['secret'], '2026-12-14', { status: 'ready' })],
        logs: [{ date: '2026-12-16', words: ['brave'] }]
    }, { league: 'A' });
    assert.deepEqual(met.map((w) => w.w), ['brave', 'Lantern', 'wolf']);
    assert.equal(met[1].from, 'story');
});

test('a quiz waiting to be played is never given away, and sentences are not words', () => {
    const met = wordsTheClassMet({ quizzes: [quiz(['tiger'], '2026-12-14', { status: 'review' })], logs: [{ words: ['p. 42', 'we read about the long journey home', 'river'] }] });
    assert.deepEqual(met.map((w) => w.w), ['river']);
});

test('grammar: the last quizzes first, the league always there, nothing written for Pre-Junior', () => {
    const g = classGrammar('A', [quiz([], '2026-12-10')]);
    assert.ok(g.recent.includes('past_simple') && g.covered.length > 3);
    assert.deepEqual(classGrammar('A', []).recent, []);
    assert.deepEqual(classGrammar('Pre-Junior', [quiz([], '')]), { recent: [], covered: [] });
});

test('old quizzes made from a book plan still give their words', () => {
    const old = { status: 'completed', date: '2026-11-01', curriculum: { type: 'vocabulary', lessonFocus: { source: 'book-atlas', units: [{ unit: 4 }], words: ['friend', 'share'] } } };
    assert.deepEqual(wordsTheClassMet({ quizzes: [old] }).map((w) => w.w), ['friend', 'share']);
});
});

describe('Grammar forge', () => {
const ids = (line) => patternsForGrammar(line).map((p) => p.id);

test('leagues map to the four bands', () => {
    assert.equal(forgeBand('Pre-Junior'), 'e');
    assert.equal(forgeBand('Junior B'), 'j');
    assert.equal(forgeBand('A'), 'm');
    assert.equal(forgeBand('D'), 'u');
});

test('patterns are well formed: right answer first and unique, bands valid', () => {
    const seen = new Set();
    for (const p of FORGE_PATTERNS) {
        assert.ok(!seen.has(p.id), `duplicate ${p.id}`);
        seen.add(p.id);
        assert.match(p.bands, /^[jmu]+$/, p.id);
        assert.ok(p.rule && p.examples.length >= 2, p.id);
        assert.ok(p.choose.length >= 4 && p.fix.length >= 2 && p.say.length >= 1, p.id);
        for (const [bands, q, opts, why] of p.choose) {
            assert.match(bands, /^[jmu]+$/, `${p.id}: ${q}`);
            assert.ok(q.includes('___'), `${p.id}: no gap in "${q}"`);
            assert.ok(opts.length >= 3 && new Set(opts).size === opts.length, `${p.id}: options ${opts}`);
            assert.ok(why, `${p.id}: ${q}`);
            for (const b of bands) assert.ok(p.bands.includes(b), `${p.id}: row band ${b} outside the pattern`);
        }
        for (const [bands, wrong, right] of p.fix) {
            assert.match(bands, /^[jmu]+$/);
            assert.notEqual(wrong, right, `${p.id}: ${wrong}`);
        }
        // every band the pattern claims has its own choice items
        for (const b of p.bands) assert.ok(p.choose.some((r) => r[0].includes(b)), `${p.id} has no ${b} choices`);
    }
    assert.ok(EARLY_CHUNKS.length >= 12);
});

test('grammar written in plain words finds its patterns', () => {
    assert.deepEqual(ids('past simple of be'), ['past_be']);
    assert.deepEqual(ids('Passive (Past Simple)'), ['passive']);
    assert.deepEqual(ids('Present Continuous (future meaning)'), ['future']);
    assert.deepEqual(ids('be/get used to'), ['used_to']);
    assert.ok(ids('Relative pronouns: who / that / which / whose').includes('relatives'));
    assert.ok(!ids('Relative pronouns: who / that / which / whose').includes('possessives'));
    assert.deepEqual(ids('Have you got ...? Yes, I have. / No, I haven\'t.'), ['have_got']);
    for (const league of ['Junior A', 'Junior B', 'A', 'B', 'C', 'D']) for (const id of leagueGrammarIds(league)) assert.deepEqual(ids(id), [id], `${league}: ${id}`);
});

test('Junior items never reach for older grammar; Pre-Junior only speaks', () => {
    const pastSimple = patternsForGrammar('past simple');
    const junior = forgeChoices(pastSimple, 'j');
    assert.ok(junior.length >= 4);
    assert.ok(junior.every((c) => FORGE_PATTERNS.find((p) => p.id === c.pattern).choose.some((r) => r[1] === c.q && r[0].includes('j'))));
    assert.deepEqual(forgeChoices(patternsForGrammar('passive'), 'j'), []);
    const early = forgeRiddles(['present simple'], 'e');
    assert.equal(early.length, EARLY_CHUNKS.length);
    assert.deepEqual(forgeShowdownItems(['present simple'], 'e'), []);
});

test('wheel riddles show the options and keep the right answer', () => {
    const riddles = forgeRiddles(['comparatives and superlatives'], 'm', { rng: () => 0.3 });
    const choice = riddles.find((r) => r.q.startsWith('An elephant'));
    assert.match(choice.q, /\(.+ \/ .+ \/ .+\)$/);
    assert.equal(choice.a, 'bigger');
    assert.ok(riddles.some((r) => r.q.startsWith('Say it right:')));
});

test('showdown grammar cards take turns between patterns and fit between word cards', () => {
    const items = forgeShowdownItems(['present simple; present continuous'], 'm', { max: 6, rng: () => 0.5 });
    assert.equal(items.length, 6);
    assert.ok(new Set(items.slice(0, 2).map((i) => i.pattern)).size === 2);
    items.forEach((i) => { assert.equal(i.correct, 0); assert.equal(i.tag, 'grammar'); assert.match(i.src, /^Grammar · /); });
    const words = Array.from({ length: 9 }, (_, i) => ({ q: `w${i}`, opts: ['a', 'b'], correct: 0, tag: 'words' }));
    const deck = withGrammarCards(words, items, { rng: () => 0.5 });
    assert.equal(deck[3].tag, 'grammar');
    assert.equal(deck.filter((c) => c.tag === 'grammar').length, 3);
    const card = deck[3];
    assert.ok(card.opts[card.correct]);
});

test('quiz anchors reach the prompt; vocabulary quizzes leave them out', () => {
    const anchors = forgeAnchors(['present simple'], 'j');
    assert.ok(anchors.rules.length && anchors.examples.length && anchors.slips.length);
    assert.ok(anchors.wrong.includes('He play football.'));
    const curriculum = { type: 'grammar', categories: ['grammar'], keywords: 'present simple' };
    const prompt = buildQuizGenerationUserPrompt({ curriculum, anchors, band: 'junior' });
    assert.match(prompt, /Model sentences at the right level/);
    assert.match(prompt, /Greek-speaking learners/);
    const vocab = buildQuizGenerationUserPrompt({ curriculum: { ...curriculum, type: 'vocabulary' }, anchors });
    assert.doesNotMatch(vocab, /Model sentences/);
    assert.deepEqual(forgeAnchors(['present simple'], 'e').rules, []);
});

test('the Forge is big enough to be worth it', () => {
    assert.ok(forgeCount() > 450, String(forgeCount()));
});
});

describe('Wonder library', () => {
const BANDS = ['e', 'j', 'm', 'u'];

test('leagues map to the four bands', () => {
    assert.equal(wonderBand('Pre-Junior'), 'e');
    assert.equal(wonderBand('Junior A'), 'j');
    assert.equal(wonderBand('Junior B'), 'j');
    assert.equal(wonderBand('A'), 'm');
    assert.equal(wonderBand('B'), 'm');
    assert.equal(wonderBand('C'), 'u');
    assert.equal(wonderBand('D'), 'u');
    assert.equal(wonderBand(null), 'm');
});

test('every card kind has something for every band', () => {
    for (const kind of WONDER_KINDS) {
        for (const band of BANDS) assert.ok(wonderShelf(kind, band).length > 0, `${kind}/${band}`);
    }
});

test('rows are well formed and bands are valid', () => {
    for (const kind of WONDER_KINDS) {
        for (const row of wonderShelf(kind, 'e').concat(wonderShelf(kind, 'u'), wonderShelf(kind, 'j'), wonderShelf(kind, 'm'))) {
            assert.match(row.bands, /^[ejmu]+$/, kind);
            const text = JSON.stringify(row);
            assert.ok(!/undefined|null/.test(text), `${kind}: ${text}`);
            assert.ok(!/<|>/.test(text), `${kind} has markup: ${text}`);
        }
    }
});

test('Pre-Junior gets its own words, not the older ones', () => {
    const words = wonderShelf('word', 'e').map((w) => w.word);
    assert.ok(words.includes('apple'));
    assert.ok(!words.includes('glimmer') && !words.includes('persevere'));
});

test('picking skips recent items while fresh ones remain', () => {
    const all = wonderShelf('riddle', 'j');
    const recent = all.slice(0, all.length - 1).map((r) => r.id);
    const pick = pickWonder('riddle', 'j', { recent });
    assert.equal(pick.id, all[all.length - 1].id);
    assert.ok(pickWonder('riddle', 'j', { recent: all.map((r) => r.id) }));
});

test('on this day only returns the day’s own events', () => {
    const moon = onThisDay('2027-07-20', { side: 'science', band: 'u' });
    assert.ok(moon.some((e) => e.year === 1969 && /Apollo 11/.test(e.text)));
    assert.ok(onThisDay('2027-07-20', { side: 'science', band: 'e' }).every((e) => !/Apollo/.test(e.text)));
    const ohi = onThisDay('2026-10-28', { side: 'history', band: 'j' });
    assert.ok(ohi.some((e) => e.tag === 'greece'));
    assert.ok(onThisDay('2026-10-28', { side: 'science' }).every((e) => ['science', 'space', 'nature'].includes(e.tag)));
});

test('calendar dates are real days and texts are present', () => {
    for (const [d, year, icon, tag, kid, full] of ON_THIS_DAY) {
        const [m, day] = d.split('-').map(Number);
        const date = new Date(2024, m - 1, day);
        assert.equal(date.getDate(), day, d);
        assert.ok(year === 0 || (year > 1000 && year < 2030), `${d} ${year}`);
        assert.ok(icon && tag && kid && full, d);
    }
});

test('the library is big enough to be worth it', () => {
    assert.ok(wonderCount() > 800, String(wonderCount()));
});
});

describe('Language scaffolds', () => {
const LEAGUES = ['Pre-Junior', 'Junior A', 'Junior B', 'A', 'B', 'C', 'D'];

test('every Quest League maps to a band and has structure hints', () => {
    for (const league of LEAGUES) {
        assert.ok(['early', 'junior', 'mid', 'upper'].includes(getLeagueBand(league)), league);
        assert.ok(STRUCTURE_HINTS[league]?.length >= 2, `${league} has hints`);
        assert.ok(getSentenceStarters(league).length >= 6, `${league} has starters`);
        for (const hint of STRUCTURE_HINTS[league]) {
            assert.ok(hint.label && hint.pattern && hint.example, `${league} hint is complete`);
        }
    }
    assert.equal(getLeagueBand('Unknown'), 'mid');
});

test('dialogic prompts come in three kinds and fill the Word of the Day', () => {
    const prompts = getDialogicPrompts('B', { word: 'luminous', random: () => 0.1 });
    assert.equal(prompts.length, 3);
    assert.equal(prompts[0].type, 'recall');
    assert.equal(prompts[2].type, 'completion');
    assert.ok(prompts.every((prompt) => prompt.text && prompt.icon && !prompt.text.includes('{word}')));
    assert.ok(prompts.some((prompt) => prompt.text.includes('"luminous"')));
});

test('projector language banks answer for each band', () => {
    assert.equal(getMinimalPair('Pre-Junior'), null, 'youngest classes get no minimal-pair card');
    for (const league of ['Junior B', 'A', 'C', 'D']) {
        assert.ok(getMinimalPair(league)?.a);
    }
    for (const league of LEAGUES) {
        assert.ok(getGrammarNugget(league)?.title);
        assert.ok(getClassroomPhrase(league));
        assert.ok(getThinkPairShareQuestion(league));
    }
});

test('scrambleWord never returns the original word', () => {
    for (const word of ['brave', 'luminous', 'cat', 'moon']) {
        const scrambled = scrambleWord(word);
        assert.notEqual(scrambled, word.toUpperCase());
        assert.deepEqual([...scrambled].sort(), [...word.toUpperCase()].sort());
    }
});
});

describe('Daily quote', () => {
const dayKey = (offset) => {
    const d = new Date(Date.UTC(2026, 8, 1 + offset));
    return d.toISOString().slice(0, 10);
};

test('consecutive days never share a theme, voice, image or curated line', () => {
    for (let i = 0; i < 120; i += 1) {
        const a = getDailyQuoteRecipe(dayKey(i));
        const b = getDailyQuoteRecipe(dayKey(i + 1));
        assert.notEqual(a.theme, b.theme);
        assert.notEqual(a.voice, b.voice);
        assert.notEqual(a.image, b.image);
        assert.notEqual(getCuratedDailyQuote(dayKey(i)), getCuratedDailyQuote(dayKey(i + 1)));
    }
});

test('each list is fully visited before any entry repeats', () => {
    const cycle = (list, pick) => new Set(list.map((_, i) => pick(dayKey(i)))).size;
    assert.equal(cycle(DAILY_QUOTE_THEMES, (k) => getDailyQuoteRecipe(k).theme), DAILY_QUOTE_THEMES.length);
    assert.equal(cycle(DAILY_QUOTE_VOICES, (k) => getDailyQuoteRecipe(k).voice), DAILY_QUOTE_VOICES.length);
    assert.equal(cycle(DAILY_QUOTE_IMAGES, (k) => getDailyQuoteRecipe(k).image), DAILY_QUOTE_IMAGES.length);
    assert.equal(cycle(CURATED_DAILY_QUOTES, getCuratedDailyQuote), CURATED_DAILY_QUOTES.length);
});

test('curated lines are unique and short', () => {
    assert.equal(new Set(CURATED_DAILY_QUOTES).size, CURATED_DAILY_QUOTES.length);
    CURATED_DAILY_QUOTES.forEach((q) => assert.ok(isUsableQuote(q), q));
    assert.ok(isCuratedDailyQuote(`"${CURATED_DAILY_QUOTES[3]}"`));
    assert.ok(!isCuratedDailyQuote('A brand new line about lanterns and owls.'));
});

test('near-repeats of recent quotes are caught, fresh ones pass', () => {
    const recent = ['Every great quest starts with one brave step.'];
    assert.ok(isTooSimilarQuote('Every great quest begins with one brave step!', recent));
    assert.ok(!isTooSimilarQuote('A lantern shared in the dark lights two paths.', recent));
});

test('model output is cleaned to the bare quote', () => {
    assert.equal(cleanGeneratedQuote('"Keep your lantern lit, little explorer." — The Sage'), 'Keep your lantern lit, little explorer.');
    assert.equal(cleanGeneratedQuote('**Quote:** Small seeds, tall trees.\n\nHope this helps!'), 'Small seeds, tall trees.');
    assert.ok(!isUsableQuote('Hi'));
});

test('the prompt names the day recipe and lists recent quotes to avoid', () => {
    const key = '2026-10-01';
    const { theme, voice, image } = getDailyQuoteRecipe(key);
    const prompt = buildDailyQuoteUserPrompt(key, ['Old line one.', 'Old line two.']);
    for (const part of [theme, voice, image, 'Old line one.', 'Old line two.']) assert.ok(prompt.includes(part), part);
});

test('only one laptop claims the day, others wait, and the AI budget is capped', async () => {
    const { decideDailyQuoteClaim } = await import('../utils/dailyQuote.mjs');
    const now = 1_000_000;
    assert.equal(decideDailyQuoteClaim(undefined, now, 3), 'claim');
    assert.equal(decideDailyQuoteClaim({ attempts: 1, claimedUntil: now + 5000 }, now, 3), 'wait');
    assert.equal(decideDailyQuoteClaim({ attempts: 1, claimedUntil: now - 1 }, now, 3), 'claim');
    assert.equal(decideDailyQuoteClaim({ attempts: 3, claimedUntil: 0 }, now, 3), 'exhausted');
    assert.equal(decideDailyQuoteClaim({ content: 'Hi there, friends.', attempts: 3 }, now, 3), 'use');
});
});
