import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { goodNews, homeworkWaiting, nextClassOf, untilLabel, weekAhead } from '../features/homeCardFacts.mjs';
import { boardCardHtml, newsCardHtml, weekCardHtml, wonderCardHtml } from '../features/homeCardsView.mjs';
import { buildDragonPage, buildFestivalPage, buildOathsPage, buildSealsPage, buildStarfallPage, buildTrainingPage, LOWER_PAGE_COUNT, pickLowerPages } from '../features/homeChroniclePages.mjs';
import { directCards, directHome, directNotes, directPhoneCards, HOME_PIECES, homeMoment, NOTE_WEIGHT } from '../features/homeDirector.mjs';
import { getHomeClassActions, getHomeGlobalTools, HOME_CLASS_ACTION_LIMIT, HOME_GLOBAL_TOOL_LIMIT } from '../features/homeGlobalTools.mjs';
import { composeHomeGreeting, skyMood } from '../features/homeGreetingWords.mjs';
import { raceBoard, raceRowsHtml, raceWords, skyLandmark } from '../features/homeRace.mjs';
import { farRealmHtml, realmParty, villageRealmHtml } from '../features/homeRealm.mjs';
import { dayOnTheGreen, isFeastDay } from '../features/homeSchoolFacts.mjs';
import { untilWords } from '../features/homeSundialWords.mjs';
import { dayTaleHtml, splitTale, taleCompany, taleLook } from '../features/homeTale.mjs';
import { buntingHtml } from '../features/homeVillage.mjs';
import { storyCardHtml, storyParagraphs, toolEdgesHtml } from '../features/homeVillageView.mjs';
import { wonderOf } from '../features/homeWonderCore.mjs';
import { BEYOND_MARKS } from '../features/questWorld/starwardWay.mjs';
import * as library from '../features/wonderLibrary/index.mjs';
import { WAVE_MS, waveMoment } from '../ui/homeArrivalPlan.mjs';
import { readFile, readFileSync, ROOT } from './helpers/source.mjs';

