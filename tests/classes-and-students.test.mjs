import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { addMinutesToClock, changedFields, clockToMinutes, formatDayList, formatDuration, formatScheduleSummary, leagueChangeNote, lessonMinutes, matchingDayPreset, normalizeDays, validateCharter } from '../features/classCharterCore.mjs';
import { buildClassRosterView, filterRosterHeroes, initialsFor, occasionSuffix, sortRosterHeroes } from '../features/classRosterCore.mjs';
import { clockLabel, columnsFor, dayRoad, foldName, gridStep, lessonNow, matchesName, nextLessonDays, nextLessonLabel, typeAhead, unfurlFrames } from '../features/classSkyCore.mjs';
import { filterAlbum, nextRowIndex, openStudentOf, plainLetters, waitingFor } from '../ui/tabs/studentAlbum.mjs';
import { readFileSync } from './helpers/source.mjs';

describe('Class charter', () => {
test('clock helpers', () => {
    assert.equal(clockToMinutes('17:30'), 1050);
    assert.equal(clockToMinutes('9:05'), 545);
    assert.equal(clockToMinutes('25:00'), null);
    assert.equal(clockToMinutes(''), null);
    assert.equal(lessonMinutes('17:00', '18:30'), 90);
    assert.equal(lessonMinutes('18:30', '17:00'), null);
    assert.equal(formatDuration(90), '1 h 30 min');
    assert.equal(formatDuration(45), '45 min');
    assert.equal(formatDuration(120), '2 h');
    assert.equal(addMinutesToClock('17:00', 90), '18:30');
    assert.equal(addMinutesToClock('23:30', 90), '23:59');
    assert.equal(addMinutesToClock('', 60), '');
});

test('days are Monday-first and read naturally', () => {
    assert.deepEqual(normalizeDays(['0', '3', '1', '3']), ['1', '3', '0']);
    assert.equal(formatDayList(['3', '1']), 'Mon & Wed');
    assert.equal(formatDayList(['1', '3', '5']), 'Mon, Wed & Fri');
    assert.equal(formatDayList(['2']), 'Tuesday');
    assert.equal(matchingDayPreset(['4', '2']), 'tue-thu');
    assert.equal(matchingDayPreset(['1']), null);
});

test('schedule summary', () => {
    assert.equal(formatScheduleSummary({ days: ['1', '3'], timeStart: '17:00', timeEnd: '18:30' }), 'Meets Mon & Wed · 17:00–18:30 (1 h 30 min)');
    assert.equal(formatScheduleSummary({}), 'No lesson days or times set yet.');
    assert.equal(formatScheduleSummary({ days: ['5'] }), 'Meets Friday');
    assert.equal(formatScheduleSummary({ timeStart: '10:00', timeEnd: '11:00' }), 'No lesson days set · 10:00–11:00 (1 h)');
});

test('validation', () => {
    assert.equal(validateCharter({ name: 'Owls', questLevel: 'B' }).ok, true);
    const bad = validateCharter({ name: ' ', questLevel: '', timeStart: '18:00', timeEnd: '17:00' });
    assert.equal(bad.ok, false);
    assert.ok(bad.errors.name && bad.errors.level && bad.errors.time);
    assert.match(validateCharter({ name: 'x', questLevel: 'B', timeStart: '17:00' }).errors.time, /ends/);
});

test('change tracking ignores day order and surrounding spaces', () => {
    const original = { name: 'Owls', questLevel: 'B', logo: '🦉', scheduleDays: ['3', '1'], timeStart: '17:00', timeEnd: '18:00' };
    assert.deepEqual(changedFields(original, { ...original, name: ' Owls ', scheduleDays: ['1', '3'] }), []);
    assert.deepEqual(changedFields(original, { ...original, questLevel: 'C', timeEnd: '18:30' }), ['questLevel', 'timeEnd']);
});

test('league note only when the league moves', () => {
    assert.equal(leagueChangeNote('B', 'B'), '');
    assert.equal(leagueChangeNote('', 'B'), '');
    assert.match(leagueChangeNote('B', 'C'), /C Team Quest map/);
});
});

