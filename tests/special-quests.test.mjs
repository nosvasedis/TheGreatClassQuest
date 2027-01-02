import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { QUEST_LEAGUE_DEFINITIONS } from '../constants.js';
import { audienceIncludes, audienceShare, bountyStarsFromAward, describeAudience, normalizeAudience } from '../features/bountyAudience.mjs';
import { buildGrowthPublicSequence, buildGrowthSpotlight, CEREMONY_MODES, chooseCanonicalWinners, resolveCeremonyMode, seededShuffle } from '../features/ceremonyDomain.js';
import { applyDailyModifier, createQuestEventDocument, getDefaultProgress, isSchoolWideModifierType, reduceQuestProgress, resolveDailyModifier, SPECIAL_QUEST_TYPES, validateQuestEvent } from '../features/specialQuestEngine.js';
import { clampTeamCount, countRepeatPairs, describeTeams, makeTeams, moveHero, normalizeTeamMaker, pastTeamSets, recordTeams, suggestTeamCount, TEAM_BANNERS, teamsForDay } from '../features/teamMakerCore.mjs';
import { litPieces, mergeRunUpdate, questBoardHtml, questControlsHtml, questRecipientHtml, questRunPhase, questStageHtml } from '../ui/modals/specialQuestView.mjs';

describe('Special quest ceremony', () => {
test('ceremony mode is automatic for every league and blocks invalid values', () => {
  assert.equal(resolveCeremonyMode('Pre-Junior').mode, CEREMONY_MODES.GROWTH);
  assert.equal(resolveCeremonyMode('Pre-Junior').mode, CEREMONY_MODES.GROWTH);
  for (const league of QUEST_LEAGUE_DEFINITIONS.filter((item) => item.ageCategory !== 'early')) assert.equal(resolveCeremonyMode(league.name).mode, CEREMONY_MODES.CLASSIC);
  assert.equal(resolveCeremonyMode('Not a league').ok, false);
});

test('quest document and validation use class scoped v2 contracts', () => {
  const event = createQuestEventDocument({ type: 'Vocabulary Vault', classId: 'class-a', dateKey: '2026-09-01', schoolYearKey: '2026-27', createdBy: { uid: 'teacher' } });
  assert.equal(event.schemaVersion, 2); assert.equal(event.type, SPECIAL_QUEST_TYPES.VOCABULARY_VAULT); assert.equal(event.goalSpec.target, 10); assert.equal(event.classId, 'class-a');
  assert.equal(validateQuestEvent(event).valid, true);
  assert.equal(validateQuestEvent({ ...event, classId: null }).valid, false);
});

test('progress reducers implement counter, streak, checklist and five steps', () => {
  const counterEvent = createQuestEventDocument({ type: 'Vocabulary Vault', classId: 'c', dateKey: '2026-09-01', schoolYearKey: 'y', createdBy: {} });
  let progress = getDefaultProgress(counterEvent); progress = reduceQuestProgress(counterEvent, progress, 'increment'); assert.equal(progress.current, 1);
  const chain = createQuestEventDocument({ type: 'The Unbroken Chain', classId: 'c', dateKey: '2026-09-01', schoolYearKey: 'y', createdBy: {} });
  progress = reduceQuestProgress(chain, getDefaultProgress(chain), 'success'); progress = reduceQuestProgress(chain, progress, 'break'); assert.equal(progress.current, 0); assert.equal(progress.best, 1);
  const sketch = createQuestEventDocument({ type: "The Scribe's Sketch", classId: 'c', dateKey: '2026-09-01', schoolYearKey: 'y', createdBy: {} });
  progress = reduceQuestProgress(sketch, getDefaultProgress(sketch), { step: 0 }); assert.equal(progress.current, 1);
  const saga = createQuestEventDocument({ type: 'Five-Sentence Saga', classId: 'c', dateKey: '2026-09-01', schoolYearKey: 'y', createdBy: {} });
  progress = reduceQuestProgress(saga, getDefaultProgress(saga), { type: 'next', index: 0, text: '<script>' }); assert.equal(progress.sentences[0], '<script>'); assert.equal(progress.current, 1);
});

test('modifier precedence is deterministic', () => {
  const modifier = resolveDailyModifier([{ type: 'Reason Bonus Day', details: { reason: 'teamwork' } }, { type: '2x Star Day' }]);
  assert.equal(modifier.type, 'double_star_day'); assert.equal(applyDailyModifier(1, 'teamwork', modifier), 2);
});

test('standard modifiers are school-wide and validate without a class', () => {
  for (const type of ['2x Star Day', 'Reason Bonus Day', 'double_star_day', 'reason_bonus_day']) {
    assert.equal(isSchoolWideModifierType(type), true);
  }
  assert.equal(isSchoolWideModifierType('Vocabulary Vault'), false);
  assert.equal(isSchoolWideModifierType(''), false);
  const schoolWide = createQuestEventDocument({ type: '2x Star Day', dateKey: '2026-09-01', schoolYearKey: '2026-27', createdBy: { uid: 'teacher' } });
  assert.equal(schoolWide.classId, null);
  assert.equal(validateQuestEvent(schoolWide).valid, true);
});

test('growth spotlight is dignity-first and seeded order is stable', () => {
  const card = buildGrowthSpotlight({ id: 's1', name: 'Maria' }, { currentLogs: [], previousLogs: [], attendedLessons: [] });
  assert.equal(card.key, 'special_part'); assert.match(card.publicText, /Maria/);
  assert.deepEqual(seededShuffle([1, 2, 3], 'same'), seededShuffle([1, 2, 3], 'same'));
});

test('growth garden keeps class scores private and reveals the pathfinder without ranks', () => {
  const sequence = buildGrowthPublicSequence({
    classes: [{ id: 'class-a', name: 'Pre-Junior A', score: 42, rank: 1, progress: 88, topSkill: 'teamwork' }],
    pathfinderId: 'class-a',
    classId: 'class-a',
    monthKey: '2026-08'
  });
  assert.equal(sequence.garden[0].isPathfinder, true);
  assert.equal('score' in sequence.garden[0], false);
  assert.equal('rank' in sequence.garden[0], false);
});

test('canonical winners do not crown zero-data students', () => {
  const result = chooseCanonicalWinners({ studentResults: [{ id: 'a', score: 0 }, { id: 'b', score: 0 }] });
  assert.equal(result.collectiveClose, true); assert.equal(result.prodigyWinners.length, 0);
});

test('persisted class ranks keep the live Team Quest ranks and reveal order', () => {
  // Live queue: worst first, ranks from progress toward each class's own goal.
  const liveQueue = [
    { id: 'big', score: 500, progress: 60, rank: 2 },
    { id: 'small', score: 200, progress: 200, rank: 1 },
  ];
  const result = chooseCanonicalWinners({ classResults: liveQueue });
  assert.equal(result.classWinner.id, 'small');
  assert.deepEqual(result.classResults.map((item) => [item.id, item.rank]), [['big', 2], ['small', 1]]);
});

test('unranked class results rank by progress, not raw stars, with rank 1 as winner', () => {
  const result = chooseCanonicalWinners({ classResults: [
    { id: 'big', score: 500, progress: 60 },
    { id: 'small', score: 200, progress: 200 },
  ] });
  assert.equal(result.classWinner.id, 'small');
  assert.equal(result.classResults.at(-1).rank, 1);
});

test('podium student ties ignore the academic average, matching the live reveal', () => {
  const result = chooseCanonicalWinners({ studentResults: [
    { id: 'a', score: 10, count3: 1, count2: 0, uniqueReasons: 2, academicAvg: 90 },
    { id: 'b', score: 10, count3: 1, count2: 0, uniqueReasons: 2, academicAvg: 50 },
    { id: 'c', score: 3 },
  ] });
  assert.deepEqual(result.prodigyWinners.map((item) => item.id).sort(), ['a', 'b']);
  assert.equal(result.studentResults.at(-1).rank, 1);
  assert.equal(result.studentResults[0].id, 'c');
});

test('live student queue ranks (with stats) are preserved in the snapshot', () => {
  const result = chooseCanonicalWinners({ studentResults: [
    { id: 'p', rank: 3, score: 1, stats: { count3: 0 } },
    { id: 'q', rank: 1, score: 5, stats: { count3: 1 } },
    { id: 'r', rank: 1, score: 5, stats: { count3: 1 } },
  ] });
  assert.deepEqual(result.prodigyWinners.map((item) => item.id), ['q', 'r']);
  assert.deepEqual(result.studentResults[1].stats, { count3: 1 });
});
});

