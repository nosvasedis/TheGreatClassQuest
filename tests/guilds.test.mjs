import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chapterFacts, heraldChronicleLines, parseChroniclerLines, sealedChapterKeys, storedChronicle } from '../features/guildChronicleText.js';
import { buildGuildCrown, classHasGuildMembers, guildCrownLine, hallCrownChapterKey } from '../features/guildCrownCore.mjs';
import { createLivePacer, diffStandings, heraldLines, standingsSnapshot } from '../features/guildLiveCore.mjs';
import { hasPrizePicture, PRIZE_PICTURES, prizeIconHtml, splitPrizeLabel } from '../ui/guildPrizes.mjs';
import { flaskLevel, flaskMeasure, gloryParts, tubeLevel, vialHtml } from '../ui/tabs/guildFlask.mjs';
import { bayHtml, candlesHtml, guildHeaderHtml, lanternHtml } from '../ui/tabs/guildHeader.mjs';
import { questHeaderHtml } from '../ui/tabs/questHeader.mjs';
import { isCovered, lookPoints } from '../utils/restWhenCovered.mjs';
import { readFileSync } from './helpers/source.mjs';

describe('Guild chronicle', () => {
const year = '2026-2027';
const sealed = (place, crowns, perMember, unity = false) => ({ place, crowns, perMember, unity, memberCount: 5 });
const scores = {
  owl_wisdom: { sealedChapters: { m2026_09: sealed(2, 3, 8), m2026_10: sealed(1, 6, 12.5, true) }, chapters: { m2026_10: { members: { s1: 20, s2: 4 } } } },
  dragon_flame: { sealedChapters: { m2026_09: sealed(1, 5, 9), m2026_10: sealed(2, 3, 10) } },
  grizzly_might: { sealedChapters: { m2026_09: sealed(3, 2, 4), m2026_10: sealed(3, 2, 6) } },
  phoenix_rising: { sealedChapters: { m2026_09: sealed(4, 1, 1), m2026_10: sealed(4, 1, 2) }, chronicles: { m2026_09: { lines: ['a', 'b', 'c', 'd'] } } },
};

test('sealed Chapters are listed oldest first, and a stored chronicle is found on any guild', () => {
  assert.deepEqual(sealedChapterKeys(scores, year), ['m2026_09', 'm2026_10']);
  assert.deepEqual(storedChronicle(scores, 'm2026_09').lines, ['a', 'b', 'c', 'd']);
  assert.equal(storedChronicle(scores, 'm2026_10'), null);
});

test("the herald's record names the winner, its brightest member, the Unity Seal and the race", () => {
  const facts = chapterFacts(scores, 'm2026_10', { schoolYearKey: year, students: [{ id: 's1', name: 'Mia' }, { id: 's2', name: 'Leo' }] });
  assert.equal(facts.guilds[0].guildId, 'owl_wisdom');
  assert.equal(facts.guilds[0].brightest, 'Mia');
  assert.equal(facts.standing[0].guildId, 'owl_wisdom'); // 3 + 6 = 9 Crowns
  const lines = heraldChronicleLines(facts);
  assert.equal(lines.length, 4);
  assert.match(lines[0], /October/);
  assert.match(lines[1], /Mia/);
  assert.match(lines[2], /Unity Seal/);
  assert.match(lines[3], /9 Crowns/);
});

test("the Chronicler's answer is read as a JSON array or as plain lines", () => {
  assert.deepEqual(parseChroniclerLines('```json\n["One.", "Two.", "Three.", "Four."]\n```'), ['One.', 'Two.', 'Three.', 'Four.']);
  assert.deepEqual(parseChroniclerLines('1. One.\n2. Two.\n3. Three.\n4. Four.'), ['One.', 'Two.', 'Three.', 'Four.']);
  assert.equal(parseChroniclerLines('Only one line.'), null);
});
});

