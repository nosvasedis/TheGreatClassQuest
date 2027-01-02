import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { AWARD_LOG_REASON_ICONS } from '../features/awardLogReasonMeta.js';
import { ARENA_REASON_INFO } from '../features/ceremonyArenaView.js';
import { buildMonthMoments } from '../features/ceremonyMomentsCore.mjs';
import { virtueMeta } from '../features/certificateCore.mjs';
import { isLegacyHeroClass, normalizeHeroClass, TRAINING_HERO } from '../features/heroClassNames.mjs';
import { calculateHeroGold, HERO_CLASSES } from '../features/heroClasses.js';
import { calculateSkillBonus, getHeroReason, getHeroReasons, getOutwardEffects, getReasonDisplayName, HERO_SKILL_TREE, heroClassEarnsFrom } from '../features/heroSkillTree.js';
import { collectLearnedToday, LEARNED_TODAY_SOURCES } from '../features/learnedTodayCore.mjs';
import { COUNCIL_FRAMES, COUNCIL_KINDS, COUNCIL_QUESTIONS, COUNCIL_RULES, voteOptions } from '../features/trainingGrounds/content/councilContent.mjs';
import { HOARD_FRAMES, HOARD_MODES, HOARD_RULES, HOARD_THEMES } from '../features/trainingGrounds/content/hoardContent.mjs';
import { MAP_ADVENTURES, MAP_FRAMES, MAP_RESERVE } from '../features/trainingGrounds/content/mapContent.mjs';
import { drawSpark, drawSparkCard, drawTwist, pickLeagueStoryWords, sparkDecks, sparkOpening, STORY_SPARK, STORY_STARTERS, STORY_STRUCTURES, STORY_TWISTS, STORY_WORDS } from '../features/trainingGrounds/content/storyContent.mjs';
import { getLeagueKey, LEAGUE_KEYS, leagueIndex } from '../features/trainingGrounds/leagueKey.mjs';
import { firstPending, pendingPath, receiptTransition } from '../features/trainingGrounds/milestones.mjs';
import { latestWins, recallQuestion } from '../features/trainingGrounds/recall.mjs';
import { clockGoneMs, clockIsUp, clockNextIn, clockSeconds, startClock } from '../features/trainingGrounds/roundClock.mjs';
import { commitStoryPage } from '../features/trainingGrounds/storyCommit.mjs';
import { buildHoard, canCountRound, councilKindsFor, councilSettings, councilVerdict, emptyGameState, gameForReason, gameOfTheDay, gameWinsOn, hintScrapIndex, hoardLevel, hoardModesFor, hoardSettings, hoardThemesFor, isStarMoment, isTrainingAwardLog, isTrainingReason, keepsakeName, knotsTied, LEAGUE_KEYS as LEAGUE_KEYS2, MAP_TRIES, mapAdventure, mapAdventureName, mapRiddleForStep, milestoneLine, normalizeGameState, parseLessonWords, pickCouncilQuestion, recordRound, ROUNDS_PER_STAR, ruledOutOptions, scrapCount, seededRandom, storyGameState, TRAINING_GAME_KEYS, TRAINING_GAMES, TRAINING_PATH_KEY, TRAINING_REASONS, trainingGameOfAwardLog, trainingProgress, voteSummary } from '../features/trainingGroundsCore.mjs';
import { ideasTabHTML } from '../templates/app/tabs/ideas.js';
import { readFileSync } from './helpers/source.mjs';

describe('Training grounds clock', () => {
test('a round ends on time however late the computer wakes up', () => {
    const clock = startClock(10, 5000);
    assert.equal(clockSeconds(clock, 5000), 10);
    assert.equal(clockSeconds(clock, 5999), 10, 'the first second shows 10 to its end');
    assert.equal(clockSeconds(clock, 9300), 6, 'four late ticks do not stretch the round');
    assert.equal(clockIsUp(clock, 14999), false);
    assert.equal(clockIsUp(clock, 15000), true);
    assert.equal(clockSeconds(clock, 60000), 0);
    assert.equal(clockGoneMs(clock, 60000), 10000);
});

test('the next look at the clock falls on the next whole second', () => {
    const clock = startClock(3, 0);
    assert.equal(clockNextIn(clock, 0), 1000);
    assert.equal(clockNextIn(clock, 1250), 750);
    assert.equal(clockNextIn(clock, 3000), 0);
    assert.equal(clockIsUp(null, 0), true);
    assert.equal(clockSeconds(startClock('x', 0), 0), 0);
});
});

