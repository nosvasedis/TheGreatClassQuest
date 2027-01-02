import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SORTING_QUIZ_POOLS } from '../features/guildQuiz.js';
import { GUILDS } from '../features/guilds.js';
import { countMissedLessonStreak, nextScholarPath, paperDayKey, scholarCountVerdict, scholarPaperCredit, scholarTrialPath, welcomeBackStars } from '../features/heroPathCore.mjs';
import { getHeroPathUnit, HERO_SKILL_TREE } from '../features/heroSkillTree.js';
import { charmHtml } from '../features/homeCharms.mjs';
import { addLegendStep, getLegendQuest, isLegendHero, LEGEND_QUEST_STEPS, LEGEND_QUESTS, legendQuestState, removeLatestLegendStep } from '../features/legendQuestCore.mjs';
import { buildSkillTreeModel, formatPathStars } from '../features/skillTreeCore.mjs';
import { buildAffinityEcho, buildRevealSequence, computeGuildAffinity, firstName, GUILD_REVEAL_LINES, GUILD_TRAIT_SIGNS, mixHex, ORB_REST, orbColorsForShares, questionLabel, revealDuration, SORTING_RING_ORDER, splitOptionGlyph } from '../features/sortingCeremonyCore.mjs';
import { TREE_ROWS, treeBloom, treePicture, treeRows } from '../ui/heroTree.mjs';
import { aOrAn, CLASS_NAMES, classChoiceHtml, classReadingHtml, classWelcomeHtml } from '../ui/modals/heroClassView.mjs';
import { buildHeroLevelUpHtml, buildHeroLevelUpModel, HLU_TIMELINE, ladderDelays } from '../ui/modals/heroLevelUpView.mjs';
import { escTree, renderAwakenBurstHtml, renderSkillTreeStage } from '../ui/modals/skillTreeView.mjs';
import { sortingIconHtml, warmSortingIcons } from '../ui/modals/sortingIcons.mjs';
import { REASON_CHARMS, reasonIconHtml } from '../ui/reasonCharms.mjs';
import { SKILL_ICON_IDS, skillIconHtml } from '../ui/skillIcons.mjs';
import { knollSrc, orbStandSrc, starHeroSrc } from '../ui/starHeroArt.js';