describe('Guild crown', () => {
const students = [
    { id: 'a', name: 'Anna', classId: 'c1', guildId: 'dragon_flame' },
    { id: 'b', name: 'Bill', classId: 'c1', guildId: 'dragon_flame' },
    { id: 'c', name: 'Cleo', classId: 'c2', guildId: 'dragon_flame' },
    { id: 'd', name: 'Dora', classId: 'c1', guildId: 'owl_wisdom' },
    { id: 'e', name: 'Eli', classId: 'c2', guildId: 'owl_wisdom' },
    { id: 'f', name: 'Fay', classId: 'c1', guildId: 'grizzly_might' },
    { id: 'g', name: 'Gus', classId: 'c2', guildId: 'phoenix_rising' },
];

const live = {
    dragon_flame: { chapters: { m2026_11: { glory: 30, members: { a: 12, b: 8, c: 10 } } } },
    owl_wisdom: { chapters: { m2026_11: { glory: 24, members: { d: 14, e: 10 } } } },
    grizzly_might: { chapters: { m2026_11: { glory: 4, members: { f: 4 } } } },
    phoenix_rising: { chapters: {} },
};

test('crowns the best Glory per member from live chapter data when not sealed', () => {
    const crown = buildGuildCrown({ allGuildScores: live, students, monthKey: '2026-11', schoolYearKey: '2026-2027', classId: 'c1' });
    assert.equal(crown.key, 'm2026_11');
    assert.equal(crown.monthName, 'November');
    assert.equal(crown.sealed, false);
    assert.deepEqual(crown.winners, ['owl_wisdom']); // 12 per member beats Dragon's 10
    assert.equal(crown.rows[0].guildId, 'owl_wisdom');
    assert.equal(crown.rows[1].guildId, 'dragon_flame');
    assert.equal(crown.rows.at(-1).place, null); // Phoenix earned nothing
    assert.deepEqual(crown.classHeroes.owl_wisdom.map((h) => h.name), ['Dora']);
    assert.equal(crown.rows[0].crowns, 5 + 1); // 1st + Unity Seal (both members have 6+)
});

test('sealed results win over live data and crowns add to earlier Chapters', () => {
    const sealed = {
        dragon_flame: { ...live.dragon_flame, sealedChapters: { m2026_10: { crowns: 5, place: 1 }, m2026_11: { place: 1, perMember: 10, glory: 30, crowns: 5, placeCrowns: 5 } } },
        owl_wisdom: { ...live.owl_wisdom, sealedChapters: { m2026_10: { crowns: 3, place: 2 }, m2026_11: { place: 2, perMember: 9, crowns: 3 } } },
        grizzly_might: { sealedChapters: { m2026_11: { place: 3, perMember: 4, crowns: 2 } } },
        phoenix_rising: { sealedChapters: { m2026_11: { place: null, crowns: 0 } } },
    };
    const crown = buildGuildCrown({ allGuildScores: sealed, students, monthKey: '2026-11', schoolYearKey: '2026-2027', classId: 'c1' });
    assert.equal(crown.sealed, true);
    assert.deepEqual(crown.winners, ['dragon_flame']);
    const dragon = crown.rows.find((r) => r.guildId === 'dragon_flame');
    assert.equal(dragon.crownsBefore, 5);
    assert.equal(dragon.crownsAfter, 10);
    // Every member of the watching class in the winning guild, most Glory first.
    assert.deepEqual(crown.classHeroes.dragon_flame.map((h) => h.name), ['Anna', 'Bill']);
});

test('ties share the crown', () => {
    const tie = {
        dragon_flame: { chapters: { m2026_11: { glory: 18, members: { a: 8, b: 5, c: 5 } } } },
        owl_wisdom: { chapters: { m2026_11: { glory: 12, members: { d: 7, e: 5 } } } },
    };
    const crown = buildGuildCrown({ allGuildScores: tie, students, monthKey: '2026-11', schoolYearKey: '2026-2027' });
    assert.deepEqual(crown.winners.sort(), ['dragon_flame', 'owl_wisdom']);
    assert.match(guildCrownLine(crown), /share the crown of November/);
});

test('nothing to crown outside the year, before the race or with no Glory', () => {
    assert.equal(buildGuildCrown({ allGuildScores: live, students, monthKey: '2026-07', schoolYearKey: '2026-2027' }), null);
    assert.equal(buildGuildCrown({ allGuildScores: live, students, monthKey: '2026-11', schoolYearKey: '2026-2027', firstKey: 'm2026_12' }), null);
    assert.equal(buildGuildCrown({ allGuildScores: { dragon_flame: { chapters: {} } }, students, monthKey: '2026-11', schoolYearKey: '2026-2027' }), null);
    assert.equal(buildGuildCrown({ allGuildScores: {}, students, monthKey: '2026-11', schoolYearKey: '2026-2027' }), null);
});

test('the Guild Hall crowns last month once, in the first two weeks', () => {
    assert.equal(hallCrownChapterKey(new Date(2026, 11, 1)), 'm2026_11');
    assert.equal(hallCrownChapterKey(new Date(2027, 0, 3)), 'm2026_12');
    assert.equal(hallCrownChapterKey(new Date(2026, 11, 1), 'm2026_11'), null);
    assert.equal(hallCrownChapterKey(new Date(2026, 11, 20)), null);
});

test('only a class sorted into guilds gets the Guild of the Month', () => {
    assert.equal(classHasGuildMembers(students, 'c1'), true);
    assert.equal(classHasGuildMembers(students, 'c9'), false);
    const unsorted = Array.from({ length: 10 }, (_, i) => ({ id: `u${i}`, classId: 'u', guildId: null }));
    assert.equal(classHasGuildMembers(unsorted, 'u'), false);
    // One stray student in a guild is not a sorted class.
    assert.equal(classHasGuildMembers([...unsorted.slice(1), { id: 'x', classId: 'u', guildId: 'owl_wisdom' }], 'u'), false);
    // A sorted class with two newcomers still waiting for the Sorting Quiz.
    const sorted = unsorted.map((s, i) => ({ ...s, guildId: i < 8 ? 'dragon_flame' : null }));
    assert.equal(classHasGuildMembers(sorted, 'u'), true);
});
});