describe('Class logos', () => {
const ORIGINAL_CLASS_LOGOS = [
    '⭐', '🚀', '💡', '🏆', '📚', '🧭', '🧪', '🧠', '🧩', '🗺️',
    '🦁', '🐲', '🦄', '🤖', '👑', '💎', '🎨', '💻', '📈', '🌍',
    '🔭', '🦉', '🦊', '💥', '✨', '⚡', '🖋️', '📖', '🍎', '🥇',
    '🌲', '🌊', '🌋', '🍄', '💍', '🛡️', '⚔️', '🏹', '🔮', '💰',
    '⚙️', '🕰️', '🔬', '🔱', '⚓', '🔔', '🦖', '🦕', '🌈', '🌙',
    '☀️', '☁️', '🗝️', '🗻', '🌃', '🌆', '🏙️', '🏰', '🛸',
    '🪐', '🌌', '🧬', '🧙', '🧚', '🐢', '🦋', '🌵', '🍁', '🐚',
    '🌠', '👾', '📜', '⚗️', '🏺', '🧞', '🧜‍♀️', '🦅', '🐺', '⚛️',
    '🌱', '⏳', '🐼', '🐨', '🦡', '🦔', '🦚', '🪁', '🪀', '🧮', '🧲'
];

function stripVariantSelectors(value) {
    return [...String(value)].filter((char) => char.codePointAt(0) !== 0xFE0F).join('');
}

test('class logos are grouped, unique, and keep every original emblem', async () => {
    const {
        classLogoCategories,
        classLogos,
        filterClassLogoCatalog,
        isKnownClassLogo
    } = await import('../classLogos.js');

    assert.ok(Array.isArray(classLogoCategories));
    assert.ok(classLogoCategories.length >= 8);

    const seenIds = new Set();
    const seenEmojis = new Set();
    const seenNormalized = new Set();
    const flat = [];

    for (const category of classLogoCategories) {
        assert.equal(typeof category.id, 'string');
        assert.equal(typeof category.label, 'string');
        assert.equal(typeof category.icon, 'string');
        assert.ok(Array.isArray(category.items));
        assert.ok(category.items.length >= 8, `${category.id} should have a useful set of emblems`);
        assert.equal(seenIds.has(category.id), false, `duplicate category id: ${category.id}`);
        seenIds.add(category.id);

        for (const item of category.items) {
            assert.equal(typeof item.emoji, 'string');
            assert.ok(item.emoji.length > 0);
            assert.equal(typeof item.name, 'string');
            assert.ok(item.name.length > 1);
            assert.ok(Array.isArray(item.keywords));
            assert.equal(seenEmojis.has(item.emoji), false, `duplicate emblem: ${item.emoji}`);
            seenEmojis.add(item.emoji);
            const normalized = stripVariantSelectors(item.emoji);
            assert.equal(seenNormalized.has(normalized), false, `duplicate after normalizing ${item.emoji}`);
            seenNormalized.add(normalized);
            flat.push(item.emoji);
        }
    }

    assert.deepEqual(classLogos, flat);
    assert.ok(classLogos.length >= 240, `expected a much larger catalog, got ${classLogos.length}`);

    for (const logo of ORIGINAL_CLASS_LOGOS) {
        assert.equal(classLogos.includes(logo), true, `missing original emblem: ${logo}`);
        assert.equal(isKnownClassLogo(logo), true);
    }

    const dragons = filterClassLogoCatalog('dragon');
    const dragonEmojis = dragons.flatMap((category) => category.items.map((item) => item.emoji));
    assert.ok(dragonEmojis.includes('🐲'));
    assert.ok(dragonEmojis.includes('🐉'));

    const onlyCreatures = filterClassLogoCatalog('', 'creatures');
    assert.equal(onlyCreatures.length, 1);
    assert.equal(onlyCreatures[0].id, 'creatures');

    const empty = filterClassLogoCatalog('zzzz-no-such-emblem');
    assert.deepEqual(empty, []);
});

test('constants still expose the class logo catalog', async () => {
    const constants = await import('../constants.js');
    assert.ok(Array.isArray(constants.classLogos));
    assert.ok(constants.classLogos.length >= 240);
    assert.equal(typeof constants.filterClassLogoCatalog, 'function');
    assert.equal(typeof constants.isKnownClassLogo, 'function');
    assert.ok(Array.isArray(constants.classLogoCategories));
});
});

