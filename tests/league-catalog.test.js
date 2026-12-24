const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('quest league catalogue exposes the complete progression and metadata', async () => {
  const constants = await import('../constants.js');
  assert.deepEqual(constants.questLeagues, [
    'Pre-Junior', 'Junior A', 'Junior B',
    'A', 'B', 'C', 'D',
  ]);
  assert.deepEqual(constants.JUNIOR_LEAGUES, [
    'Pre-Junior', 'Junior A', 'Junior B',
  ]);

  const preJunior = constants.getQuestLeagueDefinition('Pre-Junior');
  const d = constants.getQuestLeagueDefinition('D');
  assert.equal(preJunior.ageGroup, '5-7');
  assert.equal(preJunior.ageCategory, 'early');
  assert.equal(preJunior.isYoungLearner, true);
  assert.equal(d.ageGroup, '12-13');
  assert.equal(d.curriculumTier, 'd');
  // Nursery was retired (Pre-Junior now covers ages 5-7), and E, Lower and
  // Proficiency were retired: GCQ runs from Pre-Junior to D.
  for (const retired of ['Nursery', 'E', 'Lower', 'Proficiency']) {
    assert.equal(constants.getQuestLeagueDefinition(retired), null);
  }
});

test('league helpers classify early, mid, and senior levels correctly', async () => {
  const utils = await import('../utils.js');
  assert.equal(utils.getAgeGroupForLeague('Pre-Junior'), '5-7');
  assert.equal(utils.getAgeCategoryForLeague('Pre-Junior'), 'early');
  assert.equal(utils.getAgeTierForLeague('Pre-Junior'), 'junior');
  assert.equal(utils.isYoungLearnerLeague('Junior B'), true);
  assert.equal(utils.isYoungLearnerLeague('A'), false);
  assert.equal(utils.getAgeGroupForLeague('D'), '12-13');
  assert.equal(utils.getAgeTierForLeague('D'), 'senior');
  // A class still recorded in a retired league falls back gracefully.
  assert.equal(utils.getAgeTierForLeague('Proficiency'), 'senior');
});

test('returning-student progression spans every new league', async () => {
  const { getNaturalProgressionLeague } = await import('../utils/returningStudents.js');
  const pairs = [
    // Last year's Nursery children are still within Pre-Junior's ages.
    ['Nursery', 'Pre-Junior'],
    ['Pre-Junior', 'Junior A'],
    ['C', 'D'],
    ['D', null],
  ];
  for (const [current, next] of pairs) {
    assert.equal(getNaturalProgressionLeague(current), next);
  }
});

test('assessment defaults include all leagues and keep young learners gentle', async () => {
  global.localStorage = global.localStorage || {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  };
  const { normalizeAssessmentDefaultsByLeague } = await import('../features/assessmentConfig.js');
  const defaults = normalizeAssessmentDefaultsByLeague({});
  assert.deepEqual(Object.keys(defaults), [
    'Pre-Junior', 'Junior A', 'Junior B',
    'A', 'B', 'C', 'D',
  ]);
  assert.equal(defaults['Pre-Junior'].tests.mode, 'none');
  assert.equal(defaults['Pre-Junior'].dictations.mode, 'none');
  assert.equal(defaults['Junior A'].tests.maxScore, 40);
  assert.equal(defaults['Junior A'].dictations.mode, 'qualitative');
  assert.equal(defaults.D.tests.maxScore, 100);
});

test('sorting quiz uses a dedicated early pool and senior content for advanced leagues', async () => {
  const { getQuestionsForLevel } = await import('../features/guildQuiz.js');
  const preJunior = getQuestionsForLevel('Pre-Junior');
  const senior = getQuestionsForLevel('D');
  assert.ok(preJunior.length >= 7);
  assert.ok(preJunior.every((question) => question.id.startsWith('pj')));
  // A class still on the retired Nursery league gets the same early pool.
  assert.equal(getQuestionsForLevel('Nursery'), preJunior);
  assert.ok(senior.every((question) => question.id.startsWith('cd')));
});