describe('Guild flask', () => {
test('the leader always fits, and never looks nearly empty once Glory is flowing', () => {
    for (let top = 0.7; top < 900; top *= 1.013) {
        const m = flaskMeasure(top);
        assert.ok(m.full >= top && top / m.full > 0.6, `${top} in ${m.full}`);
        const lines = m.full / m.step;
        assert.ok(Math.abs(lines - Math.round(lines)) < 1e-9 && lines <= 10, `${m.full}/${m.step}`);
    }
});

test('height is true to the Glory: equal steps rise equally, more is always higher', () => {
    const m = flaskMeasure(7.5);
    const rise = (a, b) => flaskLevel(b, m) - flaskLevel(a, m);
    assert.ok(Math.abs(rise(2, 3) - rise(6, 7)) < 1e-9);
    assert.ok(rise(7.5, 7.54) > 0);
    assert.equal(flaskLevel(0, m), 0);
});

test('the tube holds the hundredths of the number beside it', () => {
    assert.equal(tubeLevel(7.52), 0.52);
    assert.equal(tubeLevel(7.999), 0);
    assert.deepEqual(gloryParts(7.999), ['8', '.00']);
    assert.deepEqual(gloryParts(7.5), ['7', '.50']);
    assert.match(vialHtml({ per: 5.25 }), /translate3d\(0, 75%, 0\)/);
});

test('one star in a guild of fifty is still news', () => {
    const rows = (per) => [{ guildId: 'a', guildName: 'A', live: { perMember: per, place: 1 } }];
    const diff = diffStandings(standingsSnapshot(rows(5)), standingsSnapshot(rows(5.04)));
    assert.equal(diff.changes[0].delta, 0.04);
    assert.match(heraldLines(diff)[0].text, /\+0\.04 Glory/);
});
});