describe('Class roster', () => {
const students = [
    { id: 'a', name: 'Zoe Pappa', guildId: 'owl_wisdom', birthday: '2016-03-14' },
    { id: 'b', name: 'Ánna Nikolaou', guildId: 'owl_wisdom' },
    { id: 'c', name: 'Nikos', guildId: 'dragon_flame', nameday: '--03-14' },
    { id: 'd', name: 'Maria', enrollmentStatus: 'inactive' },
    { id: 'e', name: 'Eleni' }
];
const scores = new Map([
    ['a', { monthlyStars: 7, totalStars: 30, gold: 12 }],
    ['b', { monthlyStars: 7, totalStars: 20, gold: 5 }],
    ['c', { monthlyStars: 3.5, totalStars: 10, gold: 1 }]
]);
const today = new Date(2026, 2, 14);

test('builds an alphabetical roster without inactive students', () => {
    const view = buildClassRosterView({ students, scores, today });
    assert.deepEqual(view.heroes.map((h) => h.id), ['b', 'e', 'c', 'a']);
    assert.equal(view.totals.count, 4);
    assert.equal(view.totals.monthly, 17.5);
    assert.equal(view.totals.gold, 18);
});

test('uses competition ranking and skips heroes without stars', () => {
    const view = buildClassRosterView({ students, scores, today });
    const rank = Object.fromEntries(view.heroes.map((h) => [h.id, h.rank]));
    assert.deepEqual(rank, { a: 1, b: 1, c: 3, e: null });
    assert.deepEqual(view.podium.map((h) => h.id), ['b', 'a', 'c']);
    assert.equal(view.maxMonthly, 7);
});

test('growth mode never ranks or builds a podium', () => {
    const view = buildClassRosterView({ students, scores, today, gentle: true });
    assert.ok(view.heroes.every((h) => h.rank === null));
    assert.deepEqual(view.podium, []);
});

test('flags birthdays, namedays, and the latest Hero of the Day', () => {
    const view = buildClassRosterView({ students, scores, today, heroStudentId: 'c' });
    const byId = Object.fromEntries(view.heroes.map((h) => [h.id, h]));
    assert.equal(byId.a.isBirthday, true);
    assert.equal(byId.c.isNameday, true);
    assert.equal(byId.c.isHero, true);
    assert.deepEqual(view.celebrations.map((h) => h.id).sort(), ['a', 'c']);
    assert.equal(occasionSuffix(today), '-03-14');
});

test('counts guild members, most first', () => {
    const view = buildClassRosterView({ students, scores, today });
    assert.deepEqual(view.guilds, [{ guildId: 'owl_wisdom', count: 2 }, { guildId: 'dragon_flame', count: 1 }]);
});

test('uses the injected gold function', () => {
    const view = buildClassRosterView({ students, scores, today, goldFor: (s) => (s.gold || 0) * 2 });
    assert.equal(view.totals.gold, 36);
});

test('sorts, filters (accent-insensitive), and builds initials', () => {
    const view = buildClassRosterView({ students, scores, today });
    assert.deepEqual(sortRosterHeroes(view.heroes, 'stars').map((h) => h.id), ['b', 'a', 'c', 'e']);
    assert.deepEqual(filterRosterHeroes(view.heroes, 'anna').map((h) => h.id), ['b']);
    assert.equal(filterRosterHeroes(view.heroes, '  ').length, 4);
    assert.equal(initialsFor('Zoe Pappa'), 'ZP');
    assert.equal(initialsFor(''), '?');
});

test('summarises a hero month from award logs', async () => {
    const { buildHeroMonthSummary } = await import('../features/classRosterCore.mjs');
    const logs = [
        { studentId: 'a', reason: 'teamwork', stars: 2, date: '03-09-2026' },
        { studentId: 'a', reason: 'focus', stars: 1, date: '10-09-2026' },
        { studentId: 'a', reason: 'teamwork', stars: 1, date: '12-09-2026' },
        { studentId: 'a', reason: 'peer_boon', stars: 0.5, date: '12-09-2026' },
        { studentId: 'a', reason: 'wheel_fortune', stars: 0, date: '14-09-2026', hidden: true },
        { studentId: 'b', reason: 'respect', stars: 3, date: '12-09-2026' }
    ];
    const s = buildHeroMonthSummary({ logs, studentId: 'a', isVisible: (l) => !l.hidden, recentLimit: 2 });
    assert.deepEqual(s.virtues, [
        { key: 'teamwork', stars: 3 }, { key: 'creativity', stars: 0 }, { key: 'respect', stars: 0 }, { key: 'focus', stars: 1 }
    ]);
    assert.equal(s.virtueMax, 3);
    assert.deepEqual(s.extras, [{ reason: 'peer_boon', stars: 0.5 }]);
    assert.equal(s.peerBoons, 1);
    assert.equal(s.count, 4);
    assert.deepEqual(s.recent.map((r) => r.date), ['12-09-2026', '12-09-2026']);
});

test('resolves Teacher Boon status by the real rules', async () => {
    const { resolveTeacherBoonStatus } = await import('../features/classRosterCore.mjs');
    const early = new Date(2026, 8, 10);
    const late = new Date(2026, 8, 25); // September has 30 days → window opens on the 24th
    assert.equal(resolveTeacherBoonStatus({ today: early }).state, 'closed');
    assert.equal(resolveTeacherBoonStatus({ today: early }).opensOn.getDate(), 24);
    assert.equal(resolveTeacherBoonStatus({ today: late }).state, 'open');
    assert.equal(resolveTeacherBoonStatus({ today: late, boon: { studentId: 'a' }, studentId: 'a' }).state, 'received');
    assert.equal(resolveTeacherBoonStatus({ today: late, boon: { studentId: 'b' }, studentId: 'a' }).state, 'given_to_other');
});

test('pickBestTest ignores dictations and unreadable scores', async () => {
    const { pickBestTest } = await import('../features/classRosterCore.mjs');
    const pf = (s) => s.p;
    assert.equal(pickBestTest([{ type: 'dictation', p: 99 }], pf), null);
    const best = pickBestTest([{ type: 'test', p: 60, t: 'a' }, { type: 'test', p: 91.6, t: 'b' }, { type: 'test', p: null }], pf);
    assert.equal(best.score.t, 'b');
    assert.equal(best.percent, 92);
});
});