// Content checks for the Training Grounds: every league has full, well-formed content.
// The Torn Map riddles are checked for logic (each clue rules out exactly one wrong answer).
describe('Training grounds content', () => {
const LEAGUE_NAMES = ['Pre-Junior', 'Junior A', 'Junior B', 'A', 'B', 'C', 'D'];

test('every Quest League has its own content key', () => {
    assert.deepEqual(LEAGUE_NAMES.map(getLeagueKey), LEAGUE_KEYS);
    assert.equal(getLeagueKey('Nursery'), 'a', 'unknown leagues fall back to A');
    assert.equal(getLeagueKey(''), 'a');
    assert.equal(getLeagueKey('juniorB'), 'juniorB');
    assert.equal(leagueIndex('Pre-Junior'), 0);
    assert.equal(leagueIndex('D'), 6);
});

test('hoard themes are well formed and every league has rules and frames', () => {
    const ids = new Set();
    for (const t of HOARD_THEMES) {
        assert.ok(!ids.has(t.id), t.id);
        ids.add(t.id);
        assert.ok(t.items.length >= 15, `${t.id} has ${t.items.length} treasures`);
        assert.equal(new Set(t.items.map(([, w]) => w)).size, t.items.length, `${t.id} words are unique`);
        for (const [emoji, word, tier] of t.items) {
            assert.ok(emoji && word, t.id);
            assert.ok(Number.isInteger(tier) && tier >= 0 && tier <= 6, `${t.id} ${word}`);
        }
    }
    assert.ok(HOARD_THEMES.length >= 16);
    for (const key of LEAGUE_KEYS) {
        assert.ok(HOARD_RULES[key], key);
        assert.equal(HOARD_RULES[key].vanish.length, 10, key);
        for (const mode of Object.keys(HOARD_MODES)) {
            assert.ok(HOARD_FRAMES[key][mode]?.length >= 2, `${key} ${mode} frames`);
        }
    }
});

function checkRiddle(r, key, where) {
    const label = `${key} ${where} ${r.id}`;
    const n = r.options.length;
    const expected = key === 'prejunior' ? 3 : key.startsWith('junior') ? 4 : 5;
    assert.equal(n, expected, `${label}: ${n} options`);
    assert.equal(r.clues.length, n - 1, `${label}: one clue per wrong answer`);
    assert.ok(Number.isInteger(r.answer) && r.answer >= 0 && r.answer < n, label);
    assert.equal(new Set(r.options.map((o) => o.word)).size, n, `${label}: distinct options`);
    for (const o of r.options) assert.ok(o.emoji && o.word, `${label}: option needs a picture and a word`);
    const outs = r.clues.map((c) => c.out);
    assert.equal(new Set(outs).size, outs.length, `${label}: each clue rules out a different answer`);
    assert.ok(!outs.includes(r.answer), `${label}: no clue rules out the answer`);
    assert.deepEqual([...outs].sort(), [...Array(n).keys()].filter((i) => i !== r.answer).sort(), `${label}: clues cover every wrong answer`);
    assert.equal(new Set(r.clues.map((c) => c.text)).size, r.clues.length, `${label}: distinct clues`);
    if (key === 'prejunior') for (const c of r.clues) assert.ok(c.pic, `${label}: Pre-Junior clues have pictures`);
    assert.ok(r.ask.endsWith('?'), `${label}: the ask is a question`);
}

test('every league has five six-riddle map adventures and a reserve, all logically sound', () => {
    let total = 0;
    for (const key of LEAGUE_KEYS) {
        const advs = MAP_ADVENTURES[key];
        const reserve = MAP_RESERVE[key];
        assert.equal(advs.length, 5, `${key} adventures`);
        assert.ok(reserve.length >= 6, `${key} reserve`);
        const ids = new Set();
        for (const a of advs) {
            assert.ok(a.name && a.intro && a.finale, `${key} ${a.id} story`);
            assert.equal(a.riddles.length, 6, `${key} ${a.id} has six riddles`);
            for (const r of a.riddles) {
                assert.ok(r.beat, `${key} ${r.id} has a story beat`);
                checkRiddle(r, key, a.id);
                assert.ok(!ids.has(r.id), `${key} duplicate id ${r.id}`);
                ids.add(r.id);
                total += 1;
            }
        }
        for (const r of reserve) {
            checkRiddle(r, key, 'reserve');
            assert.ok(!ids.has(r.id), `${key} duplicate id ${r.id}`);
            ids.add(r.id);
        }
        assert.ok(MAP_FRAMES[key]?.length >= 3, `${key} frames`);
    }
    assert.equal(total, 210);
});

test('every league has a full council: questions of several kinds, frames and rules', () => {
    for (const key of LEAGUE_KEYS) {
        const qs = COUNCIL_QUESTIONS[key];
        assert.ok(qs.length >= 30, `${key} has ${qs.length} questions`);
        assert.equal(new Set(qs.map((q) => q.id)).size, qs.length, `${key} ids`);
        assert.equal(new Set(qs.map((q) => q.text)).size, qs.length, `${key} texts`);
        for (const q of qs) {
            assert.ok(COUNCIL_KINDS[q.kind], `${key} ${q.id} kind ${q.kind}`);
            assert.ok(q.text.trim().length > 5, `${key} ${q.id}`);
            for (const c of q.choices) assert.ok(c[0] && c[1], `${key} ${q.id} choice`);
            if (key === 'prejunior') assert.ok(q.choices.length >= 2, `${key} ${q.id}: Pre-Junior questions are picture choices`);
            if (q.kind === 'wyr' || q.kind === 'dilemma') assert.ok(q.choices.length >= 2, `${key} ${q.id}: ${q.kind} needs choices`);
        }
        assert.ok(new Set(qs.map((q) => q.kind)).size >= 3, `${key} kinds`);
        for (const part of ['speak', 'echo', 'kind']) assert.ok(COUNCIL_FRAMES[key][part].length >= 2, `${key} ${part}`);
        assert.ok(COUNCIL_RULES[key].speakers >= 4);
    }
    for (const key of ['juniorA', 'juniorB', 'a', 'b', 'c', 'd']) {
        assert.ok(COUNCIL_QUESTIONS[key].filter((q) => q.words.length).length >= 25, `${key} useful words`);
    }
    for (const key of ['c', 'd']) {
        assert.ok(COUNCIL_QUESTIONS[key].filter((q) => q.think.length).length >= 8, `${key} think-about lines`);
        assert.ok(COUNCIL_QUESTIONS[key].some((q) => q.kind === 'dilemma'), `${key} dilemmas`);
    }
});

test('Story Weavers has full word banks, starters and structures for every league', () => {
    for (const key of LEAGUE_KEYS) {
        const bank = STORY_WORDS[key];
        assert.ok(bank.length >= 40, `${key} has ${bank.length} words`);
        assert.equal(new Set(bank.map(([w]) => w)).size, bank.length, `${key} words are unique`);
        for (const kind of ['noun', 'verb', 'adjective']) assert.ok(bank.filter(([, k]) => k === kind).length >= 12, `${key} ${kind}s`);
        assert.ok(STORY_STARTERS[key].length >= 12, `${key} starters`);
        assert.equal(STORY_STRUCTURES[key].length, 6, `${key} structures`);
        for (const h of STORY_STRUCTURES[key]) assert.ok(h.label && h.pattern && h.example, key);
        const picks = pickLeagueStoryWords(key, { random: seededRandom(9) });
        assert.deepEqual(picks.map((p) => p.kind), ['noun', 'verb', 'adjective'], key);
    }
    const all = STORY_WORDS.prejunior.map(([w]) => w);
    const picks = pickLeagueStoryWords('Pre-Junior', { exclude: all.slice(0, -1), random: seededRandom(1) });
    assert.ok(picks.every((p) => !all.slice(0, -1).includes(p.word)), 'excluded words are never offered');
});

test('Story Spark decks and Twist cards are full, and openings read as sentences', () => {
    for (const [i, key] of LEAGUE_KEYS.entries()) {
        const decks = STORY_SPARK[key];
        for (const deck of ['hero', 'place', 'problem']) {
            assert.ok(decks[deck].length >= 15, `${key} ${deck}`);
            assert.equal(new Set(decks[deck]).size, decks[deck].length, `${key} ${deck} unique`);
        }
        assert.equal(Boolean(decks.genre), i >= 5, `${key}: genre cards from League C`);
        assert.deepEqual(sparkDecks(key), Object.keys(decks));
        const spark = drawSpark(LEAGUE_NAMES[i], { random: seededRandom(i + 1) });
        const opening = sparkOpening(LEAGUE_NAMES[i], spark);
        assert.match(opening, /^[A-Z]/, `${key} opening starts with a capital`);
        assert.match(opening, /[.!]$/, `${key} opening ends a sentence`);
        assert.ok(opening.includes(spark.problem), `${key} opening uses the problem`);
        assert.notEqual(drawSparkCard(key, 'hero', { current: spark.hero, random: seededRandom(3) }), spark.hero);
        assert.ok(STORY_TWISTS[key].length >= 15, `${key} twists`);
        const twist = drawTwist(key, { random: seededRandom(2) });
        assert.notEqual(drawTwist(key, { current: twist, random: seededRandom(2) }), twist);
    }
    assert.equal(sparkOpening('A', { hero: 'a fox' }), '', 'an incomplete spark has no opening');
});
});