describe('Special quest view', () => {
const count = (html, needle) => html.split(needle).length - 1;

test('reaching the goal leaves the quest ready for its reward, not finished', () => {
    assert.equal(questRunPhase({ status: 'active', progress: { completed: false } }), 'active');
    assert.equal(questRunPhase({ status: 'active', progress: { completed: true } }), 'ready');
    assert.equal(questRunPhase({ status: 'completed', progress: { completed: true } }), 'completed');
    assert.equal(questRunPhase({ status: 'reversed', progress: { completed: true } }), 'reversed');
    assert.equal(questRunPhase({ status: 'reversing', progress: { completed: true } }), 'reversing');
    assert.match(questControlsHtml('vocabulary_vault', 'reversing'), /Finish Undo/);
    assert.match(questControlsHtml('vocabulary_vault', 'ready'), /press Complete Quest/);
});

test('the boards read the same fields the quest engine writes', () => {
    const sketch = reduceQuestProgress({ type: 'scribes_sketch' }, {}, { step: 2 });
    assert.deepEqual(litPieces('scribes_sketch', sketch, 4), [false, false, true, false]);
    let chain = {};
    for (const action of ['success', 'success', 'success', 'break', 'success']) chain = reduceQuestProgress({ type: 'unbroken_chain' }, chain, action);
    const html = questBoardHtml('unbroken_chain', chain, chain.target);
    assert.match(html, /Best chain: 3/);
    assert.equal(count(html, 'is-lit'), 1);
});

test('only the piece just won pops', () => {
    const before = litPieces('vocabulary_vault', { current: 2 }, 5);
    assert.equal(count(questBoardHtml('vocabulary_vault', { current: 3 }, 5, { previous: before }), 'is-new'), 1);
    assert.equal(count(questBoardHtml('vocabulary_vault', { current: 3 }, 5), 'is-new'), 0);
});

test('the children the teacher unticked stay unticked after the next step', () => {
    const merged = mergeRunUpdate({ finalRecipientIds: ['a'] }, { status: 'active', finalRecipientIds: ['a', 'b'], progress: { current: 2 } });
    assert.deepEqual(merged.finalRecipientIds, ['a']);
    assert.equal(merged.progress.current, 2);
    const paying = mergeRunUpdate({ finalRecipientIds: ['a'] }, { status: 'active', finalRecipientIds: ['b'], rewardSummary: { startedPaying: true } });
    assert.deepEqual(paying.finalRecipientIds, ['b'], 'once paying begins the saved list wins');
});

test('the projector never shows sentences, and names are escaped', () => {
    const progress = { current: 1, sentences: ['Once <b>upon</b> a time'] };
    assert.match(questBoardHtml('five_sentence_saga', progress, 5), /Once &lt;b&gt;upon/);
    assert.doesNotMatch(questStageHtml({ type: 'five_sentence_saga', title: 'Saga', prompt: '', progress, target: 5 }), /Once|<button|<input/);
    assert.doesNotMatch(questRecipientHtml({ id: 'x', name: '<img src=x>' }), /<img src=x>/);
});
});

