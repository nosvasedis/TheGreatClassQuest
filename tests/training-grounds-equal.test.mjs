// Four equal games share the Training Grounds: none is the default, the main one or the odd one out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TRAINING_GAMES, TRAINING_GAME_KEYS, gameOfTheDay, gameWinsOn, recordRound, storyGameState, trainingProgress } from '../features/trainingGroundsCore.mjs';
import { latestWins, recallQuestion } from '../features/trainingGrounds/recall.mjs';
import { ideasTabHTML } from '../templates/app/tabs/ideas.js';
import { AWARD_LOG_REASON_ICONS } from '../features/awardLogReasonMeta.js';
import { ARENA_REASON_INFO } from '../features/ceremonyArenaView.js';
import { virtueMeta } from '../features/certificateCore.mjs';
import { getReasonDisplayName } from '../features/heroSkillTree.js';
import { buildMonthMoments } from '../features/ceremonyMomentsCore.mjs';
import { collectLearnedToday, LEARNED_TODAY_SOURCES } from '../features/learnedTodayCore.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('every game gets the same gate and the same panel on the tab', () => {
    const shapes = TRAINING_GAME_KEYS.map((key) => {
        const panel = ideasTabHTML.split(`id="tg-panel-${key}"`)[1].split('role="tabpanel"').slice(0, 2).join('');
        return ['data-tg-board', 'data-tg-help', 'data-tg-action="fullscreen"', 'class="tg-knotbar"', 'class="tg-desk', 'class="tg-shelf', 'class="tg-recent"', 'Last rounds']
            .map((part) => panel.includes(part));
    });
    for (const shape of shapes) assert.ok(shape.every(Boolean), JSON.stringify(shape));
    assert.equal((ideasTabHTML.match(/class="tg-panel hidden"/g) || []).length, 4, 'no panel is open before a game is chosen');
    assert.doesNotMatch(ideasTabHTML, /tg-gate[^"]*is-active|aria-selected="true"/, 'no gate is the default');
});

test('a screen with no memory starts with a different game each day', () => {
    const seen = [0, 1, 2, 3].map((d) => gameOfTheDay(new Date(2026, 9, 5 + d)));
    assert.deepEqual([...seen].sort(), [...TRAINING_GAME_KEYS].sort());
    assert.equal(gameOfTheDay(new Date(2026, 9, 5, 8)), gameOfTheDay(new Date(2026, 9, 5, 20)));
});

test('names and icons agree everywhere a game is shown', () => {
    for (const { reason, icon, skill, skillLabel, name, short } of Object.values(TRAINING_GAMES)) {
        assert.equal(AWARD_LOG_REASON_ICONS[reason], icon);
        assert.deepEqual(ARENA_REASON_INFO[reason], { icon, tone: skill, name: short });
        assert.equal(virtueMeta(reason).label, skillLabel, 'a game star is a star of its skill');
        assert.equal(getReasonDisplayName(reason), name.replace(/^The /, ''));
    }
});

test('no copy presents one game as the main one and the others as extras', () => {
    for (const file of ['config/tiers/features.js', 'templates/subscribe.js', 'templates/modals/misc.js', 'config/guide/adventurersGuide.js', 'templates/loadingTips.mjs', 'docs/product/teacher/12-story-weavers.md']) {
        assert.doesNotMatch(read(file), /(?:\+|and|&) (?:3|three)(?: more| new)? (?:class )?games|including Story Weavers|other three games|three new games/i, file);
    }
});

test('progress has one shape for all four games', () => {
    let hoard = null;
    hoard = recordRound('hoard', hoard, { today: '2026-10-05', success: true, piece: { emoji: '🔑', word: 'key', note: '5 treasures' }, note: 'Named key' }).next;
    hoard = recordRound('hoard', hoard, { today: '2026-10-05', success: false, note: 'Missed owl' }).next;
    const games = { hoard };
    const story = { storyAdditionsCount: 3, currentSentence: 'The brave fox ran.', currentWord: 'brave', updatedAt: '2026-10-06' };
    assert.deepEqual(trainingProgress('hoard', { games }).wins, [{ date: '2026-10-05', note: 'Named key', word: 'key', emoji: '🔑', ask: '5 treasures' }]);
    assert.equal(trainingProgress('story', { story }).rounds, 3);
    assert.equal(trainingProgress('story', { story }).wins[0].note, 'The brave fox ran.');
    for (const key of TRAINING_GAME_KEYS) assert.deepEqual({ ...trainingProgress(key), game: null }, { game: null, rounds: 0, wins: [] });
    assert.deepEqual(latestWins({ games, story }).map((w) => w.game.key), ['story', 'hoard']);
    assert.deepEqual(gameWinsOn({ trainingGrounds: games }, (d) => d === '2026-10-05'), [{ key: 'hoard', word: 'key', note: 'Named key', ask: '' }]);
});