describe('Guild header', () => {
const parts = { chapterName: 'December', wheel: '<button id="fortunes-wheel-btn"></button>', stats: '<button id="guild-stats-expand-toggle"></button>', herald: '<div data-gh="herald"></div>', payout: '<ol class="gh-payout"></ol>', info: '<button data-guild-power-info="true"></button>' };

test('the Guild Hall board carries its doors, the days dial and two lanterns', () => {
    const html = guildHeaderHtml(parts);
    for (const hook of ['qh--guild', 'id="fortunes-wheel-btn"', 'id="guild-stats-expand-toggle"', 'data-gh="herald"', 'data-gh="dial"', 'data-gh="days"', 'data-guild-power-info']) assert.ok(html.includes(hook), hook);
    assert.match(html, /December<\/span> Chapter/);
    assert.equal(html.split('gh-lantern--').length - 1, 2);
    assert.ok(!html.includes('aria-label="Quest League"'), 'no league words on a board without a league');
});

test('a frozen season shows the snowflake and only the resting doors', () => {
    const html = guildHeaderHtml({ ...parts, frozen: true });
    assert.match(html, /Season frozen/);
    assert.ok(!html.includes('gh-payout') && !html.includes('data-gh="dial"') && !html.includes('data-gh="herald"'));
    assert.ok(html.includes('id="guild-stats-expand-toggle"'));
});

test('the painted parts are decoration only', () => {
    for (const html of [bayHtml(), candlesHtml(), lanternHtml()]) assert.match(html, /aria-hidden="true"/);
});

test('the other race headers keep their month and league places', () => {
    const html = questHeaderHtml({ theme: 'road', title: 'Team Quest', kicker: 'k', month: { nameId: 'm', label: 'L' }, league: { pickerId: 'p', matchId: 'q' }, archive: { id: 'a', label: 'A', title: 'B' } });
    assert.ok(html.includes('aria-label="Quest League"'));
});

test('a tab rests only when no look at it finds the tab', () => {
    assert.deepEqual(lookPoints({ left: 0, right: 100, top: 900, bottom: 1200 }, 100, 800), []);
    assert.equal(lookPoints({ left: 0, right: 100, top: -500, bottom: 400 }, 100, 800).length, 3);
    const inside = {}; const root = { getBoundingClientRect: () => ({ left: 0, right: 100, top: 0, bottom: 100 }), contains: (el) => el === inside };
    const win = { innerWidth: 100, innerHeight: 100 };
    assert.equal(isCovered(root, { hidden: false, elementFromPoint: () => inside }, win), false);
    assert.equal(isCovered(root, { hidden: false, elementFromPoint: () => ({}) }, win), true);
    assert.equal(isCovered(root, { hidden: true, elementFromPoint: () => inside }, win), true);
});
});