describe('Hero path', () => {
test('a paper earns path stars by its mark', () => {
    assert.equal(scholarPaperCredit({ type: 'test', percent: 95 }).credit, 1);
    assert.equal(scholarPaperCredit({ type: 'test', percent: 85 }).credit, 1);
    assert.equal(scholarPaperCredit({ type: 'test', percent: 70 }).credit, 0.5);
    assert.equal(scholarPaperCredit({ type: 'test', percent: 50 }).credit, 0);
    assert.equal(scholarPaperCredit({ type: 'dictation', percent: 90 }).credit, 0.5);
    assert.equal(scholarPaperCredit({ type: 'dictation', percent: 75 }).credit, 0);
});

test('unmarkable or unknown papers never count', () => {
    assert.equal(scholarPaperCredit({ type: 'test', percent: null }).credit, 0);
    assert.equal(scholarPaperCredit({ type: 'quiz', percent: 100 }).credit, 0);
});

test('a big step up above the usual earns half a star', () => {
    assert.deepEqual(scholarPaperCredit({ type: 'dictation', percent: 72 }, [55, 60, 58]), { credit: 0.5, why: 'growth' });
    // Not enough history yet.
    assert.equal(scholarPaperCredit({ type: 'dictation', percent: 72 }, [55]).credit, 0);
    // Too low a mark to call growth.
    assert.equal(scholarPaperCredit({ type: 'test', percent: 35 }, [10, 15, 20]).credit, 0);
});

test('the path is counted once per paper, in date order', () => {
    const papers = [
        { type: 'dictation', date: '20-10-2026', percent: 72 },
        { type: 'dictation', date: '06-10-2026', percent: 55 },
        { type: 'dictation', date: '13-10-2026', percent: 60 },
        { type: 'test', date: '2026-10-30', percent: 88 },
        { type: 'test', date: '30-11-2026', percent: null }
    ];
    // 55, 60 -> nothing; 72 is +14.5 over a median of 57.5 -> ½; test 88 -> 1.
    assert.deepEqual(scholarTrialPath(papers), { credit: 1.5, counted: 2 });
    assert.equal(paperDayKey('06-10-2026'), 20261006);
});

test('old Starfall progress is carried once, and a level is never taken away', () => {
    const levelFor = (s) => (s >= 16 ? 3 : s >= 10 ? 2 : s >= 5 ? 1 : 0);
    const first = nextScholarPath({ storedPathStars: 2, trialCredit: 4, currentLevel: 0, levelFor });
    assert.deepEqual(first, { carry: 2, pathStars: 6, heroLevel: 1, leveledUp: true });
    // Second count: same carry, no double counting of the papers.
    const again = nextScholarPath({ storedPathStars: 6, storedTrialCredit: 4, storedCarry: 2, trialCredit: 4.5, currentLevel: 1, levelFor });
    assert.deepEqual(again, { carry: 2, pathStars: 6.5, heroLevel: 1, leveledUp: false });
    // A mark corrected down lowers the stars but keeps the level.
    const down = nextScholarPath({ storedPathStars: 6.5, storedTrialCredit: 4.5, storedCarry: 2, trialCredit: 2, currentLevel: 1, levelFor });
    assert.equal(down.pathStars, 4);
    assert.equal(down.heroLevel, 1);
});

test('missed lessons are counted on real lesson days only', () => {
    // Lessons Mon + Thu. Today Thu 10 Dec 2026; Mon 7 Dec was a holiday (no lesson).
    const today = new Date(2026, 11, 10);
    const key = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const holiday = key(new Date(2026, 11, 7));
    const meetsOn = (d) => [1, 4].includes(d.getDay()) && key(d) !== holiday;
    const absent = new Set([key(new Date(2026, 11, 3)), key(new Date(2026, 10, 30))]);
    const missed = countMissedLessonStreak({ today, meetsOn, wasAbsentOn: (d) => absent.has(key(d)) });
    assert.equal(missed, 2);
});

test('welcome back stars follow the streak, at least one lesson', () => {
    assert.equal(welcomeBackStars(3), 2);
    assert.equal(welcomeBackStars(5), 2);
    assert.equal(welcomeBackStars(2), 1.5);
    assert.equal(welcomeBackStars(1, () => 0.9), 1);
    assert.equal(welcomeBackStars(1, () => 0.1), 0.5);
    assert.equal(welcomeBackStars(0, () => 0.9), 1);
});

test('the paper version, not a clock, decides whether a count may be saved', () => {
    assert.equal(scholarCountVerdict({ versionBefore: 3, versionNow: 3, countedVersion: 2 }), 'ok');
    // A paper was deleted on another screen after this count read the papers.
    assert.equal(scholarCountVerdict({ versionBefore: 3, versionNow: 4, countedVersion: 2 }), 'changed');
    // A count from newer papers is already saved.
    assert.equal(scholarCountVerdict({ versionBefore: 3, versionNow: 3, countedVersion: 4 }), 'older');
    // Heroes from before the version existed start at 0.
    assert.equal(scholarCountVerdict({}), 'ok');
});

test('two screens, clocks far apart: the deleted paper can never give a level', () => {
    // A store with the paper version and the saved path, as in student_scores.
    const levelFor = (s) => (s >= 4 ? 1 : 0);
    const store = { version: 1, papers: 4, path: 0, level: 0, countedVersion: 0 };
    const read = () => ({ versionBefore: store.version, credit: store.papers });
    const save = (count) => {
        const verdict = scholarCountVerdict({ versionBefore: count.versionBefore, versionNow: store.version, countedVersion: store.countedVersion });
        if (verdict !== 'ok') return verdict;
        const next = nextScholarPath({ storedPathStars: store.path, storedTrialCredit: store.path, storedCarry: 0, trialCredit: count.credit, currentLevel: store.level, levelFor });
        Object.assign(store, { path: next.pathStars, level: next.heroLevel, countedVersion: count.versionBefore });
        return verdict;
    };
    const slowScreen = read();                 // reads 4 papers' worth of stars, then stalls
    store.papers = 3; store.version += 1;      // the paper is deleted (same batch raises the version)
    assert.equal(save(read()), 'ok');          // the deleting screen counts 3
    assert.equal(save(slowScreen), 'changed'); // the stalled count is refused, whatever its clock says
    assert.equal(store.path, 3);
    assert.equal(store.level, 0);
});
});