describe('Training grounds', () => {
test('every game has a skill reason, and the reasons are the four Training Grounds reasons', () => {
    assert.deepEqual(TRAINING_GAME_KEYS, ['map', 'story', 'council', 'hoard'], 'the order of the skill buttons on Award Stars');
    assert.deepEqual([...TRAINING_REASONS], ['torn_map', 'story_weaver', 'round_table', 'vanishing_hoard']);
    assert.deepEqual(TRAINING_GAME_KEYS.map((k) => TRAINING_GAMES[k].skill), ['teamwork', 'creativity', 'respect', 'focus']);
    for (const reason of TRAINING_REASONS) {
        assert.ok(isTrainingReason(reason));
        assert.equal(gameForReason(reason).reason, reason);
    }
    assert.equal(isTrainingReason('focus'), false);
    assert.equal(gameForReason('teamwork'), null);
});

test('a bonus row is a star of its skill and still known as a Training Grounds bonus', () => {
    const row = { reason: 'creativity', trainingMilestone: 'story_c1_22-12-2026_4' };
    assert.ok(isTrainingAwardLog(row));
    assert.equal(trainingGameOfAwardLog(row).key, 'story');
    assert.ok(isTrainingAwardLog({ reason: 'torn_map' }), 'rows from before the change');
    assert.equal(trainingGameOfAwardLog({ reason: 'torn_map' }).key, 'map');
    assert.equal(isTrainingAwardLog({ reason: 'creativity' }), false);
    assert.equal(trainingGameOfAwardLog({ reason: 'creativity' }), null);

    const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
    assert.match(read('../db/actions/trainingBonus.js'), /reason: game\.skill,\s+trainingMilestone: milestoneKey/);
    const stars = read('../db/actions/stars.js');
    assert.match(stars, /!isTrainingAwardLog\(l\) &&/, 'never taken for the day\'s award');
    assert.match(stars, /!isTrainingAwardLog\(logData\)/, 'deleting one leaves today\'s stars');
});

test('a won round ties a knot once per lesson day, and every second knot is a star moment', () => {
    let s = emptyGameState('hoard');
    let out = recordRound('hoard', s, { today: '01-10-2026', success: true, piece: { emoji: '👑', word: 'crown' } });
    assert.equal(out.counted, true);
    assert.equal(out.starMoment, false);
    assert.equal(out.next.rounds, 1);
    assert.equal(knotsTied(out.next.rounds), 1);

    // A second win the same day is practice: a piece, but no knot.
    out = recordRound('hoard', out.next, { today: '01-10-2026', success: true });
    assert.equal(out.counted, false);
    assert.equal(out.next.rounds, 1);
    assert.equal(out.next.pieces, 2);
    assert.equal(canCountRound(out.next, '01-10-2026'), false);

    // A lost round is only logged.
    out = recordRound('hoard', out.next, { today: '02-10-2026', success: false });
    assert.equal(out.counted, false);
    assert.equal(out.next.rounds, 1);
    assert.equal(out.next.pieces, 2);
    assert.equal(out.next.log[0].ok, false);

    out = recordRound('hoard', out.next, { today: '02-10-2026', success: true });
    assert.equal(out.counted, true);
    assert.equal(out.starMoment, true);
    assert.equal(out.next.rounds, ROUNDS_PER_STAR);
    assert.equal(isStarMoment(out.next.rounds), true);
    assert.equal(isStarMoment(0), false);
});

test('a keepsake completes after its pieces and moves to the shelf', () => {
    const pieces = TRAINING_GAMES.map.pieces;
    let s = emptyGameState('map');
    let done = null;
    for (let i = 0; i < pieces; i += 1) {
        const out = recordRound('map', s, { today: `0${(i % 9) + 1}-10-2026`, success: true, piece: { emoji: '🗺️', word: `w${i}` } });
        s = out.next;
        done = out.keepsakeDone;
    }
    assert.ok(done);
    assert.equal(done.name, keepsakeName('map', 0));
    assert.equal(done.pieces.length, pieces);
    assert.equal(s.pieces, 0);
    assert.equal(s.current.length, 0);
    assert.equal(s.keepsakeIndex, 1);
    assert.equal(s.shelf.length, 1);
});

test('the round log is capped and used ids are remembered', () => {
    let s = emptyGameState('council');
    for (let i = 0; i < 40; i += 1) s = recordRound('council', s, { today: `d${i}`, success: false, usedId: i < 3 ? `q${i}` : '' }).next;
    assert.equal(s.log.length, 30);
    assert.deepEqual(s.used, ['q0', 'q1', 'q2']);
});

test('normalizeGameState repairs junk from the class doc', () => {
    const s = normalizeGameState('hoard', { rounds: '3', pieces: -2, used: 'x', shelf: null });
    assert.equal(s.rounds, 3);
    assert.equal(s.pieces, 0);
    assert.deepEqual(s.used, []);
    assert.deepEqual(s.shelf, []);
    assert.deepEqual(normalizeGameState('hoard', null), emptyGameState('hoard'));
});

test('keepsake names cycle with a numeral after the list runs out', () => {
    assert.equal(keepsakeName('hoard', 0), 'The Ember Vault');
    assert.equal(keepsakeName('hoard', 8), 'The Ember Vault II');
    assert.equal(keepsakeName('story', 0), '');
});

const HOARD = { themes: HOARD_THEMES, rules: HOARD_RULES, modes: HOARD_MODES };
const MAP = { adventures: MAP_ADVENTURES, reserve: MAP_RESERVE };
const COUNCIL = { questions: COUNCIL_QUESTIONS, rules: COUNCIL_RULES, kinds: COUNCIL_KINDS };

test('hoard settings stay within bounds for every league, level and round type', () => {
    for (const league of LEAGUE_KEYS2) {
        let lastCount = 0;
        for (let level = 0; level <= 9; level += 1) {
            const s = hoardSettings(HOARD_RULES, league, level);
            assert.ok(s.count >= 4 && s.count <= 12, `${league} ${level} count ${s.count}`);
            assert.ok(s.vanish >= 1 && s.vanish <= s.count - 2, `${league} ${level} vanish ${s.vanish}`);
            assert.ok(s.count >= lastCount, 'the hoard never shrinks as it levels');
            lastCount = s.count;
            const intruder = hoardSettings(HOARD_RULES, league, level, 'intruder');
            assert.ok(intruder.answers >= 1 && intruder.answers <= 2);
            const moved = hoardSettings(HOARD_RULES, league, level, 'moved');
            assert.ok([2, 4].includes(moved.answers) && moved.answers <= moved.count);
            assert.equal(moved.shuffle, false, 'a moved round never shuffles');
        }
    }
    assert.equal(hoardSettings(HOARD_RULES, 'prejunior', 9).count, 6);
    assert.equal(hoardSettings(HOARD_RULES, 'prejunior', 9, 'intruder').answers, 1);
    assert.equal(hoardSettings(HOARD_RULES, 'prejunior', 9).shuffle, false);
    assert.equal(hoardSettings(HOARD_RULES, 'd', 9).count, 12);
    assert.equal(hoardSettings(HOARD_RULES, 'D', 2).shuffle, true);
    assert.deepEqual(hoardSettings(HOARD_RULES, 'nope', 0), hoardSettings(HOARD_RULES, 'A', 0));
    assert.equal(hoardLevel({ pieces: 50, keepsakeIndex: 5 }), 9);
});

test('round types widen with the league: moved starts at Junior B', () => {
    assert.deepEqual(hoardModesFor(HOARD_MODES, 'Pre-Junior'), ['vanish', 'intruder']);
    assert.deepEqual(hoardModesFor(HOARD_MODES, 'Junior A'), ['vanish', 'intruder']);
    assert.deepEqual(hoardModesFor(HOARD_MODES, 'Junior B'), ['vanish', 'intruder', 'moved']);
    assert.deepEqual(hoardModesFor(HOARD_MODES, 'D'), ['vanish', 'intruder', 'moved']);
});

test('buildHoard deals distinct treasures for every round type', () => {
    for (const league of LEAGUE_KEYS2) {
        for (const mode of hoardModesFor(HOARD_MODES, league)) {
            for (let level = 0; level <= 9; level += 3) {
                const h = buildHoard(HOARD, league, level, { mode, rng: seededRandom(level + 7) });
                const all = [...h.treasures, ...h.extras];
                assert.equal(h.treasures.length, h.settings.count, `${league} ${mode}`);
                assert.equal(new Set(all.map((t) => t.word.toLowerCase())).size, all.length, `${league} ${mode} words are distinct`);
                assert.equal(h.answerIds.length, h.settings.answers, `${league} ${mode} answers`);
                if (mode === 'vanish') {
                    assert.deepEqual(h.vanishIds, h.answerIds);
                    if (h.settings.shuffle) assert.equal(h.after.length, h.settings.count - h.settings.answers);
                    else assert.equal(h.after.filter((t) => t.gap).length, h.settings.answers);
                }
                if (mode === 'intruder') {
                    assert.equal(h.after.length, h.settings.count + h.extras.length, 'intruders join the hoard');
                    assert.ok(h.answerIds.every((id) => id.startsWith('x')));
                }
                if (mode === 'moved') {
                    assert.equal(h.after.length, h.settings.count);
                    const movedIdx = h.after.map((t, i) => (t.id !== h.treasures[i].id ? i : -1)).filter((i) => i >= 0);
                    assert.equal(movedIdx.length, h.settings.answers, 'exactly the swapped treasures moved');
                }
            }
        }
    }
});

test('Pre-Junior only meets its own easy treasures; D meets hard ones first', () => {
    const pj = buildHoard(HOARD, 'prejunior', 9, { mode: 'vanish', themeId: 'farm', rng: seededRandom(4) });
    const tierOf = new Map(HOARD_THEMES.flatMap((t) => t.items.map(([, w, tier]) => [w, tier])));
    assert.ok(pj.treasures.every((t) => tierOf.get(t.word) === 0), 'Pre-Junior words are all tier 0');
    const d = buildHoard(HOARD, 'd', 0, { themeId: 'museum', rng: seededRandom(5) });
    assert.ok(d.treasures.filter((t) => tierOf.get(t.word) >= 4).length >= d.treasures.length / 2, 'D sees mostly hard words');
    assert.ok(hoardThemesFor(HOARD, 'prejunior').length >= 8, 'Pre-Junior has plenty of chests');
    assert.ok(!hoardThemesFor(HOARD, 'prejunior').some((t) => t.id === 'sports'), 'the sports shed waits for older leagues');
});

test('lesson words become treasures first', () => {
    const words = parseLessonWords('castle, lantern\nbrave; castle,  ');
    assert.deepEqual(words, ['castle', 'lantern', 'brave']);
    const h = buildHoard(HOARD, 'A', 0, { rng: seededRandom(3), lessonWords: words });
    for (const w of words) assert.ok(h.treasures.some((t) => t.word === w));
});

test('the torn map follows its adventure, then takes a side path after a lost step', () => {
    let s = emptyGameState('map');
    const adventure = mapAdventure(MAP, 'Junior A', 0);
    let pick = mapRiddleForStep(MAP, 'Junior A', s, { rng: seededRandom(1) });
    assert.equal(pick.riddle.id, adventure.riddles[0].id);
    assert.equal(pick.fromReserve, false);

    // Lose step one: the story riddle is spoiled, so the retry is a reserve riddle.
    s = recordRound('map', s, { today: 'd1', success: false, spoil: pick.riddle.id }).next;
    assert.deepEqual(s.spoiled, [adventure.riddles[0].id]);
    pick = mapRiddleForStep(MAP, 'Junior A', s, { rng: seededRandom(2) });
    assert.equal(pick.fromReserve, true);
    assert.ok(MAP_RESERVE.juniorA.some((r) => r.id === pick.riddle.id));

    // Win it: the next step is the adventure's second story riddle.
    s = recordRound('map', s, { today: 'd2', success: true, usedId: pick.riddle.id }).next;
    pick = mapRiddleForStep(MAP, 'Junior A', s);
    assert.equal(pick.riddle.id, adventure.riddles[1].id);

    // "Take a side path" always gives a reserve riddle.
    assert.equal(mapRiddleForStep(MAP, 'Junior A', s, { forceReserve: true, rng: seededRandom(3) }).fromReserve, true);

    // Finishing the map clears the spoiled steps and names it after the adventure.
    let out;
    for (let i = 0; i < 5; i += 1) {
        out = recordRound('map', s, { today: `e${i}`, success: true, keepsakeLabel: mapAdventureName(MAP, 'Junior A', s.keepsakeIndex) });
        s = out.next;
    }
    assert.equal(out.keepsakeDone.name, adventure.name);
    assert.deepEqual(s.spoiled, []);
    assert.equal(mapAdventure(MAP, 'Junior A', s.keepsakeIndex).id, MAP_ADVENTURES.juniorA[1].id);
    const n = MAP_ADVENTURES.juniorA.length;
    assert.equal(mapAdventureName(MAP, 'Junior A', n), `${MAP_ADVENTURES.juniorA[0].name} II`);
});

test('groups and scraps grow with the league', () => {
    assert.equal(scrapCount(MAP, 'Pre-Junior'), 2);
    assert.equal(scrapCount(MAP, 'Junior A'), 3);
    assert.equal(scrapCount(MAP, 'Junior B'), 3);
    for (const l of ['A', 'B', 'C', 'D']) assert.equal(scrapCount(MAP, l), 4);
    assert.equal(MAP_TRIES, 2);
});

test('hint scraps open in order and crossed scraps rule out their option', () => {
    const r = MAP_ADVENTURES.juniorA[0].riddles[0];
    assert.equal(hintScrapIndex(r, []), 0);
    assert.equal(hintScrapIndex(r, [0, 2]), 1);
    assert.equal(hintScrapIndex(r, [0, 1, 2]), -1);
    assert.deepEqual(ruledOutOptions(r, [0]), [r.clues[0].out]);
    assert.ok(!ruledOutOptions(r, [0, 1, 2]).includes(r.answer), 'crossing every scrap never rules out the answer');
});

test('council questions come fresh, by kind, with league settings', () => {
    const used = COUNCIL_QUESTIONS.a.slice(0, -1).map((q) => q.id);
    assert.equal(pickCouncilQuestion(COUNCIL, 'A', used, seededRandom(1)).id, COUNCIL_QUESTIONS.a.at(-1).id);
    assert.ok(pickCouncilQuestion(COUNCIL, 'A', COUNCIL_QUESTIONS.a.map((q) => q.id), seededRandom(1)));
    for (const league of LEAGUE_KEYS2) {
        const q = pickCouncilQuestion(COUNCIL, league, [], seededRandom(2), { kind: 'decree' });
        assert.equal(q.kind, 'decree', league);
        const s = councilSettings(COUNCIL_RULES, league);
        assert.ok(s.speakers >= 4 && s.seconds >= 30);
        assert.ok(councilKindsFor(COUNCIL, league).length >= 3, league);
    }
    assert.ok(councilKindsFor(COUNCIL, 'C').includes('dilemma'));
    assert.equal(councilSettings(COUNCIL_RULES, 'Pre-Junior').speakers, 4);
    assert.equal(councilSettings(COUNCIL_RULES, 'D').speakers, 8);
});

test('the Kingdom Vote uses the question choices or agree / disagree', () => {
    const wyr = COUNCIL_QUESTIONS.prejunior[0];
    assert.deepEqual(voteOptions(wyr).map((o) => o.label), wyr.choices.map(([, l]) => l));
    const open = COUNCIL_QUESTIONS.a.find((q) => q.kind === 'opinion' && !q.choices.length);
    assert.deepEqual(voteOptions(open).map((o) => o.label), ['agree', 'disagree', 'not sure']);
    const imagine = COUNCIL_QUESTIONS.c.find((q) => q.kind === 'imagine' && !q.choices.length);
    assert.deepEqual(voteOptions(imagine), []);
    assert.equal(voteSummary(voteOptions(wyr), { 0: 5, 1: 3 }), '🐱 cats 5 · 🐶 dogs 3');
    assert.equal(voteSummary(voteOptions(wyr), {}), '');
});

test('the council is honoured only when every speaker echoed and nobody interrupted', () => {
    assert.equal(councilVerdict({ speakers: 5, echoes: 4, interruptions: 0 }).honoured, true);
    assert.equal(councilVerdict({ speakers: 5, echoes: 3, interruptions: 0 }).honoured, false);
    assert.equal(councilVerdict({ speakers: 5, echoes: 4, interruptions: 1 }).honoured, false);
    assert.equal(councilVerdict({ speakers: 1, echoes: 0, interruptions: 0 }).honoured, false);
    assert.equal(councilVerdict({ speakers: 5, echoes: 4 }).needed, 4);
});

test('milestone copy names the skill star', () => {
    assert.match(milestoneLine('map', 0), /Teamwork Star/);
    assert.match(milestoneLine('council', 1), /One more round/);
    assert.match(milestoneLine('hoard', 2), /Two more/);
});

test('the Vanguard levels and earns from all four Training Grounds games', () => {
    assert.equal(TRAINING_HERO, 'Vanguard');
    assert.equal(getHeroReason('Vanguard'), TRAINING_PATH_KEY);
    assert.deepEqual(getHeroReasons('Vanguard'), [...TRAINING_REASONS]);
    for (const reason of TRAINING_REASONS) assert.ok(heroClassEarnsFrom('Vanguard', reason), reason);
    assert.equal(heroClassEarnsFrom('Vanguard', 'creativity'), false);
    assert.equal(heroClassEarnsFrom('Sage', 'story_weaver'), false);
    assert.ok(heroClassEarnsFrom('Sage', 'creativity'));
    assert.deepEqual(getHeroReasons('Nobody'), []);

    const bonus = calculateSkillBonus('Vanguard', ['weaver_1a', 'weaver_3b'], 'torn_map', 0.5);
    assert.equal(bonus.extraStars, 0.5);
    assert.ok(bonus.extraGold > 0);
    assert.equal(calculateSkillBonus('Vanguard', ['weaver_3b'], 'teamwork', 1).extraStars, 0);

    const outward = getOutwardEffects('Vanguard', ['weaver_1b'], 'round_table', 0.5);
    assert.ok(outward.some((e) => e.type === 'classmate_gold_on_reason'));
});

test('students still stored as Weaver keep working as Vanguards', () => {
    assert.ok(isLegacyHeroClass('Weaver'));
    assert.equal(normalizeHeroClass('Weaver'), 'Vanguard');
    assert.equal(normalizeHeroClass('Sage'), 'Sage');
    assert.equal(normalizeHeroClass(undefined), undefined);
    assert.equal(HERO_CLASSES.Weaver, HERO_CLASSES.Vanguard);
    assert.equal(HERO_SKILL_TREE.Weaver, HERO_SKILL_TREE.Vanguard);
    assert.ok(!Object.keys(HERO_CLASSES).includes('Weaver'), 'the old name is never offered');
    assert.ok(Object.keys(HERO_CLASSES).includes('Vanguard'));
    assert.ok(heroClassEarnsFrom('Weaver', 'vanishing_hoard'));
    assert.equal(calculateSkillBonus('Weaver', ['weaver_3b'], 'round_table', 0.5).extraStars, 0.5);
    assert.equal(calculateHeroGold({ heroClass: 'Weaver' }, 'torn_map', 0.5).goldChange, 10.5);
});
});