describe('Class sky', () => {
test('a lesson is soon, live with minutes left, or done', () => {
    assert.deepEqual(lessonNow(960, 1020, 950), { status: 'soon', left: 10, progress: 0 });
    assert.deepEqual(lessonNow(960, 1020, 1005), { status: 'live', left: 15, progress: 0.75 });
    assert.equal(lessonNow(960, 1020, 1021).status, 'done');
    assert.equal(lessonNow(null, null, 1000).status, 'today');
    assert.equal(lessonNow(960, null, 1000).status, 'today');
});

test('the sun sits on the live lesson, between lessons, or past the last one', () => {
    const lessons = [{ id: 'a', start: 960, end: 1020 }, { id: 'b', start: 1080, end: 1140 }];
    const at = (now) => dayRoad(lessons, now);
    assert.deepEqual(at(970).beads.map((b) => b.x), [25, 75]);
    assert.equal(at(970).sun, 25);
    assert.equal(at(1050).sun, 50);
    assert.ok(at(900).sun < 25 && at(900).sun >= 0);
    assert.ok(at(1200).sun > 75 && at(1200).sun <= 100);
    assert.deepEqual(dayRoad([], 900), { beads: [], sun: null });
});

test('the next lesson is looked up only until every class has one', () => {
    let asked = 0;
    const from = new Date(2026, 11, 24);
    const found = nextLessonDays(['a', 'b'], (d) => {
        asked++;
        if (d.getDate() === 25) return [{ id: 'a' }, { id: 'other' }];
        return d.getDate() === 27 ? [{ id: 'a' }, { id: 'b' }] : [];
    }, from);
    assert.equal(asked, 3);
    assert.equal(found.get('a').date.getDate(), 25);
    assert.equal(found.get('b').date.getDate(), 27);
    assert.equal(nextLessonDays(['a'], () => [], from, 5).size, 0);
});

test('next lesson words', () => {
    const from = new Date(2026, 11, 24, 23, 30);
    assert.equal(nextLessonLabel(new Date(2026, 11, 25, 12), 1020, from), 'Tomorrow 17:00');
    assert.equal(nextLessonLabel(new Date(2026, 11, 28, 12), 1020, from), 'Mon 17:00');
    assert.equal(nextLessonLabel(new Date(2027, 0, 7, 12), 1020, from), 'Thu 7 Jan 17:00');
    assert.equal(nextLessonLabel(new Date(2026, 11, 28, 12), null, from), 'Mon');
    assert.equal(clockLabel(545), '09:05');
});

test('names are found without accents, in Greek too', () => {
    assert.equal(foldName('Οι Ήρωες'), 'οι ηρωεσ');
    assert.ok(matchesName(foldName('The B Ghosts League B'), 'gho b'));
    assert.ok(!matchesName(foldName('The B Ghosts'), 'crown'));
    const names = ['The A Crowns', 'The B Explorers', 'The B Ghosts'].map(foldName);
    assert.equal(typeAhead(names, 'g'), 2);
    assert.equal(typeAhead(names, 'xpl'), 1);
    assert.equal(typeAhead(names, 'zz'), -1);
    assert.equal(typeAhead(names, ''), -1);
});

test('arrow keys walk the grid and leave it only at the top', () => {
    assert.equal(gridStep(0, 'ArrowRight', 2, 5), 1);
    assert.equal(gridStep(0, 'ArrowDown', 2, 5), 2);
    assert.equal(gridStep(3, 'ArrowDown', 2, 5), 4, 'a short last row still catches the step');
    assert.equal(gridStep(4, 'ArrowDown', 2, 5), 4);
    assert.equal(gridStep(1, 'ArrowUp', 2, 5), -1);
    assert.equal(gridStep(4, 'Home', 2, 5), 0);
    assert.equal(gridStep(0, 'End', 2, 5), 4);
    assert.equal(columnsFor(5, 1366), 2);
    assert.equal(columnsFor(11, 1366), 3);
    assert.equal(columnsFor(11, 1024), 2);
});

test('the sheet starts as the pill, ends exactly in place and barely overshoots', () => {
    const open = unfurlFrames({ fromX: 0.3 });
    assert.equal(open[0].x, 0.3);
    assert.ok(open[0].y > 0 && open[0].y < 0.1);
    assert.deepEqual([open.at(-1).x, open.at(-1).y], [1, 1]);
    assert.ok(open.every((f) => f.x > 0 && f.y > 0 && f.x < 1.04 && f.y < 1.06));
    assert.ok(open.some((f) => f.y > 1.005), 'it swings a little');
    const shut = unfurlFrames({ fromX: 0.3, closing: true });
    assert.deepEqual([shut[0].x, shut[0].y], [1, 1]);
    assert.ok(shut.every((f, i) => !i || (f.x <= shut[i - 1].x && f.y <= shut[i - 1].y)));
    assert.ok(Math.abs(shut.at(-1).x - 0.3) < 1e-9);
});
});