describe('Hero class lock', () => {
test('first Hero Class pick is allowed and does not lock', async () => {
    const { resolveHeroClassChange } = await import('../features/heroClasses.js');
    const result = resolveHeroClassChange({ heroClass: '', isHeroClassLocked: false }, 'Guardian');
    assert.equal(result.allowed, true);
    assert.equal(result.isNowLocked, false);
});

test('saving the same Hero Class stays allowed and keeps lock state', async () => {
    const { resolveHeroClassChange } = await import('../features/heroClasses.js');
    const unlocked = resolveHeroClassChange({ heroClass: 'Sage', isHeroClassLocked: false }, 'Sage');
    assert.equal(unlocked.allowed, true);
    assert.equal(unlocked.isNowLocked, false);

    const locked = resolveHeroClassChange({ heroClass: 'Sage', isHeroClassLocked: true }, 'Sage');
    assert.equal(locked.allowed, true);
    assert.equal(locked.isNowLocked, true);
});

test('the first class change does not lock and the second change does', async () => {
    const { resolveHeroClassChange } = await import('../features/heroClasses.js');
    const first = resolveHeroClassChange({ heroClass: 'Guardian', isHeroClassLocked: false, heroClassChangeCount: 0 }, 'Paladin', '2026-2027');
    assert.equal(first.allowed, true);
    assert.equal(first.isNowLocked, false);
    assert.equal(first.heroClassChangeCount, 1);
    assert.equal(first.heroClassLockYearKey, '2026-2027');

    const second = resolveHeroClassChange({
        heroClass: 'Paladin',
        isHeroClassLocked: false,
        heroClassChangeCount: 1,
        heroClassLockYearKey: '2026-2027'
    }, 'Sage', '2026-2027');
    assert.equal(second.allowed, true);
    assert.equal(second.isNowLocked, true);
    assert.equal(second.heroClassChangeCount, 2);
});

test('a locked Hero Class cannot change to another class', async () => {
    const { resolveHeroClassChange } = await import('../features/heroClasses.js');
    const result = resolveHeroClassChange({ heroClass: 'Weaver', isHeroClassLocked: true }, 'Nomad');
    assert.equal(result.allowed, false);
    assert.equal(result.isNowLocked, true);
});

test('saving No Class does not lock and is allowed while unlocked', async () => {
    const { resolveHeroClassChange } = await import('../features/heroClasses.js');
    const result = resolveHeroClassChange({ heroClass: 'Artificer', isHeroClassLocked: false }, '');
    assert.equal(result.allowed, true);
    assert.equal(result.isNowLocked, false);
});

test('a new school year keeps the Hero Class and restores two changes', async () => {
    const { resolveHeroClassChange, heroClassLockApplies, heroClassChangesRemaining } = await import('../features/heroClasses.js');
    const carried = {
        heroClass: 'Guardian',
        isHeroClassLocked: true,
        heroClassChangeCount: 2,
        heroClassLockYearKey: '2025-2026'
    };
    assert.equal(heroClassLockApplies(carried, '2026-2027'), false);
    assert.equal(heroClassChangesRemaining(carried, '2026-2027'), 2);
    assert.equal(carried.heroClass, 'Guardian');

    const firstChange = resolveHeroClassChange(carried, 'Paladin', '2026-2027');
    assert.equal(firstChange.allowed, true);
    assert.equal(firstChange.isNowLocked, false);
    assert.equal(firstChange.heroClassChangeCount, 1);

    const secondChange = resolveHeroClassChange({
        heroClass: 'Paladin',
        isHeroClassLocked: false,
        heroClassChangeCount: 1,
        heroClassLockYearKey: '2026-2027'
    }, 'Sage', '2026-2027');
    assert.equal(secondChange.allowed, true);
    assert.equal(secondChange.isNowLocked, true);
    assert.equal(secondChange.heroClassChangeCount, 2);

    const thirdChange = resolveHeroClassChange({
        heroClass: 'Sage',
        isHeroClassLocked: true,
        heroClassChangeCount: 2,
        heroClassLockYearKey: '2026-2027'
    }, 'Nomad', '2026-2027');
    assert.equal(thirdChange.allowed, false);
});

test('a lock with no school year does not carry into the active year', async () => {
    const { resolveHeroClassChange } = await import('../features/heroClasses.js');
    const legacy = { heroClass: 'Weaver', isHeroClassLocked: true };
    const result = resolveHeroClassChange(legacy, 'Nomad', '2026-2027');
    assert.equal(result.allowed, true);
    assert.equal(result.isNowLocked, false);
    assert.equal(result.heroClassChangeCount, 1);
    assert.equal(result.heroClassLockYearKey, '2026-2027');
});

test('Hero Class themes use Skill Tree aura colors', async () => {
    const { HERO_CLASSES } = await import('../features/heroClasses.js');
    const { HERO_SKILL_TREE } = await import('../features/heroSkillTree.js');

    for (const name of Object.keys(HERO_CLASSES)) {
        assert.equal(HERO_CLASSES[name].theme.accent, HERO_SKILL_TREE[name].auraColor);
        assert.match(HERO_CLASSES[name].theme.rgb, /^\d+, \d+, \d+$/);
    }
});
});