test('Story Weavers counts like the others: one knot a day, and the count outlives the story', () => {
    const page = (state, today) => recordRound('story', state, { today, success: true });
    const start = storyGameState({}, { storyAdditionsCount: 3 });
    assert.equal(start.rounds, 3, 'a class from before keeps the pages it had');
    const first = page(start, '2026-12-24');
    assert.equal(first.next.rounds, 4);
    assert.equal(first.starMoment, true);
    const second = page(first.next, '2026-12-24');
    assert.equal(second.counted, false);
    assert.equal(second.starMoment, false);
    assert.equal(second.next.rounds, 4, 'more pages that day are practice');
    const afterTheEnd = trainingProgress('story', { games: { story: second.next }, story: null });
    assert.equal(afterTheEnd.rounds, 4);
    assert.equal(page(storyGameState({ story: second.next }, null), '2026-12-25').next.rounds, 5);
});

test('each game can be looked back on with a question', () => {
    const story = recallQuestion('story', { note: 'The brave fox ran.', word: 'Brave' });
    assert.equal(story.before + story.after, 'The  fox ran.');
    assert.equal(recallQuestion('story', { note: 'A bravely told tale.', word: 'brave' }), null, 'only the whole word');
    assert.equal(recallQuestion('hoard', { word: 'key, owl', emoji: '🔑', note: '' }).answer, 'key');
    assert.equal(recallQuestion('map', { word: 'whale', emoji: '🐋', ask: 'Who sings at sea?', note: '' }).answer, '🐋 whale');
    assert.equal(recallQuestion('council', { word: 'Would you rather fly?', emoji: '', note: '' }).before, 'Would you rather fly?');
    assert.equal(recallQuestion('map', undefined), null);
});

test('the month counts Story Weavers pages by day, like won rounds', () => {
    const [tile] = buildMonthMoments({
        monthKey: '2026-10', classData: { id: 'c', trainingGrounds: { map: { log: [{ ok: true, date: '2026-10-05' }] } } },
        storyPages: [{ createdAt: new Date(2026, 9, 6, 9), sentence: 'One.' }, { createdAt: new Date(2026, 9, 6, 10), sentence: 'Two.' }, { createdAt: new Date(2026, 8, 6), sentence: 'Old.' }]
    });
    assert.equal(tile.value, 2);
    assert.deepEqual(tile.items.map((i) => i.id), ['map', 'story']);
});

test('what we learned today comes from all four games', () => {
    const learned = collectLearnedToday({
        story: { updatedToday: true, word: 'lantern', sentence: 'A lantern shone.' },
        games: [{ key: 'map', word: 'whale', ask: 'Who sings at sea?' }, { key: 'council', word: 'Would you rather fly?' }, { key: 'hoard', word: 'key, owl' }, { key: 'nope', word: 'x' }]
    });
    assert.deepEqual(learned.items.map((i) => i.source), ['story', 'map', 'council', 'hoard']);
    assert.ok(['lantern', 'key', 'owl'].every((w) => learned.words.includes(w)));
    for (const { key, emoji, name } of Object.values(TRAINING_GAMES)) assert.deepEqual(LEARNED_TODAY_SOURCES[key], { icon: emoji, label: name });
});

test('one game melts into the next: all four lie in one place, and the old one stays until the new one covers it', () => {
    assert.match(ideasTabHTML, /<div class="tg-panels">\s*<section id="tg-panel-/);
    assert.match(read('styles/training_grounds.css'), /\.tg-panel \{ grid-area: 1 \/ 1;/);
    const js = read('features/trainingGrounds.js');
    assert.match(js, /passTo\(from, panelOf\(key\)/);
    assert.match(js, /contains\('is-leaving'\)\) p\.classList\.toggle\('hidden'/);
    assert.match(read('features/trainingGrounds/passage.js'), /prefers-reduced-motion/);
});
