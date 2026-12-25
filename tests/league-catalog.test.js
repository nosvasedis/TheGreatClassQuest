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

test('league picker: every league hangs once, in its stage, with its own classes', async () => {
  const { QUEST_LEAGUE_DEFINITIONS } = await import('../constants.js');
  const { bannerParties, leaguePickerFollowHtml, renderLeaguePickerHtml } = await import('../ui/modals/leaguePickerView.mjs');
  const classes = [
    { id: '1', name: 'Zebras', questLevel: 'A', logo: '🦓' }, { id: '2', name: 'Bears', questLevel: 'A', logo: '🐻' },
    { id: '3', name: 'Owls', questLevel: 'A', logo: '🦉' }, { id: '4', name: 'Foxes', questLevel: 'A', logo: '🦊' },
    { id: '5', name: 'Cats', questLevel: 'A', logo: '🐱' }, { id: '6', name: '<b>Ants</b>', questLevel: 'B', logo: '🐜' },
  ];
  const mine = new Set(['1', '6']);
  const html = renderLeaguePickerHtml({ definitions: QUEST_LEAGUE_DEFINITIONS, currentLeague: 'A', classes, mine });
  for (const { name, pickerTheme } of QUEST_LEAGUE_DEFINITIONS) {
    assert.equal(html.split(`data-league="${name}"`).length, 2, name);
    assert.match(html, new RegExp(`lp-banner--${pickerTheme}[ "]`));
  }
  assert.equal(html.split('aria-pressed="true"').length, 2);
  assert.equal(html.split('class="lp-rolled"').length - 1, 5, 'leagues without classes hang rolled up');
  assert.match(html, /aria-label="League A, ages 9–10, 5 classes, 1 yours, showing now"/);
  assert.doesNotMatch(html, /undefined|<b>Ants/);

  const parties = bannerParties(classes, 'A', mine);
  assert.equal(parties.shown[0].name, 'Zebras', "the teacher's own class comes first");
  assert.deepEqual([parties.shown.length, parties.more, parties.count, parties.own], [3, 2, 5, 1]);
  assert.equal(bannerParties(classes.slice(0, 4), 'A', mine).more, 0, 'four fit without a +N');

  assert.equal(leaguePickerFollowHtml({ activeClass: null, peeking: false }), '');
  assert.match(leaguePickerFollowHtml({ activeClass: classes[0], peeking: false }), /Zebras<\/b> races in League A/);
  assert.match(leaguePickerFollowHtml({ activeClass: classes[0], peeking: true }), /league-match-active-btn[\s\S]*Back to Zebras/);
});

test('league picker: repeatable, silent, and the league changes only once the sheet has gone', () => {
  const sheet = read('ui/modals/leagueSheet.js');
  const open = sheet.slice(sheet.indexOf('export function openLeagueSheet'), sheet.indexOf('export function closeLeagueSheet'));
  const unlock = open.indexOf("classList.remove('is-selecting')");
  assert.ok(unlock >= 0 && unlock < open.indexOf('paint()'), 'reopening must clear the prior selection lock');
  assert.doesNotMatch(sheet, /playSound/);
  assert.match(sheet, /waiting = \(\) => state\.setLeaderboardLeagueOverride\(league\)/);
  assert.match(read('ui/modals/base.js'), /import\('\.\/leagueSheet\.js'\), loadLeagueControlStyles\(\)/);

  const template = read('templates/modals/base.js');
  for (const id of ['league-picker-modal', 'league-picker-list', 'league-picker-close-btn', 'league-picker-title']) {
    assert.equal(template.split(`id="${id}"`).length, 2, id);
  }
  const css = read('styles/modals.css');
  for (const theme of ['pre-junior', 'junior-a', 'junior-b', 'a', 'b', 'c', 'd']) {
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
