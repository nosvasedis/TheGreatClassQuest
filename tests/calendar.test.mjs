import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { almanacSrc, monthSceneHtml, SCENE_DRIFT } from '../features/calendarScene.mjs';
import { bendFrames, curlShare, monthsBetween, shadeSpan, skimPause } from '../features/calendarTurn.mjs';
import { HOARD, rollDayTreasure, TREASURE_TIERS, treasureNameFor, treasureWindow } from '../features/dayTreasureCore.mjs';
import { applyMovableNamedays, findNameday, NAMEDAY_ENTRIES, namedaysOn, namedayToStore, nameSoundKeys, orthodoxEaster, ruleDate } from '../features/namedayCalendar.mjs';
import { inRange, isoOf, monthWeeks, nearestLesson, parseIso, quickPicks, relativeWords, sameDayInMonth } from '../features/questDateCore.mjs';
import { MONTH_LOOKS } from '../features/questWorld/monthLook.mjs';
import { owlSvg } from '../features/scholarStudyArt.mjs';
import { trialKeyAction, trialRowValue, UNMARKABLE_VALUE } from '../features/trialLogCore.mjs';
import { charmPicture, DAY_CHARMS, dayCharmHtml, dayCharmName, quietCharmHtml } from '../ui/dayCharms.mjs';
import { dayTipHtml } from '../ui/dayTip.mjs';
import { addDaysIso, buildSchoolCalendar, builtInDaysForSchoolYear, describeSchoolDay, orthodoxEasterIso, parseCalendarSettings, setSchoolCalendarSource, suggestLocalFeast } from '../utils/schoolCalendar.mjs';
import { readFileSync } from './helpers/source.mjs';