describe('League catalog', () => {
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
});

describe('Roster redesign', () => {
const kids = [
    { id: 'a', name: 'Ελένη Παππά', guildId: 'owl', heroClass: 'Sage' },
    { id: 'b', name: 'Zoë Hill' },
    { id: 'c', name: 'Maria-Anna Vale', guildId: 'fox' },
];

test('the album finds names without accents, by the start of any word', () => {
    assert.equal(plainLetters(' Ελένης '), 'ελενησ');
    const ids = (query) => filterAlbum(kids, { query }).map((s) => s.id);
    assert.deepEqual(ids('ελενη'), ['a']);
    assert.deepEqual(ids('zoe'), ['b']);
    assert.deepEqual(ids('anna v'), ['c']);
    assert.deepEqual(ids('ale'), []);
    assert.deepEqual(ids(''), ['a', 'b', 'c']);
});

test('"Waiting for you" follows the plan of the school', () => {
    assert.deepEqual(waitingFor(kids[1], { pendingSkillChoice: true }, { guilds: true, heroes: true }), { skill: true, guild: true, heroClass: true });
    assert.deepEqual(waitingFor(kids[1], { pendingSkillChoice: true }, {}), { skill: false, guild: false, heroClass: false });
    const waits = new Map(kids.map((s) => [s.id, waitingFor(s, null, { guilds: true, heroes: true })]));
    assert.deepEqual(filterAlbum(kids, { only: 'guild', waits }).map((s) => s.id), ['b']);
});

test('the open child stays open while in sight, else the first name opens', () => {
    assert.equal(openStudentOf(kids, kids, 'b').id, 'b');
    assert.equal(openStudentOf(kids, [kids[2]], 'b').id, 'c');
    assert.equal(openStudentOf(kids, [], 'b').id, 'b');
    assert.equal(openStudentOf([], [], 'b'), null);
});

test('arrow keys walk the names and stop at the ends', () => {
    assert.equal(nextRowIndex('ArrowDown', -1, 3), 0);
    assert.equal(nextRowIndex('ArrowDown', 2, 3), 2);
    assert.equal(nextRowIndex('ArrowUp', 0, 3), 0);
    assert.equal(nextRowIndex('End', 0, 3), 2);
    assert.equal(nextRowIndex('a', 0, 3), -1);
    assert.equal(nextRowIndex('ArrowDown', 0, 0), -1);
});
});

describe('Student edit modal', () => {
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => readFileSync(path.join(rootDir, relativePath), 'utf8');

test('guild house display keeps membership and never looks up a missing allGuilds state list', async () => {
    const { getGuildHouseDisplay } = await import('../features/guilds.js');

    const assigned = getGuildHouseDisplay('grizzly_might');
    assert.equal(assigned.assigned, true);
    assert.equal(assigned.name, 'Grizzly Might');
    assert.match(assigned.label, /Grizzly Might/);
    assert.equal(assigned.description, 'Active House Member');

    const empty = getGuildHouseDisplay(null);
    assert.equal(empty.assigned, false);
    assert.equal(empty.label, 'Unassigned');
    assert.equal(empty.description, 'No guild assigned yet');

    const modal = read('ui/modals/student.js');
    assert.doesNotMatch(modal, /allGuilds/);
});
});