// Four equal games share the Training Grounds: none is the default, the main one or the odd one out.
describe('Training grounds equal', () => {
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
});

describe('Training stability', () => {
const storyRef = { id: 'story' }, classRef = { id: 'c1' }, pageRef = { id: 'p' };
const params = { storyRef, pageRef, classRef, classId: 'c1', mayNeedParent: true, today: '01-10-2026', yearKey: '2026-27', now: 1,
    expectedPage: '', expectedSentence: '', sentence: 'We wrote a page.', word: 'page', teacher: { uid: 'teacher', name: 'Teacher' },
    timestamp: new Date(2026, 9, 1), students: [{ id: 'a', classId: 'c1' }, { id: 'away', classId: 'c1' }, { id: 'else', classId: 'c2' }],
    attendance: [{ studentId: 'away', date: '01-10-2026' }] };
function fixture() {
    const data = new Map([[classRef, { trainingGrounds: { story: { rounds: 1, lastCountedDate: '30-09-2026' } } }]]);
    let fail = false;
    const run = async (fn) => {
        const working = new Map([...data].map(([key, val]) => [key, structuredClone(val)]));
        const result = await fn({
            get: async (ref) => ({ exists: () => working.has(ref), data: () => working.get(ref) }),
            set: (ref, val) => working.set(ref, val),
            update: (ref, changes) => {
                if (fail && ref === classRef) throw new Error('test write conflict');
                for (const [path, value] of Object.entries(changes)) {
                    const parts = path.split('.'), field = parts.pop();
                    const target = parts.reduce((obj, k) => obj[k] ||= {}, working.get(ref));
                    target[field] = value;
                }
            }
        });
        working.forEach((v, k) => data.set(k, v));
        return result;
    };
    return { data, run, failing: (v) => { fail = v; } };
}
test('first page, chapter, knot and pending class bonus commit together; a failed write or stale author cannot partially save', async () => {
    const db = fixture();
    const save = (extra = {}) => commitStoryPage({ ...params, run: db.run, ...extra });
    db.failing(true); await assert.rejects(save(), /conflict/);
    assert.deepEqual(db.data.get(storyRef), { createdBy: params.teacher });
    assert.ok(!db.data.has(pageRef)); assert.equal(db.data.get(classRef).trainingGrounds.story.rounds, 1);
    db.failing(false);
    const result = await save();
    assert.equal(result.game.rounds, 2);
    assert.equal(db.data.get(storyRef).storyAdditionsCount, 1);
    assert.equal(db.data.get(pageRef).sentence, params.sentence);
    assert.deepEqual(firstPending(db.data.get(classRef), 'story'), { day: params.today, round: 2, yearKey: '2026-27', teacherId: 'teacher', heroes: ['a'], status: 'ready' });
    assert.deepEqual(await save(), { saved: true, replay: true });
    await assert.rejects(save({ pageRef: { id: 'different' }, sentence: 'A stale page.' }), /changed/);
    assert.equal(db.data.get(storyRef).storyAdditionsCount, 1);
    assert.equal(db.data.get(classRef).trainingGrounds.story.rounds, 2);
    await save({ expectedPage: pageRef.id, expectedSentence: params.sentence, pageRef: { id: 'p2' }, sentence: 'Second page.' });
    assert.equal(db.data.get(storyRef).storyAdditionsCount, 2);
    assert.equal(db.data.get(classRef).trainingGrounds.story.rounds, 2);
});
test('durable offer binds class/game/day and earned roll; retries and partial payouts never discard an unpaid hero', () => {
    const otherClass = {}, cls = { trainingPending: { map: { r4: { round: 4, day: 'd2', heroes: [] }, r2: { round: 2, day: 'd1', status: 'ready', heroes: ['a'] } } } };
    assert.equal(firstPending(otherClass, 'map'), null); assert.equal(firstPending(cls, 'hoard'), null);
    const receipt = firstPending(structuredClone(cls), 'map'); assert.equal(receipt.round, 2);
    assert.equal(pendingPath('map', receipt.round), 'trainingPending.map.r2');
    assert.deepEqual(receiptTransition(receipt, 'dismiss'), { accepted: true, update: 'remove' });
    assert.deepEqual(receiptTransition(receipt, 'award'), { accepted: true, update: 'awarding' });
    const paying = { ...receipt, status: 'awarding' };
    assert.deepEqual(receiptTransition(paying, 'dismiss'), { accepted: false });
    assert.deepEqual(receiptTransition(paying, 'award'), { accepted: true, update: null });
    assert.deepEqual(receiptTransition(paying, 'paid'), { accepted: true, update: 'remove' });
    assert.equal(receiptTransition(null, 'award').accepted, false);
});
});