describe('School calendar', () => {
const NOW = { now: new Date(2026, 9, 28), yearsBack: 0, yearsAhead: 0 };
const closedOn = (cal, iso) => cal.ranges.find((r) => iso >= r.start && iso <= r.end) || null;

test('Orthodox Easter lands on the right Sundays', () => {
    assert.equal(orthodoxEasterIso(2026), '2026-04-12');
    assert.equal(orthodoxEasterIso(2027), '2027-05-02');
    assert.equal(orthodoxEasterIso(2028), '2028-04-16');
});

test('the 2026-27 frontistirio year closes on the days the law sets', () => {
    const cal = buildSchoolCalendar([], NOW);
    ['2026-10-28', '2026-11-17', '2026-12-24', '2027-01-02', '2027-01-06', '2027-03-15', '2027-03-25', '2027-06-21', '2027-08-15']
        .forEach((iso) => assert.ok(closedOn(cal, iso), `${iso} should be closed`));
    // Three Hierarchs was dropped for frontistiria in 2024: marked, lessons on.
    assert.equal(closedOn(cal, '2027-01-30'), null);
    assert.equal(describeSchoolDay('2027-01-30', cal).headline.name, 'Three Hierarchs Day');
    // Christmas runs to 7 January (Thursday in 2027); 8 January is a school day.
    assert.ok(closedOn(cal, '2027-01-04'));
    assert.ok(closedOn(cal, '2027-01-07'));
    assert.equal(closedOn(cal, '2027-01-08'), null);
});

test('the Easter break runs two weeks, Holy Monday to Thomas Sunday', () => {
    const cal = buildSchoolCalendar([], NOW);
    const easter = cal.ranges.find((r) => r.key === 'easter-break');
    assert.equal(easter.start, '2027-04-26');
    assert.equal(easter.end, '2027-05-09');
    assert.equal(describeSchoolDay('2027-04-30', cal).headline.name, 'Good Friday');
    assert.equal(describeSchoolDay('2027-05-10', cal).breakEdge.edge, 'back-from');
});

test('closures never overlap, so a day is never counted twice', () => {
    const cal = buildSchoolCalendar([{ id: 'x', name: 'Autumn break', start: '2026-10-26', end: '2026-10-30' }], NOW);
    const days = new Set();
    cal.ranges.forEach((r) => {
        for (let d = new Date(`${r.start}T00:00:00Z`); d <= new Date(`${r.end}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
            const iso = d.toISOString().slice(0, 10);
            assert.ok(!days.has(iso), `${iso} owned twice`);
            days.add(iso);
        }
    });
    // The school's own break owns those days, but 28 October is still named on the day.
    assert.equal(closedOn(cal, '2026-10-28').name, 'Autumn break');
    assert.equal(describeSchoolDay('2026-10-28', cal).headline.name, 'Ohi Day');
});

test("a School Office break replaces the built-in break it overlaps", () => {
    const cal = buildSchoolCalendar([{ id: 'xmas', name: 'Christmas', type: 'christmas', start: '2026-12-22', end: '2027-01-06' }], NOW);
    assert.equal(cal.ranges.filter((r) => r.key === 'christmas-break').length, 0);
    assert.equal(closedOn(cal, '2026-12-22').name, 'Christmas');
});

test('School Office choices: lessons on, hidden, open days, whole calendar off', () => {
    const raw = [
        { id: 'a', kind: 'calendar-rule', key: 'polytechnic', mode: 'marked' },
        { id: 'b', kind: 'calendar-rule', key: 'halloween', mode: 'off' },
        { id: 'c', kind: 'school-day', date: '2026-10-28' },
    ];
    const cal = buildSchoolCalendar(raw, NOW);
    assert.equal(closedOn(cal, '2026-11-17'), null);
    assert.equal(describeSchoolDay('2026-11-17', cal).headline.name, 'Polytechnic Day');
    assert.equal(describeSchoolDay('2026-10-31', cal).headline, null);
    assert.equal(closedOn(cal, '2026-10-28'), null);
    assert.equal(describeSchoolDay('2026-10-28', cal).openDay, true);

    const off = buildSchoolCalendar([{ id: 'g', kind: 'calendar-rule', key: 'greek', mode: 'off' }], NOW);
    assert.equal(off.ranges.length, 0);
    // Rule entries are never mistaken for breaks.
    assert.equal(parseCalendarSettings(raw).manual.length, 0);
});

test("the town's patron saint closes the school, found from its location", () => {
    assert.equal(suggestLocalFeast('Thessaloniki, Greece').key, 'local-thessaloniki');
    assert.equal(suggestLocalFeast('Πάτρα').key, 'local-patras');
    assert.equal(suggestLocalFeast('Volos'), null);
    const cal = buildSchoolCalendar([], { ...NOW, locationName: 'Thessaloniki' });
    assert.equal(closedOn(cal, '2026-10-26').name, 'Saint Demetrius Day');
    assert.equal(closedOn(buildSchoolCalendar([], NOW), '2026-10-26'), null);
});

test('every built-in day has a name, a Greek name, an icon and a story', () => {
    builtInDaysForSchoolYear(2026).forEach((d) => {
        assert.ok(d.name && d.nameEl && d.icon && d.blurb && d.theme, d.key);
        assert.match(d.start, /^\d{4}-\d{2}-\d{2}$/);
    });
});

test('lessons stop on holidays everywhere, but a one-time lesson still runs', async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 9, 28, 10) });
    setSchoolCalendarSource([]);
    const { getClassesOnDay, doesClassMeetOnDate } = await import('../utils.js');
    const classes = [{ id: 'c1', name: 'A', scheduleDays: ['3'] }];
    assert.equal(getClassesOnDay('28-10-2026', classes, [], {}).length, 0);
    assert.equal(getClassesOnDay('04-11-2026', classes, [], {}).length, 1);
    const makeup = [{ classId: 'c1', date: '28-10-2026', type: 'one-time' }];
    assert.equal(getClassesOnDay('28-10-2026', classes, makeup, {}).length, 1);
    assert.equal(doesClassMeetOnDate('c1', '28-10-2026', classes, makeup, [{ start: '2026-10-28', end: '2026-10-28' }]), true);
});

test('Christmas runs to 7 January and through the weekend when it falls on a Friday', () => {
    const cal = buildSchoolCalendar([], NOW);
    const xmas = cal.ranges.find((r) => r.key === 'christmas-break');
    assert.equal(xmas.start, '2026-12-24');
    // 7 January 2027 is a Thursday: lessons start again on Friday 8 January.
    assert.equal(xmas.end, '2027-01-07');
    assert.equal(describeSchoolDay('2027-01-08', cal).breakEdge.edge, 'back-from');
    assert.equal(describeSchoolDay('2027-01-06', cal).headline.name, 'Epiphany');
    // 7 January 2028 is a Friday: throughWeekend extends the break to Sunday 9 January.
    const cal28 = buildSchoolCalendar([], { now: new Date(2027, 9, 1), yearsBack: 0, yearsAhead: 0 });
    const xmas28 = cal28.ranges.find((r) => r.key === 'christmas-break');
    assert.equal(xmas28.end, '2028-01-09');
    assert.equal(describeSchoolDay('2028-01-10', cal28).breakEdge.edge, 'back-from');
});

test('every day of the two Easter weeks has its own name, and shared dates show both days', () => {
    const cal = buildSchoolCalendar([], NOW);
    for (let d = new Date(Date.UTC(2027, 3, 26)); d <= new Date(Date.UTC(2027, 4, 9)); d.setUTCDate(d.getUTCDate() + 1)) {
        const iso = d.toISOString().slice(0, 10);
        const head = describeSchoolDay(iso, cal).headline;
        assert.notEqual(head.name, 'Easter holidays', `${iso} has no name`);
    }
    // 2027: May Day falls on Holy Saturday.
    const mayDay = describeSchoolDay('2027-05-01', cal).headline;
    assert.equal(mayDay.name, 'May Day');
    assert.equal(mayDay.also.name, 'Holy Saturday');
    // 2028: they are apart (Easter is 16 April), so May Day stands alone.
    const cal28 = buildSchoolCalendar([], { now: new Date(2027, 9, 1), yearsBack: 0, yearsAhead: 0 });
    assert.equal(describeSchoolDay('2028-05-01', cal28).headline.also, undefined);
    assert.equal(describeSchoolDay('2028-04-15', cal28).headline.name, 'Holy Saturday');
});
});

describe('Calendar scene', () => {
const sunX = (svg) => Number(/--sun-x:([\d.]+)%/.exec(svg)[1]);

test('every month has its own picture, and no picture holds a broken value', () => {
    const all = Array.from({ length: 12 }, (_, m) => monthSceneHtml(m));
    all.forEach((svg) => {
        assert.doesNotMatch(svg, /undefined|NaN|\$\{/);
        const key = /data-look="(\w+)"/.exec(svg)[1];
        assert.ok(MONTH_LOOKS[key]);
        assert.ok(key in SCENE_DRIFT);
        [false, true].forEach((night) => assert.ok(existsSync(fileURLToPath(almanacSrc(key, night))), `${key} has its land by ${night ? 'night' : 'day'}`));
    });
    assert.equal(new Set(all).size, 11, 'July and August share the summer');
});

test('the sun crosses the sky as the month goes by', () => {
    assert.ok(sunX(monthSceneHtml(3, { progress: 0 })) < sunX(monthSceneHtml(3, { progress: 0.5 })));
    assert.equal(sunX(monthSceneHtml(3, { progress: 9 })), sunX(monthSceneHtml(3, { progress: 1 })));
});

test('snow falls in the snowy months only', () => {
    assert.equal(SCENE_DRIFT.december, 'snow');
    assert.equal(SCENE_DRIFT.june, '');
});
});

describe('Calendar turn', () => {
const names = (list) => list.map((d) => `${d.getFullYear()}-${d.getMonth() + 1}`);

test('back to today leafs through every month in between, in order', () => {
    const today = new Date(2026, 11, 24);
    const list = monthsBetween(new Date(2026, 8, 1), today);
    assert.deepEqual(names(list), ['2026-10', '2026-11', '2026-12']);
    assert.equal(list.at(-1), today);
});

test('skimming works backwards and across the new year', () => {
    assert.deepEqual(names(monthsBetween(new Date(2027, 1, 1), new Date(2026, 10, 9))), ['2027-1', '2026-12', '2026-11']);
    assert.deepEqual(names(monthsBetween(new Date(2026, 11, 1), new Date(2026, 11, 24))), ['2026-12']);
});

test('a long skim still takes about two seconds', () => {
    for (let n = 1; n <= 12; n += 1) assert.ok(skimPause(n) * n <= 2000, `${n} months`);
});

test('the curl is shared out in full, most of it at the foot', () => {
    const shares = [0, 1, 2, 3, 4, 5].map((i) => curlShare(i, 6));
    assert.ok(Math.abs(shares.reduce((a, b) => a + b) - 1) < 1e-9);
    assert.ok(shares[5] > shares[1]);
});

test('the shade runs on from strip to strip without a seam', () => {
    for (let i = 0; i < 5; i += 1) assert.equal(shadeSpan(i, 6)[1], shadeSpan(i + 1, 6)[0]);
});

test('a sheet starts flat and ends gone, moving only transform and opacity', () => {
    const { turn, shade, fade } = bendFrames(0, 6);
    assert.equal(turn[0].transform, 'rotateX(0deg)');
    assert.equal(fade.at(-1).opacity, 0);
    [...turn, ...shade, ...fade].forEach((f) => Object.keys(f).forEach((k) => assert.ok(['offset', 'transform', 'opacity'].includes(k))));
});
});

describe('Nameday calendar', () => {
test('Orthodox Easter matches known dates', () => {
    assert.deepEqual(orthodoxEaster(2024), [5, 5]);
    assert.deepEqual(orthodoxEaster(2025), [4, 20]);
    assert.deepEqual(orthodoxEaster(2026), [4, 12]);
    assert.deepEqual(orthodoxEaster(2027), [5, 2]);
    assert.deepEqual(orthodoxEaster(2028), [4, 16]);
});

test('Saint George moves to Easter Monday when 23 April is before Easter', () => {
    assert.equal(ruleDate('george', 2024), '05-06');
    assert.equal(ruleDate('george', 2026), '04-23');
    assert.equal(ruleDate('george', 2027), '05-03');
    assert.equal(ruleDate('mark', 2027), '05-04');
    assert.equal(ruleDate('easter+7', 2026), '04-19');
});

test('names are found in Greek, Greeklish and English', () => {
    const cases = [
        ['Γιώργος Παπαδόπουλος', 'george'], ['Giorgos', 'george'], ['Yiorgos', 'george'], ['George', 'george'],
        ['Γιάννης', '01-07'], ['Yannis', '01-07'], ['Ioannis', '01-07'], ['John', '01-07'],
        ['ΒΑΣΩ', '01-01'], ['Vasiliki', '01-01'], ['Βασίλης', '01-01'],
        ['Κωνσταντίνα', '05-21'], ['Konstantinos', '05-21'], ['Eleni', '05-21'], ['Helen', '05-21'],
        ['Παναγιώτης', '08-15'], ['Maria', '08-15'], ['Δέσποινα', '08-15'],
        ['Δημήτρης', '10-26'], ['Dimitra', '10-26'], ['Ευάγγελος', '03-25'], ['Vangelis', '03-25'],
        ['Αγγελική', '11-08'], ['Angeliki', '11-08'], ['Aggeliki', '11-08'], ['Michalis', '11-08'],
        ['Νίκος', '12-06'], ['Nikoleta', '12-06'], ['Alexandros', '08-30'], ['Αλέξανδρος', '08-30'], ['Xenia', '01-24'],
        ['Christos', '12-25'], ['Hristos', '12-25'], ['Sophia', '09-17'], ['Fotis', '01-06'], ['Photis', '01-06'],
        ['Zoe', 'easter+5'], ['Θωμάς', 'easter+7'], ['Οδυσσέας', 'easter+56'], ['Andreas', '11-30'], ['Αντρέας', '11-30']
    ];
    for (const [name, rule] of cases) assert.equal(findNameday(name)?.rule, rule, name);
});

test('unknown names are not guessed', () => {
    assert.equal(findNameday('Kevin'), null);
    assert.equal(findNameday(''), null);
    assert.deepEqual(nameSoundKeys('   '), []);
});

test('every entry has a rule that resolves', () => {
    for (const [rule, feast, names] of NAMEDAY_ENTRIES) {
        assert.match(ruleDate(rule, 2027), /^\d{2}-\d{2}$/, feast);
        assert.ok(names.length > 0, feast);
    }
});

test('the projector lists the day\'s feasts', () => {
    const day = namedaysOn('2026-12-06');
    assert.ok(day.some((d) => d.names.includes('Νικόλαος')));
    assert.ok(namedaysOn('2027-05-03').some((d) => d.rule === 'george'));
    assert.ok(!namedaysOn('2027-04-23').some((d) => d.rule === 'george'));
});

test('moving name days follow the year and fixed ones stay', () => {
    const roster = [
        { id: 'a', name: 'Γιώργος', nameday: '0000-04-23', namedayRule: 'george' },
        { id: 'b', name: 'Νίκος', nameday: '0000-12-06' }
    ];
    const in2027 = applyMovableNamedays(roster, 2027);
    assert.equal(in2027[0].nameday, '0000-05-03');
    assert.equal(in2027[1], roster[1]);
    assert.equal(applyMovableNamedays(roster, 2026), roster);
});

test('what is stored keeps the teacher\'s choice', () => {
    assert.deepEqual(namedayToStore('Γιώργος', null, 2027), { nameday: '0000-05-03', namedayRule: 'george' });
    assert.deepEqual(namedayToStore('Γιώργος', '0000-05-03', 2027), { nameday: '0000-05-03', namedayRule: 'george' });
    assert.deepEqual(namedayToStore('Γιώργος', '0000-11-03', 2027), { nameday: '0000-11-03', namedayRule: null });
    assert.deepEqual(namedayToStore('Νίκος', null, 2027), { nameday: '0000-12-06', namedayRule: null });
    assert.deepEqual(namedayToStore('Kevin', null, 2027), { nameday: null, namedayRule: null });
});

test('the Greek year follows Easter', async () => {
    const { orthodoxSeasonOn } = await import('../features/namedayCalendar.mjs');
    assert.equal(orthodoxSeasonOn('2027-03-15')?.name, 'Clean Monday');
    assert.equal(orthodoxSeasonOn('2027-04-28')?.name, 'Holy Week');
    assert.equal(orthodoxSeasonOn('2027-05-02')?.name, 'Easter Sunday');
    assert.equal(orthodoxSeasonOn('2026-04-16')?.name, 'Easter Week');
    assert.equal(orthodoxSeasonOn('2026-10-28')?.name, 'Ohi Day');
    assert.equal(orthodoxSeasonOn('2026-10-12'), null);
});
});

describe('Quest date', () => {
const day = (iso) => parseIso(iso);
const monAndWed = (d) => [1, 3].includes(d.getDay());

test('a day survives the trip to text and back, and nonsense gives nothing', () => {
    assert.equal(isoOf(day('2026-02-09')), '2026-02-09');
    assert.equal(parseIso('9/2/2026'), null);
    assert.equal(parseIso(''), null);
});

test('stepping a month from the 31st stops at the shorter month\'s last day', () => {
    assert.equal(isoOf(sameDayInMonth(day('2027-01-31'), 1)), '2027-02-28');
    assert.equal(isoOf(sameDayInMonth(day('2027-01-15'), -1)), '2026-12-15');
});

test('a month is drawn in whole weeks from Monday, also across the clock change', () => {
    for (const iso of ['2026-10-01', '2027-02-01', '2027-03-01']) {
        const weeks = monthWeeks(day(iso));
        assert.ok(weeks.every((w) => w.length === 7 && w[0].getDay() === 1));
        assert.equal(new Set(weeks.flat().map(isoOf)).size, weeks.length * 7);
        assert.ok(weeks[0].some((d) => isoOf(d) === iso));
    }
    assert.equal(monthWeeks(day('2027-02-01')).length, 4);
});

test('days are named the way a teacher says them', () => {
    const today = day('2026-12-16');
    const say = (iso) => relativeWords(day(iso), today);
    assert.deepEqual(['2026-12-16', '2026-12-17', '2026-12-15', '2026-12-18', '2026-12-30', '2026-12-11', '2026-12-02'].map(say),
        ['today', 'tomorrow', 'yesterday', 'in 2 days', 'in 2 weeks', '5 days ago', '2 weeks ago']);
});

test('the one-tap days look ahead for a test and back for marking', () => {
    const today = day('2026-12-16'); // a Wednesday
    const list = (o) => quickPicks({ today, isLesson: monAndWed, ...o }).map((p) => `${p.label} ${isoOf(p.date)}`);
    assert.deepEqual(list({ mode: 'plan' }), ['Next lesson 2026-12-21', 'In a week 2026-12-23', 'In 2 weeks 2026-12-30']);
    assert.deepEqual(list({ mode: 'mark' }), ['Today 2026-12-16', 'Yesterday 2026-12-15', 'Last lesson 2026-12-14']);
    assert.deepEqual(list({ mode: 'plan', max: '2026-12-24' }), ['Next lesson 2026-12-21', 'In a week 2026-12-23']);
});

test('the same day is never offered twice, and a class without lessons gets no lesson button', () => {
    const today = day('2026-12-16');
    const picks = quickPicks({ mode: 'plan', today, isLesson: (d) => isoOf(d) === '2026-12-23' });
    assert.deepEqual(picks.map((p) => p.label), ['Next lesson', 'In 2 weeks']);
    assert.equal(nearestLesson(today, 1, () => false), null);
    assert.deepEqual(quickPicks({ mode: 'plan', today, isLesson: () => false }).map((p) => p.label), ['In a week', 'In 2 weeks']);
    assert.equal(inRange('2026-12-16', '', ''), true);
});

test('marking by keyboard: move, absent, could not be marked, and dictation stamps', () => {
    assert.deepEqual(trialKeyAction('Enter'), { type: 'next' });
    assert.deepEqual(trialKeyAction('ArrowUp'), { type: 'previous' });
    assert.deepEqual(trialKeyAction('a'), { type: 'absent' });
    assert.deepEqual(trialKeyAction('?'), { type: 'unmarkable' });
    assert.deepEqual(trialKeyAction('2', { stamps: 4 }), { type: 'stamp', index: 1 });
    assert.equal(trialKeyAction('5', { stamps: 4 }), null);
    assert.equal(trialKeyAction('7'), null, 'a digit on a numeric sheet is typed, not a command');
    assert.equal(trialKeyAction('Enter', { stamps: 4 }), null, 'Enter presses the focused stamp');
    assert.equal(trialRowValue({ unmarkable: true, value: '80' }), UNMARKABLE_VALUE);
});

test('the owl brings a letter or sleeps, but never both', () => {
    assert.match(owlSvg('letter'), /owl__letter/);
    assert.doesNotMatch(owlSvg('calm'), /owl__letter|owl__z/);
    assert.match(owlSvg('sleep'), /owl__z/);
    assert.doesNotMatch(owlSvg('sleep'), /owl__eyes/);
});

test('every month has a night picture of the same land, without numbers gone wrong', () => {
    for (let m = 0; m < 12; m += 1) {
        const dayPicture = monthSceneHtml(m);
        const night = monthSceneHtml(m, { night: true, progress: 7 });
        assert.match(night, /qa-scene--night/);
        assert.doesNotMatch(dayPicture, /qa-scene--night/);
        assert.doesNotMatch(night + dayPicture, /NaN|undefined/);
    }
});
});

describe('Day charms', () => {
const css = readFileSync(new URL('../styles/day_charms.css', import.meta.url), 'utf8');

test('every drawn picture has its file and its rule, and no file is left over', () => {
    for (const name of DAY_CHARMS) {
        assert.ok(existsSync(new URL(`../assets/day-charms/${name}.svg`, import.meta.url)), `${name}.svg`);
        assert.ok(css.includes(`.dc--${name} {`), `.dc--${name}`);
    }
    const files = readdirSync(new URL('../assets/day-charms/', import.meta.url)).map((f) => f.replace('.svg', '')).sort();
    assert.deepEqual(files, DAY_CHARMS);
});

test('every special day of two school years has a picture of its own', () => {
    const missing = new Set();
    for (let iso = '2026-09-01'; iso < '2028-09-01'; iso = addDaysIso(iso, 1)) {
        const { headline } = describeSchoolDay(iso);
        for (const day of [headline, headline?.also]) {
            if (day && !dayCharmName(day.icon, day.key)) missing.add(`${day.name} ${day.icon}`);
        }
    }
    assert.deepEqual([...missing], []);
});

test('an emoji nobody has drawn stays, and is escaped', () => {
    assert.match(dayCharmHtml('🦉'), /dc-glyph.*🦉/);
    assert.ok(!dayCharmHtml('<img src=x>').includes('<img'));
    assert.throws(() => charmPicture('no-such-picture'), /Unknown day charm/);
    assert.equal(dayCharmName('🕊', ''), dayCharmName('🕊️', ''));
});

test('two quiet days in a row in the Christmas break look different', () => {
    assert.notEqual(quietCharmHtml('winter', 28, '🎄'), quietCharmHtml('winter', 29, '🎄'));
});

test('the picture card of a day escapes its words', () => {
    const html = dayTipHtml({ picture: charmPicture('egg'), title: '<b>x</b>', blurb: '<i>y</i>', when: '1 May', state: 'No lessons', closed: true });
    assert.ok(!html.includes('<b>x') && !html.includes('<i>y'));
    assert.match(html, /is-closed/);
});
});

describe('Day treasure', () => {
test('every hero finds Gold, at least one finds a pouch or more, at most one hits the Hoard', () => {
    for (let seed = 0; seed < 300; seed += 1) {
        const ids = Array.from({ length: 4 + (seed % 12) }, (_, i) => `s${i}`);
        const shares = rollDayTreasure(ids, seed);
        assert.equal(shares.length, ids.length);
        shares.forEach((s) => assert.ok(s.gold >= TREASURE_TIERS[0].min && s.gold <= HOARD.max));
        assert.ok(shares.some((s) => s.tier !== 'handful'));
        assert.ok(shares.filter((s) => s.tier === 'hoard').length <= 1);
    }
});

test('the same seed always gives the same treasure', () => {
    assert.deepEqual(rollDayTreasure(['a', 'b', 'c'], 'x1'), rollDayTreasure(['a', 'b', 'c'], 'x1'));
    assert.deepEqual(rollDayTreasure([], 1), []);
});

test('chests have themed names', () => {
    assert.equal(treasureNameFor({ key: 'halloween', name: 'Halloween' }), 'The Pumpkin Hoard');
    assert.equal(treasureNameFor({ key: 'ohi', name: 'Ohi Day' }), 'The Ohi Day Treasure');
});

test('a weekend special day opens on the closest lesson days before it', () => {
    const lessons = new Set(['2026-10-26', '2026-10-27', '2026-10-29', '2026-10-30', '2026-11-02']);
    const has = (iso) => lessons.has(iso);
    assert.deepEqual(treasureWindow('2026-10-31', has), ['2026-10-29', '2026-10-30']);
    assert.deepEqual(treasureWindow('2026-10-30', has), ['2026-10-30']);
    // Ohi Day (closed): the lesson days just before it.
    assert.deepEqual(treasureWindow('2026-10-28', has), ['2026-10-26', '2026-10-27']);
    // Nothing before within reach: the first lesson days after.
    assert.deepEqual(treasureWindow('2026-11-01', (iso) => iso === '2026-11-02'), ['2026-11-02']);
    assert.deepEqual(treasureWindow('2026-11-01', () => false), []);
});
});