describe('Bounty audience', () => {
const students = new Map([
    ['a', { id: 'a', guildId: 'owl_wisdom' }],
    ['b', { id: 'b', guildId: 'dragon_flame' }],
    ['c', { id: 'c', guildId: 'owl_wisdom' }]
]);

test('old bounties without an audience stay whole-class', () => {
    assert.equal(normalizeAudience({ title: 'x' }).kind, 'class');
    assert.equal(bountyStarsFromAward({}, 3, null, students), 3);
    assert.equal(describeAudience({}).short, 'Whole class');
});

test('a guild bounty only counts its own heroes', () => {
    const bounty = { audience: { kind: 'guild', guildId: 'owl_wisdom' } };
    assert.equal(audienceIncludes(bounty, students.get('a')), true);
    assert.equal(audienceIncludes(bounty, students.get('b')), false);
    assert.equal(bountyStarsFromAward(bounty, 1, ['b'], students), 0);
    assert.equal(bountyStarsFromAward(bounty, 3, ['a', 'b', 'c'], students), 2);
    assert.equal(bountyStarsFromAward(bounty, 2, null, students), 0);
});

test('a chosen-heroes bounty counts only the picked heroes', () => {
    const bounty = { audience: { kind: 'heroes', studentIds: ['b', 'c', 'c'] } };
    assert.deepEqual(normalizeAudience(bounty).studentIds, ['b', 'c']);
    assert.equal(bountyStarsFromAward(bounty, 1.5, ['c'], students), 1.5);
    assert.equal(bountyStarsFromAward(bounty, 1, ['a'], students), 0);
    assert.equal(describeAudience(bounty).short, '2 heroes');
});

test('an empty heroes list falls back to whole class', () => {
    assert.equal(normalizeAudience({ audience: { kind: 'heroes', studentIds: [] } }).kind, 'class');
});

test('group targets scale with the group share', () => {
    assert.equal(audienceShare(5, 20), 0.25);
    assert.equal(audienceShare(1, 20), 0.2);
    assert.equal(audienceShare(0, 0), 1);
});
});