describe('Home arrival', () => {
const star = { x: 200, y: 30 };

test('nothing on Home opens before Lumi has settled on the header', () => {
    for (const p of [star, { x: 0, y: 0 }, { x: 1366, y: 768 }]) assert.ok(waveMoment(star, p, { from: 2230 }) >= 2230);
});

test('the light runs out from her: near pieces open first, the far corner last', () => {
    const at = [[200, 120], [300, 400], [900, 600], [1360, 760]].map(([x, y]) => waveMoment(star, { x, y }));
    assert.deepEqual([...at].sort((a, b) => a - b), at);
    assert.ok(at[3] <= WAVE_MS && at[3] > WAVE_MS * 0.7);
});

test('phone light reaches the title, class controls, greeting and dock in order', () => {
    for (const [wide, high] of [[390, 844], [844, 390], [768, 1024]]) {
        const source = { x: wide / 2, y: 0 };
        const times = [20, 72, 150, high - 80].map(y => waveMoment(source, { x: source.x, y }, { from: 560, wide, high }));
        assert.ok(times[0] > 560 && times[3] < 560 + WAVE_MS);
        assert.ok(times.every((t, i) => !i || t > times[i - 1]));
    }
});

test('no stylesheet animates a bare state class (.is-turning): it would play on every other screen too, as it once did on the village', () => {
    const dir = new URL('../styles/', import.meta.url);
    const loose = [];
    for (const file of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.css'))) {
        const css = readFileSync(new URL(file.replaceAll('\\', '/'), dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        for (const [, selectors] of css.matchAll(/(?<=^|[{}])\s*([^{}@%]+)\{[^{}]*animation(?:-name)?:(?!\s*none)/g)) {
            selectors.split(/,(?![^(]*\))/).forEach((s) => { if (/^\s*\.is-[\w-]+(::?[\w-]+)?\s*$/.test(s)) loose.push(`${file}: ${s.trim()}`); });
        }
    }
    assert.deepEqual(loose, []);
});

test('no stylesheet hides a bare state class (.is-tucked): Home once took the marketkeeper off the Market that way', () => {
    const dir = new URL('../styles/', import.meta.url);
    const loose = [];
    for (const file of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.css'))) {
        const css = readFileSync(new URL(file.replaceAll('\\', '/'), dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        for (const [, selectors] of css.matchAll(/(?<=^|[{}])\s*([^{}@%]+)\{[^{}]*(?:display:\s*none|visibility:\s*hidden)/g)) {
            selectors.split(/,(?![^(]*\))/).forEach((s) => { if (/^\s*\.is-[\w-]+\s*$/.test(s)) loose.push(`${file}: ${s.trim()}`); });
        }
    }
    assert.deepEqual(loose, []);
});
});

// Home's lower cards: their facts, their markup and the director's choice of columns.
describe('Home cards', () => {
const NOW = new Date(2026, 10, 24, 11); // a Tuesday
const day = (n, h = 12) => new Date(2026, 10, 24 + n, h);
const parseDate = (t) => { const [d, m, y] = t.split('-').map(Number); return new Date(y, m - 1, d); };
const dmy = (d) => `${d.getDate()}-${d.getMonth() + 1}-${d.getFullYear()}`;
const A = { id: 'a', name: 'Alpha', timeStart: '16:00' }; const B = { id: 'b', name: 'Beta', timeStart: '17:00' };

test('the week starts today; when all of it is free it starts with the first lesson after', () => {
    const week = weekAhead({ now: NOW, lessonsOn: (d) => (d.getDay() === 4 ? [A, B] : []) });
    assert.deepEqual([week.after, week.days.length, week.days[0].inDays, week.lessons, week.most], [false, 7, 0, 2, 2]);
    const later = weekAhead({ now: NOW, lessonsOn: (d) => (d >= day(12, 0) ? [A] : []) });
    assert.deepEqual([later.after, later.days[0].inDays], [true, 12]);
    assert.equal(weekAhead({ now: NOW, lessonsOn: () => [] }), null);
});

test('homework waits for the first lesson after it was set, then leaves', () => {
    const meets = (id, d) => (id === 'a' ? [2, 4] : [1, 3]).includes(d.getDay());
    const at = (n) => ({ seconds: day(n).getTime() / 1000 });
    const notes = homeworkWaiting({
        now: NOW, meets, classes: [A, B, { id: 'c', name: 'None' }],
        assignments: [{ classId: 'a', text: 'old', createdAt: at(-7) }, { classId: 'a', text: 'p. 4', createdAt: at(-5) }, { classId: 'b', text: 'done', createdAt: at(-6) }]
    });
    assert.deepEqual(notes.map((n) => [n.cls.id, n.text, n.when]), [['a', 'p. 4', 'today']]);
    assert.equal(untilLabel(day(1), NOW), 'tomorrow');
});

const heroes = [{ id: 's1', name: 'Ann Vale', classId: 'a' }, { id: 's2', name: 'Ben Moss', classId: 'b' }, { id: 's9', name: 'Far Away', classId: 'z' }];
const power = (studentId, n, stars = 3, reason = 'focus') => ({ studentId, reason, stars, date: dmy(day(n)) });

test('good news: only my classes, only this week, one line for each hero', () => {
    const news = goodNews({
        now: NOW, parseDate, classes: [A, { ...B, questCompletedAt: day(-1) }], students: heroes,
        awardLogs: [power('s1', -1), power('s1', -2), power('s2', -1, 2), power('s2', -8), power('s9', 0)],
        bounties: [{ classId: 'a', title: 'T', status: 'completed', claimedAt: day(-2) }, { classId: 'a', title: 'Dragon', status: 'completed', claimedAt: day(-2), source: 'quiet_dragon' }],
        pages: [{ classId: 'b', hero: 'Ben Moss', date: dmy(NOW) }]
    });
    assert.deepEqual(news.map((n) => [n.kind, n.name]), [['crown', 'Ben'], ['portal', 'Beta'], ['power', 'Ann'], ['bounty', 'Alpha']]);
});

test('what people typed is escaped, and empty cards are no cards', () => {
    const evil = { id: 'a', name: '<i>x</i>', timeStart: '16:00', logo: '🦊' };
    const html = boardCardHtml([{ cls: evil, text: '<script>', pages: 1, when: 'today' }])
        + newsCardHtml([{ kind: 'bounty', cls: evil, name: evil.name, words: 'won <u>', when: 'today', hero: null }])
        + weekCardHtml(weekAhead({ now: NOW, lessonsOn: () => [evil] })) + wonderCardHtml({ id: 'w', name: 'n', say: '<s>' }, { cls: evil });
    assert.doesNotMatch(html, /<i>x|<script|<u>|<s>/);
    assert.equal(boardCardHtml([]) + newsCardHtml([]) + weekCardHtml(null) + wonderCardHtml(null), '');
});

test('the wonder stays the same through the day, and the answer is not on the page until asked for', () => {
    for (const league of ['Pre-Junior', 'Junior B', 'A', 'D']) {
        const seen = new Set();
        for (let turn = 0; turn < 12; turn += 1) {
            const one = wonderOf(library, { league, classId: 'a', date: NOW, turn });
            assert.deepEqual(one, wonderOf(library, { league, classId: 'a', date: NOW, turn }));
            assert.ok(one.name && one.say, `${league} ${turn}`);
            if (one.answer) assert.ok(!wonderCardHtml(one).includes('hlc-wonder__answer') && wonderCardHtml(one, { shown: true }).includes('hlc-wonder__answer'));
            seen.add(one.id);
        }
        assert.equal(seen.size, 12, `${league}: no wonder twice`);
    }
});

test('the wonder is for the class with you now, else the next one', () => {
    const rows = [{ cls: A, status: 'past' }, { cls: { id: 'x' }, status: 'now' }, { cls: B, status: 'later' }];
    assert.equal(nextClassOf({ rows, mineIds: new Set(['a', 'b']) }), B);
    assert.equal(nextClassOf({ rows: [], week: weekAhead({ now: NOW, lessonsOn: (d) => (d.getDay() === 4 ? [A] : []) }) }), A);
});

const both = (n) => ({ main: n, side: n });
const FULL = { story: both(28), race: both(55), soon: both(23), week: both(24), news: both(25), board: both(20), wonder: both(18) };
const sum = (keys, h) => keys.reduce((n, k) => n + h[k].main + 2, 0);

test('the director fills both columns evenly, with the story, the race and what is coming always there', () => {
    for (const stepKind of ['now', 'next', 'tell', 'done', '']) {
        for (const without of [[], ['story'], ['week'], ['news', 'board']]) {
            const heights = Object.fromEntries(Object.entries(FULL).filter(([k]) => !without.includes(k)));
            const { main, side } = directCards({ stepKind, heights }); const all = [...main, ...side];
            assert.equal(new Set(all).size, all.length);
            ['story', 'race', 'soon'].filter((k) => heights[k]).forEach((k) => assert.ok(all.includes(k)));
            assert.equal(side[0], 'race'); if (heights.story) assert.equal(main[0], 'story');
            assert.ok(!side.includes('week'), 'seven days need the wide column');
            assert.ok(all.length <= (6));
            assert.ok(Math.abs(sum(main, heights) - sum(side, heights)) <= 16, `${stepKind} without ${without}: ${main} | ${side}`);
        }
    }
});

test('the moment decides what comes first, and a new school still has a page', () => {
    assert.equal(directPhoneCards({ stepKind: 'now', heights: FULL })[0], 'wonder');
    assert.equal(directPhoneCards({ stepKind: 'tell', heights: FULL })[0], 'news');
    assert.deepEqual(directCards({ view: 'class', stepKind: 'now', heights: FULL }).under, ['wonder', 'news']);
    assert.equal(directCards({ heights: { race: both(15), soon: both(15), wonder: both(18) } }).main[0], 'wonder');
    assert.deepEqual(directCards({ heights: { race: both(15) } }), { main: [], side: ['race'] });
});
});

describe('Home chronicle pages', () => {
const now = new Date(2026, 10, 6, 12);

test('Training Grounds page shows all four games and the next bonus star', () => {
    const page = buildTrainingPage({
        story: { storyAdditionsCount: 3, currentWord: 'brave', currentSentence: 'The fox <ran>' },
        games: { hoard: { rounds: 2, log: [{ date: '2026-11-04', ok: true }] }, map: { rounds: 1, log: [] } },
        now
    });
    assert.equal(page.kind, 'training');
    for (const name of ['Story', 'Hoard', 'Map', 'Council']) assert.match(page.summary, new RegExp(`>${name}<`));
    assert.match(page.summary, /Map or Story/);
    assert.match(page.summary, /bonus star/);
    assert.match(page.detail, /The Vanishing Hoard/);
    assert.match(page.detail, /&lt;ran&gt;/);
    assert.doesNotMatch(page.summary + page.detail, /today's stars/i);
    assert.equal(page.open.tab, 'reward-ideas-tab');
});

test('Training Grounds page with nothing played is marked empty', () => {
    const page = buildTrainingPage({ now });
    assert.equal(page.empty, true);
    assert.match(page.summary, /Four games are ready/);
});

test('Starfall page appears only when stars wait, and names every hero', () => {
    assert.equal(buildStarfallPage({ waiting: [] }), null);
    const waiting = Array.from({ length: 9 }, (_, i) => ({ studentId: `s${i}`, bonusAmount: 0.5 }));
    const names = Object.fromEntries(waiting.map((w, i) => [w.studentId, `Hero${i} Surname`]));
    const page = buildStarfallPage({ waiting, names });
    assert.match(page.summary, /4\.5/);
    for (let i = 0; i < 9; i++) assert.match(page.detail, new RegExp(`Hero${i}<`));
    assert.doesNotMatch(page.detail, /\+\d/);
});

test('Oaths page counts burning, ready and kept this month only', () => {
    const oaths = [
        { id: 'a', status: 'active' }, { id: 'b', status: 'active' },
        { id: 'c', status: 'kept', keptAt: new Date(2026, 10, 2) },
        { id: 'd', status: 'kept', keptAt: new Date(2026, 9, 2) }
    ];
    const page = buildOathsPage({ oaths, readyIds: ['a'], now });
    assert.match(page.summary, /<b>2<\/b><small>burning/);
    assert.match(page.summary, /<b>1<\/b><small>ready/);
    assert.match(page.summary, /<b>1<\/b><small>kept/);
    assert.equal(page.real, true);
    assert.equal(buildOathsPage({ oaths: null }), null);
});

test('Seals page lists every hero of the week, nobody behind +N', () => {
    const seal = { name: 'Seal of Focus', icon: 'fa-bullseye', tint: '#c8711f' };
    const presses = Array.from({ length: 7 }, (_, i) => ({ name: `Kid${i} X`, seal, at: now.getTime() - i * 3600000 }));
    presses.push({ name: 'Old One', seal, at: now.getTime() - 9 * 86400000 });
    const page = buildSealsPage({ presses, now });
    assert.match(page.summary, /7 seals/);
    for (let i = 0; i < 7; i++) assert.match(page.detail, new RegExp(`Kid${i}<`));
    assert.doesNotMatch(page.detail, /Old/);
});

test('Dragon page sums the week', () => {
    const page = buildDragonPage({ sessions: [{ at: new Date(2026, 10, 5), minutes: 4, reward: 'Gold' }, { at: new Date(2026, 10, 3), minutes: 3 }], now });
    assert.match(page.summary, /<b>7<\/b> calm minutes/);
    assert.equal(buildDragonPage({ sessions: [], now }).real, false);
});

test('Bottom row always has three pages, real news first, in a stable order', () => {
    const festival = buildFestivalPage({ next: { id: 'christmas', name: 'Christmas', tagline: 'Twinkly', days: 20 } });
    const seals = buildSealsPage({ presses: [], now });
    const dragon = buildDragonPage({ sessions: [{ at: now, minutes: 2 }], now });
    const oaths = buildOathsPage({ oaths: [], now });
    const starfall = buildStarfallPage({ waiting: [{ studentId: 'a' }], names: { a: 'Ann' } });
    let row = pickLowerPages({ starfall, oaths, seals, dragon, festival });
    assert.equal(row.length, LOWER_PAGE_COUNT);
    assert.deepEqual(row.map((p) => p.kind), ['starfall', 'dragon', 'festival']);
    row = pickLowerPages({ oaths: null, seals, dragon: buildDragonPage({ now }), festival: buildFestivalPage({ next: { id: 'easter', name: 'Easter', tagline: 'Eggs', days: 120 } }) });
    assert.deepEqual(row.map((p) => p.kind), ['seals', 'dragon', 'festival']);
});
});

describe('Home director', () => {
const laptop = { width: 1366, height: 498 };
const wall = { width: 1920, height: 790 };
const N = NOTE_WEIGHT;

test('the next step says which moment it is', () => {
    ['now', 'roll', 'stars'].forEach((k) => assert.equal(homeMoment(k), 'lesson'));
    ['before', 'next'].forEach((k) => assert.equal(homeMoment(k), 'before'));
    ['tell', 'done'].forEach((k) => assert.equal(homeMoment(k), 'after'));
    assert.equal(homeMoment(undefined), 'free');
});

test('a lesson keeps the page quiet even on a big screen; before it there is time to read', () => {
    const during = directHome({ view: 'class', stepKind: 'stars', room: wall });
    assert.deepEqual(during.pieces, { road: 'small', weather: 'small' });
    assert.equal(during.notes.most, 2);
    const before = directHome({ view: 'class', stepKind: 'before', room: wall });
    assert.deepEqual(before.pieces, { road: 'open', weather: 'open' });
});

test('less room never opens more', () => {
    for (const view of ['class', 'school']) for (const stepKind of ['', 'before', 'stars', 'tell']) {
        const count = (height) => Object.values(directHome({ view, stepKind, room: { width: 1366, height }, facts: { tale: true } }).pieces).filter((p) => p === 'open').length;
        assert.equal(count(360) <= count(498), true, `${view} ${stepKind}`);
        assert.equal(count(660) <= count(900), true, `${view} ${stepKind}`);
    }
});

test('what the teacher opened or folded wins over the moment', () => {
    const own = directHome({ view: 'class', stepKind: 'stars', room: laptop, choices: { road: 'open' } });
    assert.equal(own.pieces.road, 'open');
    assert.equal(own.ownChoices, true);
    assert.equal(directHome({ view: 'class', stepKind: 'before', room: wall, choices: { road: 'small' } }).pieces.road, 'small');
});

test('every piece is always on the page, open or small, and a missing one is not invented', () => {
    for (const view of ['class', 'school']) {
        const { pieces } = directHome({ view, room: { width: 1024, height: 300 }, facts: { tale: true } });
        assert.deepEqual(Object.keys(pieces).sort(), [...HOME_PIECES[view]].sort());
        assert.ok(Object.values(pieces).every((p) => p === 'open' || p === 'small'));
    }
    assert.equal('tale' in directHome({ view: 'school' }).pieces, false);
});

test('weather that has not arrived is not worth the room', () => {
    assert.equal(directHome({ view: 'school', room: wall, facts: { noWeather: true } }).pieces.weather, 'small');
});

test('Roll Call and Award Stars never leave the edge', () => {
    ['', 'before', 'now', 'done'].forEach((stepKind) => assert.deepEqual(directHome({ view: 'class', stepKind }).tools.left.slice(0, 2), ['roll-call', 'award-stars']));
});

test('notes: the weightiest that fit, in page order', () => {
    const { shown, hidden } = directNotes([N.rescue, N.hero, N.bounty, N.soon, N.today], { room: 3, most: 3 });
    assert.deepEqual(shown, [true, false, true, false, true]);
    assert.equal(hidden, 2);
});

test('notes that wait for a press are never tucked away', () => {
    const weights = [N.ready, N.start, 90, N.mustSee, N.hero];
    for (const plan of [{ room: 1, most: 1 }, { room: 1, most: 1, choice: 'small' }, { room: 0, most: 0, least: 200 }]) assert.deepEqual(directNotes(weights, plan).shown, [true, true, true, true, false]);
});

test('during a lesson what is only for later waits behind "more"; opening shows all', () => {
    const plan = directHome({ view: 'class', stepKind: 'stars', room: wall }).notes;
    assert.deepEqual(directNotes([N.today, N.soon, N.hero], plan), { shown: [true, false, false], hidden: 2 });
    assert.deepEqual(directNotes([N.today, N.soon, N.hero], { ...plan, choice: 'open' }), { shown: [true, true, true], hidden: 0 });
});

test('"1 more" never takes the place of the note itself', () => {
    assert.equal(directNotes([80, 70, 60, 50], { room: 4, most: 3 }).hidden, 0);
    assert.deepEqual(directNotes([], { room: 3, most: 3 }), { shown: [], hidden: 0 });
});
});

describe('Home global tools', () => {
const all = () => true;
const none = () => false;

// Bottom nav tabs and the header gear are one click away, so Home must not repeat them.
const ONE_CLICK_ELSEWHERE = ['open-settings', 'open-my-classes'];

test('full plan shows six tools led by today’s plan, none duplicating one-click navigation', () => {
    const tools = getHomeGlobalTools({ canUseFeature: all, myLessonsToday: 3, myClassCount: 5 });
    assert.equal(tools.length, HOME_GLOBAL_TOOL_LIMIT);
    assert.deepEqual(tools.map(t => t.id), ['plan-today', 'new-class', 'quiz', 'family', 'hero-archive', 'team-archive']);
    assert.ok(tools.every(t => !ONE_CLICK_ELSEWHERE.includes(t.action) && !t.tab));
    assert.equal(tools[0].hint, '3 lessons today');
    assert.equal(tools[1].hint, 'You run 5 classes');
    assert.ok(tools.every(t => !('flag' in t)));
});

test('hints read naturally for one and for none', () => {
    const [plan, create] = getHomeGlobalTools({ canUseFeature: all, myLessonsToday: 1, myClassCount: 1 });
    assert.equal(plan.hint, '1 lesson today');
    assert.equal(create.hint, 'You run 1 class');
    const [plan0, create0] = getHomeGlobalTools({ canUseFeature: all });
    assert.equal(plan0.hint, 'No lessons today');
    assert.equal(create0.hint, 'Start your first class');
});

test('gated tools drop out and settings shortcuts fill the space', () => {
    const tools = getHomeGlobalTools({ canUseFeature: none, myClassCount: 2 });
    assert.deepEqual(tools.map(t => t.id), ['new-class', 'hero-archive', 'team-archive', 'student-fixes', 'last-lessons']);
    assert.equal(tools.find(t => t.id === 'student-fixes').subtab, 'manage');
    assert.equal(tools.find(t => t.id === 'last-lessons').subtab, 'planning');
});

test('class actions skip bottom-nav tabs and carry the class id', () => {
    const tools = getHomeClassActions({ classId: 'c1', heroCount: 12, absentToday: 2 });
    assert.deepEqual(tools.map(t => t.id), ['roll-call', 'team-maker', 'fair-picker', 'hero-duels', 'roster', 'report', 'edit', 'prodigies']);
    assert.ok(tools.every(t => t.classId === 'c1' && !t.tab));
    assert.equal(tools[0].hint, '2 away today');
    assert.equal(tools[1].hint, 'Split 10 into teams');
    assert.equal(tools[2].hint, 'Everyone gets a turn');
    assert.equal(tools[3].hint, 'Heroes face off');
    assert.equal(tools[4].hint, '12 heroes');
    assert.equal(getHomeClassActions({ classId: 'c1', absentToday: 1 })[0].hint, '1 away today');
    assert.equal(getHomeClassActions({ classId: 'c1' })[0].hint, 'Mark who is away');
});

test('Teacher Boon leads during its window and says who received it', () => {
    const open = getHomeClassActions({ classId: 'c1', boonWindow: true });
    assert.equal(open[0].id, 'teacher-boon');
    assert.equal(open[0].hint, 'Open this week');
    assert.equal(open.length, HOME_CLASS_ACTION_LIMIT);
    const given = getHomeClassActions({ classId: 'c1', boonWindow: true, boonGivenTo: 'Maria' });
    assert.equal(given[0].hint, 'Given to Maria');
});

test('Team Maker and Fair Picker hints follow today\'s teams and the turn round', () => {
    const tools = getHomeClassActions({ classId: 'c1', heroCount: 12, teamsToday: 4, waitingTurns: 5, fairRoundStarted: true });
    assert.equal(tools.find(t => t.id === 'team-maker').hint, '4 teams today');
    assert.equal(tools.find(t => t.id === 'fair-picker').hint, '5 still waiting');
    // Class tools only: they always follow the selected class, so Global Tools never offer them.
    const global = getHomeGlobalTools({ canUseFeature: all, myClassCount: 2 });
    assert.ok(!global.some(t => t.id === 'team-maker' || t.id === 'fair-picker' || t.id === 'hero-duels'));
});

test('Hero Duels is a projector game: the phone keeps its eight class actions without it', () => {
    const phone = getHomeClassActions({ classId: 'c1', heroCount: 12, boonWindow: true, projector: false });
    assert.ok(!phone.some(t => t.id === 'hero-duels'));
    assert.equal(phone.length, 8);
    assert.equal(getHomeClassActions({ classId: 'c1', heroCount: 12 }).find(t => t.id === 'hero-duels').action, 'open-hero-duels');
});
});

describe('Home greeting words', () => {
const tuesdayMorning = new Date(2026, 9, 27, 10, 0);

test('a class in view is greeted by its name, the general view greets the heroes', () => {
    const cls = composeHomeGreeting({ mode: 'class', className: 'Owls', part: 'morning', now: tuesdayMorning });
    assert.equal(cls.hello, 'Good Morning');
    assert.equal(cls.name, 'Owls');
    const all = composeHomeGreeting({ mode: 'general', part: 'morning', now: tuesdayMorning });
    assert.equal(all.name, 'Heroes');
    assert.notEqual(cls.line, all.line);
});

test('the evening after an early sunset is still Good Evening, never Good Night', () => {
    const g = composeHomeGreeting({ mode: 'class', className: 'Owls', part: 'night', now: new Date(2026, 11, 3, 18, 30) });
    assert.equal(g.hello, 'Good Evening');
});

test('the line follows the sky', () => {
    const rain = composeHomeGreeting({ mode: 'class', className: 'Owls', part: 'morning', scene: { condition: 'rain', precip: 'rain' }, now: tuesdayMorning });
    assert.equal(rain.mood, 'rain');
    assert.equal(rain.icon, 'fa-cloud-rain');
    const snow = composeHomeGreeting({ mode: 'class', className: 'Owls', part: 'morning', scene: { condition: 'snow' }, now: tuesdayMorning });
    assert.equal(snow.mood, 'snow');
    assert.notEqual(rain.key, snow.key);
    assert.equal(skyMood({ condition: 'clear', isNight: true, stars: true }), 'stars');
    assert.equal(skyMood({ condition: 'clear' }, { temp: 34 }), 'hot');
    assert.equal(skyMood({ condition: 'clear', isNight: true }, { temp: 34 }), 'night');
});

test('the same day, sky and class always give the same words (no flicker on redraw)', () => {
    const a = composeHomeGreeting({ mode: 'class', className: 'Owls', part: 'morning', scene: { condition: 'rain', precip: 'rain' }, now: tuesdayMorning });
    const b = composeHomeGreeting({ mode: 'class', className: 'Owls', part: 'morning', scene: { condition: 'rain', precip: 'rain' }, now: new Date(2026, 9, 27, 11, 40) });
    assert.equal(a.key, b.key);
});

test('young leagues get their own short lines', () => {
    const young = composeHomeGreeting({ mode: 'class', className: 'Junior A', young: true, part: 'morning', scene: { condition: 'snow' }, now: tuesdayMorning });
    assert.match(young.line, /snow/i);
    assert.equal(young.line, 'Look, snow! A magic day to play and learn!');
});
});

describe('Home party card', () => {
const load = () => import('../features/homePartyCard.mjs');
const hero = (id, name, extra = {}) => ({ id, name, avatar: '', monthlyStars: 0, ...extra });

test('a large class stands in rows, the front row the fullest', async () => {
  const { buildVillageHeroesHtml } = await load();
  const rowsOf = (n) => (buildVillageHeroesHtml({ students: Array.from({ length: n }, (_, i) => hero(`s${i}`, `Hero ${i}`)) }).split('hv-heroes__row').slice(1)).map((r) => (r.match(/data-student-id/g) || []).length);
  assert.deepEqual(rowsOf(12), [12]);
  assert.deepEqual(rowsOf(17), [8, 9]);
  assert.match(buildVillageHeroesHtml({ students: [] }), /No heroes in this class yet/);
});

test('heroes keep the Hero Stage hooks, the level-up arrow and a gold star for the month leader', async () => {
  const { buildVillageHeroesHtml } = await load();
  const html = buildVillageHeroesHtml({ students: [hero('b', 'Zoe', { monthlyStars: 3 }), hero('a', 'Anna <x>', { pendingSkillChoice: true, avatar: 'a.png' })] });
  assert.match(html, /class="home-party__avatar enlargeable-avatar" data-student-id="a"/);
  const { charmSrc } = await import('../features/homeCharms.mjs');
  assert.equal(html.split(`home-party__levelup" aria-hidden="true"><img class="hv-charm" src="${charmSrc('up')}"`).length, 2, 'one arrow, the one of the expanded portrait');
  assert.ok(html.indexOf('Anna') < html.indexOf('Zoe'), 'sorted by name');
  assert.ok(!html.includes('<x>'), 'names are escaped');
  assert.match(html, /home-party__hero is-lead[^>]*>.*?data-student-id="b"/s);
});

test('only the hero who is away is greyed out', async () => {
  const { buildVillageHeroesHtml } = await load();
  const html = buildVillageHeroesHtml({ students: [hero('a', 'Anna'), hero('b', 'Ben')], absentIds: ['b'] });
  assert.equal((html.match(/is-absent/g) || []).length, 1);
  assert.match(html, /home-party__hero is-absent[^>]*>.*?data-student-id="b"/s);
  assert.match(html, /<b>away<\/b>/);
});

test('the class virtue is the soft skill with the most stars; games never compete', async () => {
  const { buildClassVirtueHtml } = await load();
  assert.match(buildClassVirtueHtml({ focus: 4, teamwork: 9.5 }), />Teamwork<small>9\.5 of 13\.5 stars/);
  const mixed = buildClassVirtueHtml({ quiz_of_the_week: 20, showdown: 9, respect: 3, focus: 1 });
  assert.match(mixed, />Respect</);
  assert.doesNotMatch(mixed, /Quiz of the Week|Showdown/);
  assert.match(buildClassVirtueHtml({ quiz_of_the_week: 20 }), /Ready to quest!/);
});

test('unknown reasons fall back to title case', async () => {
  const { getAwardReasonLabel } = await import('../features/awardLogReasonMeta.js');
  assert.equal(getAwardReasonLabel('quiz_of_the_week'), 'Quiz of the Week');
  assert.equal(getAwardReasonLabel('brand_new_quest_of_the_day'), 'Brand New Quest of the Day');
  assert.equal(getAwardReasonLabel(''), 'Other');
});
});

describe('Home quest road', () => {
const load = () => import('../features/homeQuestRoadCard.mjs');

test('the road names the realm the class is in and the stars to the next one', async () => {
  const { describeQuestRoad } = await load();
  const mid = describeQuestRoad({ stars: 86, goal: 138 });
  assert.equal(mid.zone.id, 'gold');
  assert.equal(mid.next.id, 'crystal');
  assert.equal(mid.toGo, 32);
  const start = describeQuestRoad({ stars: 0, goal: 120 });
  assert.equal(start.zone.id, 'bronze');
  assert.equal(start.toGo, 36);
});

test('past the last realm the line counts down to the goal, then says it is reached', async () => {
  const { describeQuestRoad, buildRoadPlaqueHtml } = await load();
  const near = describeQuestRoad({ stars: 130, goal: 138 });
  assert.equal(near.next, undefined);
  assert.equal(near.toGo, 8);
  const done = buildRoadPlaqueHtml({ stars: 141, goal: 138, bonus: 3 });
  assert.match(done, /Goal reached! Step through the Portal/);
  assert.match(done, />102<small>%/);
  assert.match(done, /incl\. \+3 Pathfinder/);
});

test('a full road waits at the Portal: sealed shows what still sleeps', async () => {
  const { buildRoadPlaqueHtml } = await load();
  const sealed = buildRoadPlaqueHtml({ stars: 140, goal: 138, portal: { open: false, completed: false, state: 'sealed', runes: [{ id: 'focus', met: false }] } });
  assert.match(sealed, /data-place="sealed"/);
  assert.match(sealed, /1 rune still sleeps/);
  assert.ok(!sealed.includes('hv-road--sky'));
});

test('through the Portal the plaque climbs the Starward Way to the next named stone', async () => {
  const { buildRoadPlaqueHtml } = await load();
  const sky = buildRoadPlaqueHtml({ stars: 160, goal: 128, portal: { open: true, completed: true } });
  assert.match(sky, /hv-road--sky/);
  assert.match(sky, />125<small>%/);
  assert.match(sky, /★<\/b> to The Star Crown/);
  const palace = buildRoadPlaqueHtml({ stars: 300, goal: 128, portal: { open: true, completed: true } });
  assert.match(palace, /data-place="palace"/);
  assert.match(palace, /Home at the top of the Crystal Sky/);
});

test('the percent never shows 100 before the goal is reached, and the emblem is escaped', async () => {
  const { buildRoadPlaqueHtml } = await load();
  assert.match(buildRoadPlaqueHtml({ stars: 137.5, goal: 138 }), />99<small>%/);
  assert.ok(buildRoadPlaqueHtml({ stars: 0, goal: 18, logo: '<b>' }).includes('>&lt;b&gt;<'));
});
});

// Home's race to the Portal: the order, the words and the landmark each class climbs towards.
describe('Home race', () => {
const THROUGH = { open: true, completed: true, runes: [] };
const LOCKED = { open: false, completed: false, state: 'sealed', runes: [{ id: 'focus', met: false }] };
const OPEN = { open: true, completed: false, runes: [] };
const cls = (id, stars, portal = null, extra = {}) => ({ id, name: id, heroes: 8, goal: 200, stars, portal, ...extra });

test('a class through the Portal is ahead of a locked one, however many stars wait at the gate', () => {
    const rows = raceBoard([cls('locked', 260, LOCKED), cls('through', 204, THROUGH), cls('open', 201, OPEN), cls('road', 199)]);
    assert.deepEqual(rows.map((r) => [r.id, r.place, r.rank]), [['through', 'sky', 1], ['locked', 'sealed', 2], ['open', 'gate', 3], ['road', 'road', 4]]);
    assert.equal(rows[1].percent, 130, 'the real share is never hidden');
    assert.equal(rows[3].percent, 99, 'never 100 before the goal is reached');
});

test('the best class of the teacher is always there, with its real place', () => {
    const rows = raceBoard([...Array.from({ length: 6 }, (_, i) => cls(`c${i}`, 190 - i)), cls('mine', 10, null, { mine: true })]);
    assert.equal(rows.length, 5);
    assert.deepEqual([rows[4].id, rows[4].rank], ['mine', 7]);
    assert.match(raceRowsHtml(rows), /<small>YOURS<\/small>/);
});

test('the words are plain: locked, open, past it, and no word about runes', () => {
    const [through, locked, open, unknown, road] = raceBoard([cls('a', 296, THROUGH, {}), cls('b', 210, LOCKED), cls('c', 209, OPEN), cls('d', 208), cls('e', 100, null, { mine: true })]);
    assert.equal(raceWords(through), 'Past the Portal! 4 more stars to the Star Crown');
    assert.match(raceWords(locked), /still locked/);
    assert.match(raceWords(open), /open/);
    assert.equal(raceWords(unknown), 'Goal reached!');
    assert.match(raceWords(road), /^\d+ more stars to the Golden Citadel$/);
    const html = raceRowsHtml([through, locked, open, unknown, road]);
    assert.doesNotMatch(html, /rune|the the/i);
});

test('the next landmark of the sky stands on the road ahead and grows brighter', () => {
    const at = (percent) => skyLandmark(raceBoard([cls('x', percent * 2, THROUGH)])[0]);
    assert.deepEqual(BEYOND_MARKS.map((m) => at(m.at - 1).id), BEYOND_MARKS.map((m) => m.id));
    assert.ok(at(148).near > at(130).near && at(130).near > at(126).near);
    assert.deepEqual([at(240).id, at(240).near], ['palace', 1]);
    assert.equal(skyLandmark(raceBoard([cls('x', 260, LOCKED)])[0]), null);
    BEYOND_MARKS.forEach((m) => assert.match(raceRowsHtml(raceBoard([cls('x', m.at * 2 - 2, THROUGH)])), new RegExp(`data-mark="${m.id}"[^>]*><img`), `${m.id} has its own drawing`));
});

test('the sky past the Portal is drawn only once a class is up there; names are escaped', () => {
    assert.doesNotMatch(raceRowsHtml(raceBoard([cls('a', 210, LOCKED)])), /has-sky/);
    const html = raceRowsHtml(raceBoard([cls('a', 210, THROUGH, { name: '<b>x</b>' }), cls('b', 20)]));
    assert.match(html, /has-sky/);
    assert.doesNotMatch(html, /<b>x/);
});
});

describe('Home realm', () => {
const art = (name) => `/${name}.avif`;
const through = { open: true, completed: true };
const sealed = { open: false, state: 'sealed', runes: [{ id: 'a', met: false }] };
const party = (percent, more = {}) => realmParty({ stars: percent, goal: 100, portal: percent >= 100 ? through : null, ...more });

test('only a class that stepped through the Portal counts past 100%', () => {
    assert.equal(party(140, { portal: sealed }).reach, 100);
    assert.equal(party(140).reach, 140);
    assert.equal(party(260).reach, 200);
    assert.equal(realmParty({ stars: 5, goal: 0 }).reach, 0);
});

test('the Portal and the Palace grow clearer as the classes near them', () => {
    const far = (percent, more) => farRealmHtml({ parties: [party(percent, more)], shining: 3 }, { art });
    assert.match(far(35), /data-isle="asleep"/);
    assert.match(far(90), /data-isle="awake"/);
    assert.match(far(104, { portal: sealed }), /data-isle="gate"/);
    assert.match(far(130), /data-isle="open"/);
    assert.equal(far(130).match(/is-lit/g).length, 2); // 110 and 125
    assert.equal(far(104, { portal: sealed }).match(/is-lit/g), null);
    assert.match(farRealmHtml({}, { art, view: 'tall' }), /hr-palace/);
});

test('the distance is scenery: nothing to press, no balloons, no banners, and it never follows the pointer', async () => {
    for (const view of ['wide', 'tall']) {
        const realm = { parties: [party(130)], shining: 3, feast: true };
        const html = farRealmHtml(realm, { art, view }) + villageRealmHtml(realm, { art, view });
        assert.doesNotMatch(html, /<button|data-action|title=|balloon|banner/);
        assert.equal(html.match(/<div class="hv-box[^>]*aria-hidden="true"/g).length, 2);
    }
    const life = await readFile(new URL('../features/homeRealmLife.js', import.meta.url), 'utf8');
    assert.doesNotMatch(life, /pointermove|mousemove/);
});

test('days to remember quietly are no feast; birthdays are', () => {
    assert.equal(isFeastDay({ day: { name: 'Polytechnic Day', scene: 'remembrance' }, soon: [{ inDays: 0, icon: '🎂' }] }), false);
    assert.equal(isFeastDay({ day: { name: 'Carnival', scene: 'kites' } }), true);
    assert.equal(isFeastDay({ soon: [{ inDays: 0, icon: '🎂' }] }), true);
    assert.equal(isFeastDay({ soon: [{ inDays: 1, icon: '🎂' }, { inDays: 0, icon: '📜' }] }), false);
});

test('the sundial says how long until the sun sets', () => {
    assert.equal(untilWords(125 * 60000), 'in 2 h 5 min');
    assert.equal(untilWords(120 * 60000), 'in 2 h');
    assert.equal(untilWords(40 * 60000), 'in 40 min');
    assert.equal(untilWords(1000), 'right now');
});
});

describe('Home school facts', () => {
const load = () => import('../features/homeSchoolFacts.mjs');
const NOW = new Date(2026, 11, 16, 16, 20);

test('the school counts only children in a running class, and today by today\'s awards', async () => {
  const { heroesAtSchool, schoolNumbers, formatCount } = await load();
  const classes = [{ id: 'a' }];
  const students = [
    { id: '1', classId: 'a' }, { id: '2', classId: 'a', enrollmentStatus: 'inactive' }, { id: '3', classId: 'gone' }, { id: '4', classId: 'a' }
  ];
  assert.deepEqual(heroesAtSchool(students, classes).map((s) => s.id), ['1', '4']);
  const numbers = schoolNumbers({
    students, classes, now: NOW, todayKey: '16-12-2026', goldOf: (s) => s.gold,
    scores: [{ id: '1', gold: 5 }, { id: '2', gold: 100 }, { id: '3', gold: 100 }, { id: '4', gold: 7 }],
    awardLogs: [
      { studentId: '1', date: '16-12-2026', stars: 2 }, { studentId: '1', date: '16-12-2026', stars: 1 }, { studentId: '4', date: '15-12-2026', stars: 3 }
    ]
  });
  assert.equal(numbers.heroes, 2);
  assert.equal(numbers.gold, 12);
  assert.equal(numbers.todayHeroes, 1);
  assert.equal(numbers.todayStars, 3);
  assert.equal(formatCount(1975), '1,975');
});

test('classes race against their own goal, so a small class can lead', async () => {
  const { raceBoard } = await import('../features/homeRace.mjs');
  const rows = raceBoard([
    { id: 'big', name: 'Big', heroes: 20, stars: 100, goal: 400 }, { id: 'small', name: 'Small', heroes: 5, stars: 60, goal: 100 }
  ]);
  assert.deepEqual(rows.map((r) => [r.id, r.percent]), [['small', 60], ['big', 25]]);
});

test('feasts wrap over New Year and coming soon keeps each thing once, nearest first', async () => {
  const { upcomingFeasts, comingSoon } = await load();
  const feasts = upcomingFeasts([{ id: '1', name: 'Zoe Vale', birthday: '2016-01-02' }, { id: '2', name: 'Leo', birthday: '2016-03-02' }], new Date(2026, 11, 30, 9), 14);
  assert.deepEqual(feasts.map((f) => [f.title, f.inDays]), [["Zoe's birthday", 3]]);
  const soon = comingSoon([{ title: 'B', inDays: 4 }, { title: 'A', inDays: 0 }, { title: 'A', inDays: 0 }, { title: 'Old', inDays: -1 }]);
  assert.deepEqual(soon.map((x) => x.title), ['A', 'B']);
});

test('one next step for the school: the lesson that is on, then the next one, then the diary', async () => {
  const { nextSchoolStep } = await load();
  const cls = (id) => ({ id, name: id });
  const mineIds = new Set(['a', 'b']);
  const row = (id, status, extra = {}) => ({ cls: cls(id), status, label: '', next: false, ...extra });
  assert.equal(nextSchoolStep([row('a', 'now', { label: '40 min left' }), row('b', 'later', { next: true })], { mineIds, now: NOW }).act, 'enter');
  assert.equal(nextSchoolStep([row('x', 'now'), row('b', 'later', { next: true, start: 1040 })], { mineIds, now: NOW }).cls.id, 'b');
  assert.equal(nextSchoolStep([row('a', 'past')], { mineIds, writtenIds: new Set(), now: NOW }).act, 'diary');
});

test('one next step in a class: roll call, stars, then the story', async () => {
  const { nextClassStep } = await load();
  const row = { cls: { timeStart: '16:00', timeEnd: '17:00' }, status: 'now', start: 960, end: 1020 };
  const at = (h, m) => new Date(2026, 11, 16, h, m);
  assert.equal(nextClassStep({ row, now: at(16, 5) }).act, 'attendance');
  assert.equal(nextClassStep({ row, now: at(16, 5), away: 1 }).act, 'stars');
  assert.equal(nextClassStep({ row, now: at(16, 55), starsToday: 4 }).act, 'diary');
  assert.equal(nextClassStep({ row, now: at(16, 55), starsToday: 4, written: true }).act, 'stars');
  assert.equal(nextClassStep({ row: null }).act, 'roster');
});
});

describe('Home story bunting', () => {
test('the diary keeps its paragraphs in the story card', () => {
    assert.equal(storyParagraphs('<span>One.</span>\n\n<span>Two.</span>\nThree.'), '<p><span>One.</span></p><p><span>Two.</span></p><p>Three.</p>');
    assert.equal(storyParagraphs(''), '');
});

test('only a long story gets the button that opens it', () => {
    const story = { log: { id: 'l1' }, cls: { id: 'c1', name: 'Foxes', logo: '🦊' }, date: new Date(2026, 11, 22) };
    assert.doesNotMatch(storyCardHtml(story, '<p>Short.</p>'), /data-home-story/);
    assert.match(storyCardHtml(story, `<p>${'word '.repeat(120)}</p>`), /data-home-story/);
});

test('the bunting spells the day, letter by letter, and says it whole to a screen reader', () => {
    const html = buntingHtml({ name: 'Christmas Eve', scene: 'christmas' });
    assert.match(html, /aria-label="Christmas Eve"/);
    assert.equal(html.replace(/<[^>]*>/g, '').replace(/\s/g, '').toUpperCase(), 'CHRISTMASEVE');
    assert.doesNotMatch(buntingHtml({ name: '<b>x</b>', scene: 'holiday' }), /<b>x/);
});

test('an ordinary school day hangs no bunting', () => {
    assert.equal(dayOnTheGreen({ rest: null, info: null, nextLesson: '' }), null);
    assert.equal(dayTaleHtml(null), '');
});

test('tools that do not fit an edge are all inside More', () => {
    const tools = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, action: id, label: `Tool ${id}`, hint: '', icon: 'fa-star' }));
    const edges = toolEdgesHtml(tools, { left: ['a', 'b'], right: ['c'], room: 2 });
    const all = Object.values(edges).join('');
    tools.forEach((t) => assert.match(all, new RegExp(`Tool ${t.id}`)));
});
});

// The greeting card of a special day on Home (features/homeTale.mjs).
describe('Home tale', () => {
const css = readFileSync(new URL('../styles/home_village.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('the first sentence is the greeting and the rest follows', () => {
    assert.deepEqual(splitTale('Merry Christmas to every hero and their family!'), { lead: 'Merry Christmas to every hero and their family!', more: '' });
    assert.deepEqual(splitTale('Greece answered "No!" Parades and flags.'), { lead: 'Greece answered "No!"', more: 'Parades and flags.' });
    assert.deepEqual(splitTale('May wreaths. It is also Holy Saturday \u{1F56F}\uFE0F'), { lead: 'May wreaths.', more: 'It is also Holy Saturday' });
    assert.deepEqual(splitTale(''), { lead: '', more: '' });
});

test('every scene has a mood with colours of its own, and pictures that do not repeat the ring', () => {
    ['camp', 'weekend', 'holiday', 'winter', 'spring', 'summer', 'sealed', 'national', 'remembrance', 'kites', 'flowers', 'dove', 'local', 'letters', 'celebration', 'unknown'].forEach((scene) => {
        assert.ok(css.includes(`.hv-tale[data-look="${taleLook(scene)}"]`), scene);
        const company = taleCompany(scene, '\u{1F514}');
        assert.ok(company.length >= 1 && company.length <= 3 && !company.includes('bell'), scene);
        assert.match(dayTaleHtml({ scene, icon: '\u{1F514}', words: 'Hello.' }), /hv-tale__company/); // throws on a picture nobody drew
    });
    assert.deepEqual(taleCompany('remembrance', ''), ['branch'], 'a day of memory stays quiet');
});

test('the words are escaped and an empty day has no card', () => {
    const html = dayTaleHtml({ scene: 'winter', icon: '', words: '<b>Hi</b>', next: { label: 'Next lessons', when: '<i>Fri</i>' } });
    assert.doesNotMatch(html, /<b>Hi|<i>Fri/);
    assert.equal(dayTaleHtml({ scene: 'winter', words: '' }), '');
});
});

describe('Home village', () => {
const load = () => import('../features/homeVillage.mjs');
const lesson = (id, status = 'later', extra = {}) => ({ cls: { id, name: id, timeStart: '15:00', createdBy: { name: 'Ms <b>' } }, status, label: '', start: 900, ...extra });

test('every month, hour and weather has a painted picture', async () => {
  const { villagePicture } = await load();
  const names = new Set();
  for (let month = 0; month < 12; month++) for (const light of ['dawn', 'day', 'golden', 'twilight', 'night']) for (const tone of ['fair', 'grey', 'rain', 'storm', 'snow', 'fog', 'ice']) names.add(villagePicture(month, light, tone));
  for (const name of names) for (const view of ['wide', 'tall', 'glade', 'foot']) assert.ok(existsSync(join(ROOT, 'assets/home-village', `${view}-${name}.avif`)), `${view}-${name}`);
});

test('snow whitens the village in any month, and a covered sky has no golden sun', async () => {
  const { villagePicture } = await load();
  assert.equal(villagePicture(3, 'day', 'snow'), 'january-day');
  assert.equal(villagePicture(11, 'day', 'snow'), 'december-day');
  assert.equal(villagePicture(9, 'golden', 'rain'), 'october-day');
  assert.equal(villagePicture(9, 'golden', 'fair'), 'october-golden');
});

test('lessons move in from left to right; past the last house the list below takes over', async () => {
  const { placeLessons, VILLAGE_ROOM } = await load();
  const { placed, more } = placeLessons([lesson('a'), lesson('b'), lesson('c')]);
  assert.equal(more, 0);
  assert.ok(placed[0].x < placed[1].x && placed[1].x < placed[2].x);
  const full = placeLessons([...Array.from({ length: 4 }, (_, i) => lesson(`p${i}`, 'past')), ...Array.from({ length: VILLAGE_ROOM }, (_, i) => lesson(`l${i}`))]);
  assert.equal(full.more, 4);
  assert.ok(full.placed.every((p) => p.row.status === 'later'), 'finished lessons give up their house first');
});

test('signs escape names and say who teaches', async () => {
  const { villageLessonsHtml } = await load();
  const { signs } = villageLessonsHtml([lesson('<i>Owls</i>')], new Set());
  assert.ok(!signs.includes('<i>Owls') && !signs.includes('<b>'));
  assert.match(signs, /See the class list/);
});

test('notes and the phone lessons escape what people typed', async () => {
  const { noteHtml, nameRibbonHtml } = await import('../features/homeNotes.mjs');
  const { phoneLessonsHtml, homeworkPageHtml } = await import('../features/homeVillageView.mjs');
  for (const html of [
    noteHtml({ title: '<x>', line: '<x>', emoji: '<x>' }), nameRibbonHtml('<x>', '<x>'),
    phoneLessonsHtml([{ cls: { id: '<x>', name: '<x>', logo: '<x>' }, status: 'now', label: '5 min left', progress: 0.5 }], new Set()),
    homeworkPageHtml({ text: '<x>' }, null)
  ]) assert.ok(!html.includes('<x>'), html);
});

test('every painted meadow has the ground colour the page goes on in', async () => {
  const { VILLAGE_GROUND } = await import('../features/homeVillageGround.mjs');
  const glades = readdirSync(join(ROOT, 'assets/home-village')).filter((f) => f.startsWith('glade-')).map((f) => f.slice(6, -5));
  assert.equal(glades.length, 33);
  for (const name of glades) assert.match(VILLAGE_GROUND[name] || '', /^(#[0-9a-f]{6}|rgb)/i, name);
});

test('the meadow is laid on for a long page and ends in treetops', async () => {
  const { villageEarthHtml } = await load();
  const html = villageEarthHtml('foot.avif', 'may-day', 'glade.avif', 3);
  assert.equal(html.match(/data-hv-land="glade"/g).length, 3);
  assert.equal(html.match(/data-hv-land="foot"/g).length, 1);
  assert.ok(!villageEarthHtml('', 'may-day').includes('<img'), 'no broken picture before the sky is known');
});

test('every charm is a picture, and an unknown one leaves its fallback', async () => {
  const { CHARM_NAMES, charmHtml } = await import('../features/homeCharms.mjs');
  for (const name of CHARM_NAMES) assert.match(charmHtml(name), /^<img class="hv-charm" src="data:image\/svg/, name);
  assert.equal(charmHtml('no-such-charm', { fallback: '✨' }), '✨');
});
});