test('league picker is themed, grouped by age stage, repeatable, and silent', async () => {
  const { QUEST_LEAGUE_DEFINITIONS } = await import('../constants.js');
  const picker = read('ui/modals/base.js');
  const pickerFunction = picker.slice(
    picker.indexOf('export async function showLeaguePicker'),
    picker.indexOf('export function showLogoPicker'),
  );
  assert.match(pickerFunction, /QUEST_LEAGUE_DEFINITIONS/);
  assert.match(pickerFunction, /renderLeaguePickerHtml/);
  assert.match(pickerFunction, /leaguePickerFollowHtml/);
  assert.match(pickerFunction, /is-selected/);
  // The picker's styles load lazily, before it opens.
  assert.match(pickerFunction, /await loadLeagueControlStyles\(\)/);

  const view = read('ui/modals/leaguePickerView.mjs');
  const renderFunction = view.slice(view.indexOf('export function renderLeaguePickerHtml'));
  assert.match(renderFunction, /LEAGUE_PICKER_STAGES/);
  assert.match(renderFunction, /ageCategory === stage\.key/);
  const cardFunction = view.slice(
    view.indexOf('export function leaguePickerCardHtml'),
    view.indexOf('export function renderLeaguePickerHtml'),
  );
  assert.match(cardFunction, /league-picker-option--\$\{definition\.pickerTheme\}/);
  assert.match(cardFunction, /lp-pennant__cloth/);
  assert.match(cardFunction, /is-current/);
  const followFunction = view.slice(
    view.indexOf('export function leaguePickerFollowHtml'),
    view.indexOf('export function leaguePickerCardHtml'),
  );
  assert.match(followFunction, /league-match-active-btn/);
  // Every league lands in exactly one stage.
  const stageKeys = ['early', 'junior', 'mid', 'senior'];
  for (const definition of QUEST_LEAGUE_DEFINITIONS) {
    assert.ok(stageKeys.includes(definition.ageCategory), `${definition.name} has a picker stage`);
  }
  const unlockIndex = pickerFunction.indexOf("list.classList.remove('is-selecting')");
  const rebuildIndex = pickerFunction.indexOf('list.innerHTML = renderLeaguePickerHtml(');
  assert.ok(unlockIndex >= 0, 'reopening must clear the prior selection lock');
  assert.ok(unlockIndex < rebuildIndex, 'the prior selection lock must clear before rebuilding buttons');
  assert.doesNotMatch(pickerFunction, /playSound/);

  const template = read('templates/modals/base.js');
  assert.match(template, /league-picker-shell[^\n]+max-w-5xl/);
  assert.match(template, /id="league-picker-list"/);
  assert.match(template, /id="league-picker-close-btn"/);

  const css = read('styles/modals.css');
  for (const theme of [
    'pre-junior', 'junior-a', 'junior-b',
    'a', 'b', 'c', 'd',
  ]) {
    assert.match(css, new RegExp(`league-picker-option--${theme}\\s*\\{`));
  }
  assert.match(read('styles/league_controls.css'), /prefers-reduced-motion: reduce/);
});

test('Quiz of the Week has its own topics to tap for every league', async () => {
  const { leagueWordTopics, leagueGrammar } = await import('../features/leagueTopics/index.mjs');
  const seen = new Set();
  for (const league of ['Pre-Junior', 'Junior A', 'Junior B', 'A', 'B', 'C', 'D']) {
    const topics = leagueWordTopics(league);
    assert.ok(topics.length >= 8, league);
    if (league !== 'Pre-Junior') assert.ok(leagueGrammar(league).fresh.length >= 3, league);
    seen.add(topics[0].words.map((w) => w.w).join());
  }
  assert.equal(seen.size, 7, 'no league borrows another league\'s words');
});