describe('Guild live', () => {
const row = (guildId, perMember, place, extra = {}) => ({ guildId, guildName: guildId.toUpperCase(), crowns: 0, live: { perMember, place, crowns: 0, ...extra } });

test('snapshot keeps a unique leader only', () => {
    assert.equal(standingsSnapshot([row('a', 5, 1), row('b', 4, 2)]).leader, 'a');
    assert.equal(standingsSnapshot([row('a', 5, 1), row('b', 5, 1)]).leader, null);
    assert.equal(standingsSnapshot([row('a', 5, 1)], { counts: false }).byId.a.place, null);
});

test('a gain with no place change is a plain gain', () => {
    const prev = standingsSnapshot([row('a', 5, 1), row('b', 4, 2)]);
    const next = standingsSnapshot([row('a', 5.5, 1), row('b', 4, 2)]);
    const diff = diffStandings(prev, next);
    assert.equal(diff.changes.length, 1);
    assert.equal(diff.changes[0].delta, 0.5);
    assert.equal(diff.newLeader, null);
    assert.deepEqual(heraldLines(diff).map((l) => l.tone), ['up']);
});

test('rounding noise is not news', () => {
    const prev = standingsSnapshot([row('a', 5, 1)]);
    const next = standingsSnapshot([row('a', 5.004, 1)]);
    assert.equal(diffStandings(prev, next).changes.length, 0);
});

test('overtaking the leader names who was passed', () => {
    const prev = standingsSnapshot([row('a', 5, 1), row('b', 4, 2), row('c', 3, 3)]);
    const next = standingsSnapshot([row('b', 6, 1), row('a', 5, 2), row('c', 3, 3)]);
    const diff = diffStandings(prev, next);
    assert.equal(diff.newLeader, 'b');
    const b = diff.changes.find((c) => c.guildId === 'b');
    assert.deepEqual(b.passed, ['A']);
    const lines = heraldLines(diff, { month: 'October' });
    assert.equal(lines[0].tone, 'lead');
    assert.match(lines[0].text, /B take the lead of October, past A!/);
    assert.ok(lines.some((l) => l.guildId === 'a' && /slip to 2nd/.test(l.text)));
});

test('a storm reads as a loss', () => {
    const prev = standingsSnapshot([row('a', 5, 1), row('b', 4, 2)]);
    const next = standingsSnapshot([row('a', 5, 1), row('b', 3.4, 2)]);
    const lines = heraldLines(diffStandings(prev, next));
    assert.equal(lines[0].tone, 'down');
    assert.match(lines[0].text, /−0\.6/);
});

test('pacer gathers a burst and waits while covered', () => {
    let t = 0;
    const timers = [];
    const setTimer = (fn, ms) => { timers.push({ fn, at: t + ms }); return timers.length; };
    const clearTimer = (id) => { if (timers[id - 1]) timers[id - 1].fn = null; };
    const advance = (ms) => {
        t += ms;
        for (const tm of timers) if (tm.fn && tm.at <= t) { const f = tm.fn; tm.fn = null; f(); }
    };
    let covered = false;
    let runs = 0;
    const pacer = createLivePacer(() => { runs += 1; }, { settle: 200, maxWait: 600, holdPoll: 100, hold: () => covered, now: () => t, setTimer, clearTimer });
    for (let i = 0; i < 3; i++) { pacer.request(); advance(100); }
    assert.equal(runs, 0);
    advance(200);
    assert.equal(runs, 1);
    covered = true;
    pacer.request();
    advance(1000);
    assert.equal(runs, 1);
    assert.equal(pacer.held, true);
    covered = false;
    advance(100);
    assert.equal(runs, 2);
});
});