describe('Team maker', () => {
function seeded(seed = 7) {
    let s = seed;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

const GUILDS = ['dragon', 'grizzly', 'owl', 'phoenix'];
const heroes = (n) => Array.from({ length: n }, (_, i) => ({ id: `h${i}`, guildId: GUILDS[i % 4], stars: (i * 7) % 13 }));

test('team count stays between 2 and 6 and never above the children here', () => {
    assert.equal(clampTeamCount(9, 20), 6);
    assert.equal(clampTeamCount(1, 20), 2);
    assert.equal(clampTeamCount(5, 3), 3);
    assert.equal(clampTeamCount(3, 1), 0);
    assert.equal(suggestTeamCount(13), 3);
    assert.equal(suggestTeamCount(5), 2);
});

test('every child lands in exactly one team and sizes differ by at most one', () => {
    for (const mode of ['guild', 'stars', 'random']) {
        const { teams } = makeTeams({ heroes: heroes(14), count: 4, mode, rng: seeded(3) });
        assert.equal(teams.length, 4);
        const all = teams.flat();
        assert.equal(all.length, 14);
        assert.equal(new Set(all).size, 14);
        const sizes = teams.map((t) => t.length);
        assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, `${mode}: ${sizes}`);
    }
});

test('mixing the guilds spreads each guild across the teams', () => {
    const { teams } = makeTeams({ heroes: heroes(16), count: 4, mode: 'guild', rng: seeded(11) });
    const byId = new Map(heroes(16).map((h) => [h.id, h]));
    teams.forEach((team) => {
        const guilds = new Set(team.map((id) => byId.get(id).guildId));
        assert.equal(guilds.size, 4);
    });
});

test('balancing by stars keeps team totals close', () => {
    const list = heroes(15);
    const { teams } = makeTeams({ heroes: list, count: 3, mode: 'stars', rng: seeded(5) });
    const byId = new Map(list.map((h) => [h.id, h]));
    const totals = teams.map((t) => t.reduce((s, id) => s + byId.get(id).stars, 0));
    assert.ok(Math.max(...totals) - Math.min(...totals) <= 12, `totals ${totals}`);
});

test('"never the same pairs" keeps last time\'s partners apart when it can', () => {
    const list = heroes(12);
    const last = [['h0', 'h1', 'h2'], ['h3', 'h4', 'h5'], ['h6', 'h7', 'h8'], ['h9', 'h10', 'h11']];
    for (const mode of ['random', 'guild', 'stars']) {
        const { teams, repeats } = makeTeams({ heroes: list, count: 4, mode, avoidPairs: true, pastSets: [last], rng: seeded(2) });
        assert.equal(repeats, 0, `${mode} kept ${repeats} pairs`);
        assert.equal(countRepeatPairs(teams, last), 0);
    }
});

test('saved teams: today only, old ones move into history', () => {
    assert.deepEqual(normalizeTeamMaker(null), { current: null, history: [] });
    const first = recordTeams(null, { teams: [['a', 'b'], ['c', 'd']], mode: 'guild', dateKey: '04-10-2026', madeAt: 1 });
    assert.deepEqual(teamsForDay(first, '04-10-2026').teams, [['a', 'b'], ['c', 'd']]);
    assert.equal(teamsForDay(first, '05-10-2026'), null);
    const second = recordTeams(first, { teams: [['a', 'c'], ['b', 'd']], mode: 'random', dateKey: '05-10-2026', madeAt: 2 });
    const third = recordTeams(second, { teams: [['a', 'd'], ['b', 'c']], mode: 'stars', dateKey: '06-10-2026', madeAt: 3 });
    assert.deepEqual(pastTeamSets(third), [[['a', 'd'], ['b', 'c']], [['a', 'c'], ['b', 'd']]]);
    assert.equal(normalizeTeamMaker(third).history.length, 2);
});

test('describe and move heroes by hand', () => {
    const byId = { a: { stars: 3, guildId: 'owl' }, b: { stars: 2, guildId: 'owl' }, c: { stars: 1 } };
    const d = describeTeams([['a', 'b'], ['c']], byId);
    assert.equal(d[0].stars, 5);
    assert.deepEqual(d[0].guilds, { owl: 2 });
    assert.equal(d[1].banner.key, TEAM_BANNERS[1].key);
    assert.deepEqual(moveHero([['a', 'b'], ['c']], 'b', 1), [['a'], ['c', 'b']]);
});

test('a class can rename its teams and change their icons; the colours stay', async () => {
    const { teamBanner, setTeamLook, normalizeTeamLooks, cleanTeamName, TEAM_ICONS } = await import('../features/teamMakerCore.mjs');
    assert.equal(teamBanner(0).name, 'Coral Foxes');
    const looks = setTeamLook(null, 1, { name: '  The   Comets <b> ', emoji: '☄️' });
    assert.deepEqual(looks[1], { name: 'The Comets b', emoji: '☄️' });
    const b = teamBanner(1, looks);
    assert.equal(b.name, 'The Comets b');
    assert.equal(b.short, 'The Comets b');
    assert.equal(b.emoji, '☄️');
    assert.equal(b.primary, teamBanner(1).primary, 'colours never change');
    assert.equal(teamBanner(0, looks).name, 'Coral Foxes', 'other teams keep their defaults');
    assert.equal(teamBanner(7, looks).name, 'The Comets b', 'slots wrap like the banners');
    assert.equal(setTeamLook(looks, 1, { emoji: '🐉' })[1].emoji, '', 'unlisted icons are refused');
    assert.equal(cleanTeamName('x'.repeat(40)).length, 18);
    assert.equal(normalizeTeamLooks('junk').length, 6);
    assert.ok(TEAM_ICONS.every((ic) => !['🔥', '🐻', '🦉', '🦅', '🐉'].includes(ic)), 'never a guild emblem or the Dragon');
});
});