describe('Skill tree', () => {
const guardian = HERO_SKILL_TREE.Guardian;
const build = (over = {}) => buildSkillTreeModel({
    heroClass: 'Guardian',
    tree: guardian,
    classIcon: '🛡️',
    studentName: 'Alex',
    heroSkills: [],
    starsInReason: 0,
    reasonLabel: 'Respect',
    titles: guardian.titles,
    ...over
});

test('no tree gives a pathless model', () => {
    const model = buildSkillTreeModel({ studentName: 'Mia' });
    assert.equal(model.hasPath, false);
    assert.deepEqual(model.tiers, []);
    assert.match(renderSkillTreeStage(model), /The tree is asleep/);
});

test('a fresh hero: every seal sealed, focus on the first, climb partly filled', () => {
    const model = build({ starsInReason: 5 });
    assert.equal(model.level, 0);
    assert.equal(model.title, 'Initiate');
    assert.equal(model.toNext, 15);
    assert.equal(model.focusTier, 0);
    assert.ok(model.tiers.every((t) => t.state === 'sealed'));
    assert.equal(model.tiers[0].fill, 0.25);
    assert.equal(model.tiers[1].fill, 0);
});

test('an unlocked seal with no choice is choosing; later unlocked seals wait', () => {
    const model = build({ starsInReason: 50 });
    assert.equal(model.level, 2);
    assert.deepEqual(model.tiers.map((t) => t.state), ['choosing', 'waiting', 'sealed', 'sealed', 'sealed']);
    assert.equal(model.hasChoice, true);
    assert.equal(model.focusTier, 0);
    assert.ok(model.tiers[0].branches.every((b) => b.state === 'choosable'));
    assert.ok(model.tiers[1].branches.every((b) => b.state === 'waiting'));
});

test('a chosen seal is awakened with one chosen and one forsaken branch', () => {
    const model = build({ starsInReason: 52, heroSkills: ['guardian_1a'] });
    assert.equal(model.tiers[0].state, 'awakened');
    assert.deepEqual(model.tiers[0].branches.map((b) => b.state), ['chosen', 'forsaken']);
    assert.equal(model.tiers[1].state, 'choosing');
    assert.equal(model.focusTier, 1);
    assert.equal(model.awakenedCount, 1);
    assert.equal(model.title, 'Warden');
    assert.equal(model.nextTitle, 'Protector');
    assert.equal(model.toNext, 18);
});

test('max level: complete meter, capstone focus', () => {
    const all = guardian.levels.map((l) => l.branches[1].id);
    const model = build({ starsInReason: 130, heroSkills: all });
    assert.equal(model.isMax, true);
    assert.equal(model.overallPct, 100);
    assert.equal(model.toNext, 0);
    assert.equal(model.focusTier, guardian.levels.length - 1);
    assert.equal(model.awakenedCount, guardian.levels.length);
    assert.equal(model.tiers.at(-1).meterPos, 100);
});

test('the tree: both skills of every level, the open choice on the page, its button waiting for a pick', () => {
    const html = renderSkillTreeStage(build({ starsInReason: 52, heroSkills: ['guardian_1a'] }));
    assert.equal((html.match(/class="skt-node /g) || []).length, 10);
    assert.match(html, /aria-label="Iron Resolve, awake"/);
    assert.match(html, /aria-label="Bulwark, not chosen"/);
    assert.equal((html.match(/, ready to pick"/g) || []).length, 2);
    assert.equal((html.match(/class="skt-option"/g) || []).length, 2);
    assert.match(html, /data-awaken="" data-level-index="1" disabled/);
    assert.match(html, /id="skill-tree-modal-title"/);
    assert.match(html, /id="skill-tree-content"/);
    assert.match(html, /18<\/b> more Respect stars to become <b>Protector/);
});

test('the page wears our own drawings: no Font Awesome, no emoji', () => {
    for (const [heroClass, tree] of Object.entries(HERO_SKILL_TREE)) {
        const html = renderSkillTreeStage(buildSkillTreeModel({ heroClass, tree, starsInReason: 12, titles: tree.titles, unit: getHeroPathUnit(heroClass) }));
        assert.doesNotMatch(html, /\bfa[srb]? fa-/, heroClass);
        assert.doesNotMatch(html.replace(/data:image[^"]*/g, ''), /\p{Extended_Pictographic}/u, heroClass);
    }
});

test('names are escaped and the burst has a petal for each count', () => {
    const html = renderSkillTreeStage(build({ studentName: '<b>x</b>' }));
    assert.ok(!html.includes('<b>x</b>'));
    assert.equal(escTree('"&'), '&quot;&amp;');
    assert.equal((renderAwakenBurstHtml(6).match(/skt-burst__petal/g) || []).length, 6);
});

test('formatPathStars', () => {
    assert.equal(formatPathStars(12.46), '12.5');
    assert.equal(formatPathStars('x'), '0');
});

test('a level already won stays open when a corrected mark lowers the stars', () => {
    const scholar = HERO_SKILL_TREE.Scholar;
    const model = buildSkillTreeModel({
        heroClass: 'Scholar', tree: scholar, heroSkills: ['scholar_1a'],
        starsInReason: 3, heroLevel: 1, reasonLabel: 'Trial', titles: scholar.titles
    });
    assert.equal(model.level, 1);
    assert.equal(model.tiers[0].state, 'awakened');
    assert.equal(model.tiers[0].branches.find((b) => b.id === 'scholar_1a').state, 'chosen');
    assert.equal(model.tiers[1].state, 'sealed');
    assert.equal(model.toNext, 5);
    // A stored level never invents more than the path has.
    assert.equal(buildSkillTreeModel({ heroClass: 'Scholar', tree: scholar, starsInReason: 0, heroLevel: 9, titles: scholar.titles }).level, 3);
});

test('Patron path speaks in boons given, other paths in stars', () => {
    const patron = HERO_SKILL_TREE.Patron;
    const model = buildSkillTreeModel({
        heroClass: 'Patron', tree: patron, classIcon: '💝', studentName: 'Eleni',
        starsInReason: 3, reasonLabel: "Hero's Boon", unit: getHeroPathUnit('Patron'), titles: patron.titles
    });
    assert.equal(model.toNext, 2);
    assert.equal(model.unitMany, 'boons given');
    const html = renderSkillTreeStage(model);
    assert.match(html, /2<\/b> more boons given to reach level 1/);
    assert.match(html, /3 boons given/);
    assert.doesNotMatch(html, /Hero&#39;s Boon stars|Hero's Boon stars/);

    const one = renderSkillTreeStage(buildSkillTreeModel({
        heroClass: 'Patron', tree: patron, starsInReason: 4, reasonLabel: "Hero's Boon", unit: getHeroPathUnit('Patron'), titles: patron.titles
    }));
    assert.match(one, /1<\/b> more boon given to reach level 1/);

    assert.equal(getHeroPathUnit('Guardian').many, 'Respect stars');
    assert.equal(getHeroPathUnit('Guardian').countsStars, true);
    const guardianHtml = renderSkillTreeStage(build({ starsInReason: 2 }));
    assert.match(guardianHtml, /more Respect stars to reach level 1/);
});
});

describe('Hero level up', () => {
const tree = {
    auraColor: '#d97706',
    titles: ['Tinkerer', 'Engineer', 'Inventor', 'Mastermind', 'Grand Artificer'],
    levels: [1, 2, 3, 4, 5].map((n) => ({ threshold: n * 20, branches: [{ id: `a${n}`, name: `Path A${n}`, icon: '🧠' }, { id: `b${n}`, name: `Path B${n}`, icon: '🔧' }] }))
};

test('level-up model reads the new title, the two skill paths and the class colour', () => {
    const m = buildHeroLevelUpModel({ studentName: 'Maria', newHeroLevel: 2, heroClass: 'Artificer', classIcon: '⚙️', tree });
    assert.equal(m.title, 'Engineer');
    assert.equal(m.prevTitle, 'Tinkerer');
    assert.equal(m.levels, 5);
    assert.equal(m.isMax, false);
    assert.deepEqual(m.paths.map((p) => p.name), ['Path A2', 'Path B2']);
    assert.equal(m.auraRgb, '217, 119, 6');
    assert.equal(m.initial, 'M');
});

test('the highest rank is marked and levels are clamped to the tree', () => {
    const m = buildHeroLevelUpModel({ studentName: 'Giorgos', newHeroLevel: 9, heroClass: 'Artificer', tree });
    assert.equal(m.level, 5);
    assert.equal(m.isMax, true);
    assert.equal(m.title, 'Grand Artificer');
    assert.match(buildHeroLevelUpHtml(m), /highest rank/);
});

test('ladder: old rungs light before the burst, the new rung at the burst', () => {
    const d = ladderDelays(4);
    assert.equal(d.length, 4);
    assert.equal(d[3], HLU_TIMELINE.burst);
    for (let i = 0; i < 3; i += 1) assert.ok(d[i] < HLU_TIMELINE.burst && d[i] > HLU_TIMELINE.ladder);
    assert.deepEqual(ladderDelays(1), [HLU_TIMELINE.burst]);
});

test('markup escapes names and keeps the button ids', () => {
    const m = buildHeroLevelUpModel({ studentName: '<b>Eve</b>', newHeroLevel: 1, heroClass: 'Artificer', tree, waiting: 2 });
    const html = buildHeroLevelUpHtml(m);
    assert.ok(!html.includes('<b>Eve</b>'));
    assert.match(html, /id="hero-level-up-skill-tree-btn"/);
    assert.match(html, /id="hero-level-up-close-btn"[^>]*>Next hero</);
    assert.match(html, /2 more heroes levelled up too/);
    assert.equal((html.match(/class="hlu-rung /g) || []).length, 5);
});
});

// The drawings and pages of the hero windows: skill icons, the Hero Tree, the Hero Class window,
// the Sorting Ceremony's pictures, the reasons of a star, and the little hero of Starfall and the Guild Hall.
describe('Hero windows', () => {
const onDisk = (url) => existsSync(fileURLToPath(url));

test('every skill of every class has a drawing of its own', () => {
    const ids = Object.values(HERO_SKILL_TREE).flatMap((tree) => tree.levels.flatMap((l) => l.branches.map((b) => b.id)));
    assert.deepEqual(ids.filter((id) => !SKILL_ICON_IDS.includes(id)), []);
    assert.equal(new Set(ids.map((id) => skillIconHtml(id))).size, ids.length);
});

test('the Hero Tree: the bloom only ever rises, and is full at the last level', () => {
    for (const levels of [3, 5]) {
        assert.equal(treeRows(levels).length, levels);
        let last = -1;
        for (let awake = 0; awake < levels; awake += 1) for (const climb of [0, 0.5, 1]) {
            const bloom = treeBloom(levels, awake, climb);
            assert.ok(bloom >= last, `${levels} levels, ${awake} + ${climb}`);
            last = bloom;
        }
        assert.ok(treeBloom(levels, levels) > 100);
    }
    assert.deepEqual(treeRows(3), [TREE_ROWS[0], TREE_ROWS[2], TREE_ROWS[4]]);
    for (const name of [...CLASS_NAMES, 'nobody']) assert.ok(onDisk(treePicture(name)), name);
});

test('the Hero Class window: eight classes, a page for each, names escaped', () => {
    const html = classChoiceHtml({ name: '<i>Alex</i>' });
    assert.ok(!html.includes('<i>Alex</i>'));
    for (const name of CLASS_NAMES) {
        assert.ok(html.includes(name));
        assert.match(classReadingHtml(name), /Ranks to reach/);
    }
    assert.match(classReadingHtml(null), /Tap a class to wake it up/);
    assert.equal(aOrAn('Artificer'), 'an');
    assert.match(classWelcomeHtml({ name: 'Alex' }, 'Guardian'), /is now a <b>Guardian/);
    assert.match(classWelcomeHtml({ name: 'Alex' }, 'Guardian', { settled: true, level: 2 }), /A new school year brings two more/);
});

test('every question, answer and trait of the Sorting Ceremony has a drawing', async () => {
    await warmSortingIcons();
    const without = new Set();
    for (const q of Object.values(SORTING_QUIZ_POOLS).flat()) {
        const signs = [q.emoji, ...q.options.map((o) => splitOptionGlyph(o.text).glyph)];
        for (const sign of signs) if (!sortingIconHtml(sign)) without.add(sign);
    }
    assert.deepEqual([...without], []);
    for (const guild of Object.values(GUILDS)) {
        for (const trait of guild.traits) assert.ok(sortingIconHtml(GUILD_TRAIT_SIGNS[trait]), trait);
    }
});

test('every reason of a star has a charm', () => {
    for (const [reason, name] of Object.entries(REASON_CHARMS)) {
        assert.ok(charmHtml(name), name);
        assert.ok(reasonIconHtml(reason));
    }
    assert.equal(reasonIconHtml('something new'), charmHtml('star'));
});

test('the little hero has a picture for every guild and pose; no guild wears the traveller\'s cloak', () => {
    for (const pose of ['wait', 'raise', 'lit', 'stand']) {
        for (const id of [...Object.keys(GUILDS), '', undefined]) assert.ok(onDisk(starHeroSrc(pose, id)), `${pose} ${id}`);
    }
    assert.equal(starHeroSrc('wait', 'nobody'), starHeroSrc('wait', ''));
    assert.ok(onDisk(orbStandSrc()));
    for (const look of ['snow', 'grass', 'autumn']) assert.ok(onDisk(knollSrc(look)));
});

test('the way so far is a vine: one blossom per level won, the next level is a bud', async () => {
    const { vineHtml } = await import('../ui/modals/skillTreeView.mjs');
    const tiers = [1, 2, 3, 4, 5].map((level, index) => ({ level, index, fill: index === 2 ? 0.25 : index < 2 ? 1 : 0 }));
    const html = vineHtml({ level: 2, maxLevel: 5, tiers });
    assert.equal(html.match(/is-won/g).length, 2);
    assert.equal(html.match(/is-next/g).length, 1);
    assert.match(html, /stroke-dasharray="0.25 2"/);
    assert.doesNotMatch(vineHtml({ level: 5, maxLevel: 5, tiers }), /is-next/);
});
});

describe('Legend quest', () => {
test('every hero class has a Legend Quest, the old Weaver name included', () => {
    for (const cls of Object.keys(HERO_SKILL_TREE)) assert.ok(LEGEND_QUESTS[cls], cls);
    assert.equal(getLegendQuest('Weaver'), LEGEND_QUESTS.Vanguard);
});

test('the quest stays sealed until the path is complete', () => {
    assert.equal(legendQuestState({ heroClass: 'Patron', pathComplete: false, todayKey: '2026-10-04' }).status, 'locked');
    const open = legendQuestState({ heroClass: 'Patron', pathComplete: true, todayKey: '2026-10-04' });
    assert.equal(open.status, 'open');
    assert.equal(open.canMark, true);
});

test('one step per lesson day, fulfilled after three', () => {
    let lq = null;
    for (const [i, day] of ['2026-10-04', '2026-10-04', '2026-10-06', '2026-10-08'].entries()) {
        const r = addLegendStep({ heroClass: 'Guardian', legendQuest: lq, todayKey: day, nowIso: '2026-10-08T09:00:00Z' });
        if (i === 1) assert.equal(r.changed, false);
        lq = r.record;
    }
    assert.equal(lq.steps.length, LEGEND_QUEST_STEPS);
    assert.equal(lq.completedAt, '2026-10-08T09:00:00Z');
    assert.equal(isLegendHero('Guardian', lq), true);
    assert.equal(removeLatestLegendStep({ heroClass: 'Guardian', legendQuest: lq }).changed, false);
    assert.equal(legendQuestState({ heroClass: 'Guardian', pathComplete: true, legendQuest: lq }).status, 'legend');
});

test('a legend belongs to the class it was earned in', () => {
    const lq = { heroClass: 'Sage', steps: ['2026-10-01', '2026-10-02', '2026-10-03'], completedAt: '2026-10-03T10:00:00Z' };
    assert.equal(isLegendHero('Sage', lq), true);
    assert.equal(isLegendHero('Paladin', lq), false);
    assert.equal(isLegendHero('Vanguard', { ...lq, heroClass: 'Weaver' }), true);
});

test('undo takes back the newest step', () => {
    const lq = { heroClass: 'Nomad', steps: ['2026-10-01', '2026-10-02'], completedAt: null };
    assert.deepEqual(removeLatestLegendStep({ heroClass: 'Nomad', legendQuest: lq }).record.steps, ['2026-10-01']);
});
});

describe('Sorting ceremony', () => {
const GUILDS = {
    dragon_flame: { glow: '#ef4444' },
    grizzly_might: { glow: '#f59e0b' },
    owl_wisdom: { glow: '#60a5fa' },
    phoenix_rising: { glow: '#f472b6' },
};

const questions = [
    { options: [
        { guildWeights: { dragon_flame: 2, phoenix_rising: 1 } },
        { guildWeights: { owl_wisdom: 2, dragon_flame: 1 } },
    ] },
    { options: [
        { guildWeights: { grizzly_might: 2 } },
        { guildWeights: { dragon_flame: 2 } },
    ] },
];

test('every house has reveal words and a ring seat', () => {
    assert.equal(SORTING_RING_ORDER.length, 4);
    SORTING_RING_ORDER.forEach((id) => assert.ok(GUILD_REVEAL_LINES[id]));
});

test('firstName takes the first word and falls back to Hero', () => {
    assert.equal(firstName('Maria Papadopoulou'), 'Maria');
    assert.equal(firstName('  Nikos '), 'Nikos');
    assert.equal(firstName(''), 'Hero');
});

test('computeGuildAffinity sums weights and ignores unanswered questions', () => {
    const none = computeGuildAffinity(questions, []);
    assert.equal(none.total, 0);
    assert.equal(none.answered, 0);

    const some = computeGuildAffinity(questions, [0, undefined]);
    assert.equal(some.answered, 1);
    assert.equal(some.scores.dragon_flame, 2);
    assert.equal(some.scores.phoenix_rising, 1);

    const all = computeGuildAffinity(questions, [0, 1]);
    assert.equal(all.scores.dragon_flame, 4);
    const shareSum = Object.values(all.shares).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(shareSum - 1) < 1e-9);
});

test('mixHex blends and clamps', () => {
    assert.equal(mixHex('#000000', '#ffffff', 0), '#000000');
    assert.equal(mixHex('#000000', '#ffffff', 1), '#ffffff');
    assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
    assert.equal(mixHex('#000000', '#ffffff', 5), '#ffffff');
});

test('orb rests in violet, then leans toward the leading house without becoming it', () => {
    assert.deepEqual(orbColorsForShares({}, GUILDS), ORB_REST);
    const { shares } = computeGuildAffinity(questions, [0, 1]);
    const { a } = orbColorsForShares(shares, GUILDS);
    assert.notEqual(a, ORB_REST.a);
    assert.notEqual(a, GUILDS.dragon_flame.glow);
});

test('reveal sequence always lands on the chosen house and slows down', () => {
    for (const id of SORTING_RING_ORDER) {
        for (const r of [0, 0.3, 0.6, 0.99]) {
            const seq = buildRevealSequence(id, { random: () => r });
            assert.equal(seq.at(-1).guildId, id);
            assert.ok(seq.length >= 14);
            for (let i = 1; i < seq.length; i++) {
                assert.ok(seq[i].delay >= seq[i - 1].delay);
                // Clockwise: each step moves one seat along the ring.
                const prev = SORTING_RING_ORDER.indexOf(seq[i - 1].guildId);
                assert.equal(seq[i].guildId, SORTING_RING_ORDER[(prev + 1) % 4]);
            }
        }
    }
    const seq = buildRevealSequence('owl_wisdom', { random: () => 0 });
    assert.ok(revealDuration(seq) > 2500 && revealDuration(seq) < 6000);
});

test('affinity echo sums to 100 and puts the strongest first', () => {
    const { shares } = computeGuildAffinity(questions, [0, 1]);
    const echo = buildAffinityEcho(shares);
    assert.equal(echo.reduce((a, r) => a + r.percent, 0), 100);
    assert.equal(echo[0].guildId, 'dragon_flame');
});

test('splitOptionGlyph lifts the leading emoji off the words', () => {
    assert.deepEqual(splitOptionGlyph('🔥 Play a brave hero', 'A'), { glyph: '🔥', text: 'Play a brave hero', isEmoji: true });
    assert.deepEqual(splitOptionGlyph('🙋‍♀️ Going first', 'B').glyph, '🙋‍♀️');
    assert.deepEqual(splitOptionGlyph('Just words', 'C'), { glyph: 'C', text: 'Just words', isEmoji: false });
    assert.equal(splitOptionGlyph('⭐', 'D').glyph, 'D');
});

test('questionLabel keeps step within range', () => {
    assert.equal(questionLabel(3, 7), 'Question 3 of 7');
    assert.equal(questionLabel(0, 7), 'Question 1 of 7');
});
});