describe('Guild prizes', () => {
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('every sign on the Wheel has a picture in the Guild Hall', () => {
    const signs = [...read('features/fortunesWheel.js').matchAll(/\{ id: '\w+',\s+emoji: '([^']+)'/g)].map((m) => m[1]);
    assert.ok(signs.length > 60);
    assert.deepEqual(signs.filter((s) => !hasPrizePicture(s)), []);
});

test('every picture has its file and its style', () => {
    const css = read('styles/guild_prizes.css');
    for (const name of new Set(Object.values(PRIZE_PICTURES))) {
        assert.ok(existsSync(new URL(`../assets/guild-hall/prizes/${name}.svg`, import.meta.url)), name);
        assert.ok(css.includes(`.ghp--${name} {`), name);
    }
});

test('a saved label splits into its sign and its words', () => {
    assert.deepEqual(splitPrizeLabel('🗺️ Quest Surge'), ['🗺️', 'Quest Surge']);
    assert.deepEqual(splitPrizeLabel('🌪️ Whirlwind → 🌊 Golden Tide'), ['🌪️', 'Whirlwind → Golden Tide']);
    assert.deepEqual(splitPrizeLabel('An old name'), ['✨', 'An old name']);
    assert.deepEqual(splitPrizeLabel(''), ['✨', 'A spin']);
    assert.match(prizeIconHtml('🌊'), /ghp--wave/);
    assert.match(prizeIconHtml('🪙'), /gq-gold/);
    assert.match(prizeIconHtml('🦄'), /ghi--sparkle/);
});
});

describe('Guild scoring', () => {
async function loadCore() {
  return import('../features/guildScoringCore.js');
}

const ids = (prefix, n) => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

/** A Chapter where each listed member earned the given Glory. */
function chapterOf(gloryByMember) {
  const members = { ...gloryByMember };
  const glory = Object.values(members).reduce((a, b) => a + b, 0);
  return { glory, members };
}

test('a star is 2 Glory, the Banner of Glory adds 1 per star, and nothing multiplies it', async () => {
  const { calculateGuildGloryDelta } = await loadCore();
  assert.equal(calculateGuildGloryDelta({ starDelta: 3 }).totalGloryDelta, 6);
  const banner = calculateGuildGloryDelta({ starDelta: 3, scoreData: { gloryBannerCharges: 2 } });
  assert.equal(banner.totalGloryDelta, 8, 'only two Banner charges were left');
  const old = calculateGuildGloryDelta({ starDelta: 2, scoreData: { gloryMultiplier: 3, chaliceActive: true }, modifiers: [{ multiplier: 2 }] });
  assert.equal(old.totalGloryDelta, 4, 'retired multipliers and chalices are ignored');
});

test('a star taken back costs only its plain Glory', async () => {
  const { calculateGuildGloryDelta } = await loadCore();
  const back = calculateGuildGloryDelta({ starDelta: -1, scoreData: { gloryBannerCharges: 3 } });
  assert.equal(back.totalGloryDelta, -2);
  assert.equal(calculateGuildGloryDelta({ directGlory: 5 }).totalGloryDelta, 5);
});

test('an exact Glory change is exactly that size', async () => {
  const { exactGuildGloryDelta } = await loadCore();
  assert.equal(exactGuildGloryDelta({ starDelta: -1, glory: -3 }).totalGloryDelta, -3);
});

test('Chapter keys are calendar months and name the month', async () => {
  const { chapterKeyFor, chapterKeyFromMonthKey, chapterName, chapterShortName, schoolYearChapterKeys, chapterDaysLeft } = await loadCore();
  assert.equal(chapterKeyFor(new Date(2026, 9, 3)), 'm2026_10');
  assert.equal(chapterKeyFromMonthKey('2026-11'), 'm2026_11');
  assert.equal(chapterKeyFromMonthKey('m2026_11'), 'm2026_11');
  assert.equal(chapterKeyFromMonthKey('nope'), null);
  assert.equal(chapterName('m2027_01'), 'January');
  assert.equal(chapterShortName('m2026_09'), 'Sep');
  const keys = schoolYearChapterKeys('2026-2027');
  assert.equal(keys.length, 10);
  assert.equal(keys[0], 'm2026_09');
  assert.equal(keys[9], 'm2027_06');
  assert.equal(chapterDaysLeft(new Date(2026, 9, 31)), 1);
  assert.equal(chapterDaysLeft(new Date(2026, 9, 1)), 31);
});

test('only a school year\'s own Chapters are read', async () => {
  const { isChapterOfSchoolYear, guildChapterBook } = await loadCore();
  assert.equal(isChapterOfSchoolYear('m2026_09', '2026-2027'), true);
  assert.equal(isChapterOfSchoolYear('m2027_08', '2026-2027'), true);
  assert.equal(isChapterOfSchoolYear('m2026_08', '2026-2027'), false);
  const book = guildChapterBook({
    chapters: { m2026_06: { glory: 9 }, m2026_10: { glory: 4 } },
    sealedChapters: { m2026_05: { crowns: 5 }, m2026_09: { crowns: 3 } },
  }, '2026-2027');
  assert.deepEqual(Object.keys(book.chapters), ['m2026_10']);
  assert.deepEqual(Object.keys(book.sealed), ['m2026_09']);
});

test('a Chapter is won on Glory per member, so size never decides it', async () => {
  const { chapterTally, rankChapter } = await loadCore();
  const small = ids('s', 5);
  const big = ids('b', 20);
  // Every member of both guilds earns 10 Glory, but four big-guild stars carry 30 each.
  const smallChapter = chapterOf(Object.fromEntries(small.map((id) => [id, 10])));
  const bigChapter = chapterOf(Object.fromEntries(big.slice(0, 4).map((id) => [id, 30])));
  const ranked = rankChapter({
    small: chapterTally(smallChapter, small),
    big: chapterTally(bigChapter, big),
  });
  assert.equal(chapterTally(bigChapter, big).glory, 120, 'more raw Glory');
  assert.equal(ranked.small.place, 1, 'but fewer Glory each');
  assert.equal(ranked.big.place, 2);
  assert.equal(ranked.small.crowns, 5 + 1, '1st place plus the Unity Seal');
  assert.equal(ranked.big.crowns, 3, '2nd place, no Unity Seal');
});

test('Chapter places pay 5, 3, 2, 1; ties share the higher place; no Glory pays nothing', async () => {
  const { rankChapter } = await loadCore();
  const r = rankChapter({
    a: { perMember: 8, unity: false },
    b: { perMember: 8, unity: false },
    c: { perMember: 3, unity: false },
    d: { perMember: 0, unity: false },
  });
  assert.equal(r.a.place, 1);
  assert.equal(r.b.place, 1);
  assert.equal(r.a.crowns, 5);
  assert.equal(r.b.crowns, 5);
  assert.equal(r.c.place, 3);
  assert.equal(r.c.crowns, 2);
  assert.equal(r.d.place, null);
  assert.equal(r.d.crowns, 0);
});

test('the Unity Seal needs 4 in 5 members with 6 Glory, and any guild can win it', async () => {
  const { chapterTally, rankChapter } = await loadCore();
  const team = ids('m', 10);
  const eight = chapterOf(Object.fromEntries(team.slice(0, 8).map((id) => [id, 6])));
  const seven = chapterOf(Object.fromEntries(team.slice(0, 7).map((id) => [id, 6])));
  const t8 = chapterTally(eight, team);
  const t7 = chapterTally(seven, team);
  assert.equal(t8.unityNeeded, 8);
  assert.equal(t8.unity, true);
  assert.equal(t7.unity, false);
  const r = rankChapter({ x: { ...t7, perMember: 9 }, y: t8 });
  assert.equal(r.x.crowns, 5, '1st place without the seal');
  assert.equal(r.y.crowns, 3 + 1, '2nd place with the seal');
  // Small guilds round the share up: 3 members need 3.
  assert.equal(chapterTally({}, ids('t', 3)).unityNeeded, 3);
  assert.equal(chapterTally({}, ids('f', 5)).unityNeeded, 4);
});

test('Glory earned by members who left leaves the Chapter with them', async () => {
  const { chapterTally } = await loadCore();
  const t = chapterTally({ glory: 30, members: { a: 10, b: 10, gone: 10 } }, ['a', 'b']);
  assert.equal(t.glory, 20);
  assert.equal(t.perMember, 10);
  assert.equal(t.contributors, 2);
  assert.equal(chapterTally({ glory: 4, members: {} }, []).perMember, 0, 'an empty guild scores 0');
});

test('finished Chapters are sealed once, from the first Crown Chapter on', async () => {
  const { chaptersToSeal } = await loadCore();
  const guilds = {
    a: { chapters: { m2026_09: { glory: 4 }, m2026_10: { glory: 2 } }, sealedChapters: {} },
    b: { chapters: { m2026_09: { glory: 6 } }, sealedChapters: {} },
  };
  const now = new Date(2026, 10, 2);
  assert.deepEqual(chaptersToSeal(guilds, '2026-2027', now), ['m2026_09', 'm2026_10']);
  assert.deepEqual(chaptersToSeal(guilds, '2026-2027', now, 'm2026_10'), ['m2026_10'], 'a warm-up month is never sealed');
  const sealed = {
    a: { ...guilds.a, sealedChapters: { m2026_09: { crowns: 3 } } },
    b: { ...guilds.b, sealedChapters: { m2026_09: { crowns: 5 } } },
  };
  assert.deepEqual(chaptersToSeal(sealed, '2026-2027', now), ['m2026_10']);
  assert.deepEqual(chaptersToSeal(sealed, '2026-2027', new Date(2026, 9, 15)), [], 'the running Chapter waits');
});

test('the year is ranked on Crowns, then the year\'s Glory per member', async () => {
  const { compareCrownRaceRows, sharedPlaces } = await loadCore();
  const rows = [
    { guildName: 'A', crowns: 9, yearGloryPerMember: 50 },
    { guildName: 'B', crowns: 12, yearGloryPerMember: 20 },
    { guildName: 'C', crowns: 9, yearGloryPerMember: 60 },
  ].sort(compareCrownRaceRows);
  assert.deepEqual(rows.map((r) => r.guildName), ['B', 'C', 'A']);
  assert.deepEqual(sharedPlaces(rows), [0, 1, 1]);
});

test('Glory earned by students who left leaves the guild with them', async () => {
  const { countedGuildGlory } = await loadCore();
  const guild = { activeSchoolYearKey: '2026-2027', memberGloryYear: '2026-2027', totalGlory: 130, memberGlory: { a: 40, b: 50, gone: 30 } };
  assert.deepEqual(countedGuildGlory(guild, ['a', 'b']), { countedGlory: 100, leaversGlory: 30, memberGloryReady: true });
  const lastYearMap = { ...guild, memberGloryYear: '2025-2026' };
  assert.equal(countedGuildGlory(lastYearMap, ['a', 'b']).countedGlory, 130, 'an old year\'s map is ignored');
});

test('Glory left on members with no stars is found so it can be taken back', async () => {
  const { findOrphanMemberGlory } = await loadCore();
  const guild = { activeSchoolYearKey: 'Y', memberGloryYear: 'Y', totalGlory: 16, memberGlory: { tested: 12, real: 4, gone: 0 } };
  assert.deepEqual(findOrphanMemberGlory(guild, ['tested', 'real'], { real: 2 }), [{ studentId: 'tested', glory: -12 }]);
  assert.deepEqual(findOrphanMemberGlory({ ...guild, memberGloryYear: 'X' }, ['tested'], {}), [], 'not before the map is built');
});

test('Unity progress reads members, ready and needed from one tally (26 members, 20 ready)', async () => {
  const { chapterTally, rankChapter, unityProgress, unityProgressLabel } = await loadCore();
  const team = ids('u', 26);
  const glory = Object.fromEntries(team.map((id, i) => [id, i < 20 ? 6 : 2]));
  glory.gone = 6; // a leaver's Glory never counts toward the Seal
  const tally = chapterTally(chapterOf(glory), team);
  const live = rankChapter({ g: tally }).g;
  const p = unityProgress(live);
  assert.deepEqual({ ready: p.ready, members: p.members, needed: p.needed, missing: p.missing }, { ready: 20, members: 26, needed: 21, missing: 1 });
  assert.equal(unityProgressLabel(p), '20 of 26 ready · 21 needed');
  // Above the line it never claims more needed than members, and ready is never capped at "needed".
  const all = unityProgress(chapterTally(chapterOf(Object.fromEntries(team.map((id) => [id, 8]))), team));
  assert.equal(all.ready, 26);
  assert.equal(unityProgressLabel(all), '26 of 26 ready · enough to seal');
  assert.equal(unityProgressLabel(unityProgress(chapterTally({}, []))), 'No members yet');
});
});
