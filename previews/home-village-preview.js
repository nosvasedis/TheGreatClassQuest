// Dev-only: Home's village and sundial with made-up classes, at any hour, month and point of the race.
// /home-village-preview.html under `npm run dev`. ?time=09:40 &month=12 &code=0 (weather) &cls=1 (one class)
// &at=34 (that class's %) &lead=64 (the leader's %) &feast=1 &lite=1 &phone=1 &shot=1 &intro=1.
// &race=mix|locked|sky &story=0|long &step=now|next|tell|done &rest=1 (holidays: no lessons this week) &bare=1 (new school) &keep=won|lost (what the Rescues left).
// Nothing is read from or written to a school.
import { headerHTML, svgFiltersHTML } from '../templates/app/header.js';
import { resolveWeatherTheme, headerClassesForTheme, withNightWeatherText } from '../features/weatherTheme.js';
import { applySkyReading, paintSkySurface } from '../features/skyWeatherStage.js';
import { getWeatherCardHtml } from '../features/weatherCard.js';
import { getGreetingSkyHtml } from '../features/homeGreetingScene.js';
import { getDayRingEmblemHtml, requestDayRingIntro } from '../features/homeSundial.js';
import { composeHomeGreeting } from '../features/homeGreetingWords.mjs';
import { greetingTitleInnerHtml, greetingLineInnerHtml, playGreetingIntro } from '../features/homeGreeting.js';
import { resolveDayPart } from '../utils/dayPart.mjs';
import { homePageHtml } from '../features/homePage.js';
import { villageLandHtml, villageEarthHtml, villagePicture, villageLessonsHtml, buntingHtml } from '../features/homeVillage.mjs';
import { villageSrc } from '../features/homeVillageArt.js';
import { VILLAGE_GROUND } from '../features/homeVillageGround.mjs';
import { nextStepHtml, schoolMedalsHtml, toolEdgesHtml, raceCardHtml, storyCardHtml, soonCardHtml, awardStarsTool } from '../features/homeVillageView.mjs';
import { raceBoard } from '../features/homeRace.mjs';
import { getHomeGlobalTools, getHomeClassActions } from '../features/homeGlobalTools.mjs';
import { buildRoadPlaqueHtml } from '../features/homeQuestRoadCard.mjs';
import { buildVillageHeroesHtml } from '../features/homePartyCard.mjs';
import { schoolColumnsHtml, classUnderHtml, phoneListHtml } from '../features/homeCardsPlan.mjs';
import { wonderInnerHtml } from '../features/homeCardsView.mjs';
import { weekAhead, homeworkWaiting, goodNews } from '../features/homeCardFacts.mjs';
import { wonderOf } from '../features/homeWonderCore.mjs';
import * as library from '../features/wonderLibrary/index.mjs';
import { SEALS } from '../features/heroSealsCore.mjs';
import '../styles/home_cards.css';
import { realmParty } from '../features/homeRealm.mjs';
import { currentRealmHtml, currentFarRealmHtml, wakeRealm } from '../features/homeRealmLife.js';
import { keepsakesMarkup } from '../features/rescue/keepsakes.mjs';
import '../styles/rescue_home.css';
import '../features/homeScene.js';
import { nameRibbonHtml } from '../features/homeNotes.mjs';
// ?master=1: the teacher has a figure of their own.
const masterPicture = new URLSearchParams(location.search).get('master') ? URL.createObjectURL(await (await import('../features/heroArt/element.js')).heroPicture({ gm: true, look: { outfit: 'story', hair: 'wavy', hairColour: 2, skin: 2, eye: 2, lash: true, glasses: 'round_glasses', cloth: 'wine', thing: 'book', place: 'gm_study', mood: 'happy' } }, 384, { frame: 'head' })) : '';

const params = new URLSearchParams(location.search);
const num = (key, or) => (params.has(key) ? Number(params.get(key)) : or);
const on = (key) => params.get(key) === '1';
const phone = on('phone');
if (on('shot')) document.body.classList.add('pv-shot');

const today = new Date();
const clockAt = (hhmm, day = today) => { const [h, m] = hhmm.split(':').map(Number); return new Date(day.getFullYear(), num('month', today.getMonth() + 1) - 1, Math.min(day.getDate(), 28), h, m); };
const now = clockAt(params.get('time') || '10:20');
const sunTimes = { sunrise: clockAt(params.get('rise') || '07:25').getTime(), sunset: clockAt(params.get('set') || '18:40').getTime() };

document.getElementById('app-root').innerHTML = `${svgFiltersHTML}<div id="app-screen" class="flex-1 flex flex-col h-full overflow-hidden">
    ${phone ? '' : `<div id="award-header-atmosphere" class="award-header-atmosphere relative z-[60] flex shrink-0 flex-col overflow-visible shadow-md">${headerHTML}</div>`}
    <main id="preview-main" class="is-home-open"><div id="${phone ? 'home-dashboard-mobile' : 'home-dashboard-container'}"></div></main></div>`;
if (phone) { await import('../mobile/styles/mobile.css'); document.body.classList.add('gcq-mobile'); }

const code = num('code', 0);
const reading = { code, temp: 17, hi: 21, lo: 12, windSpeed: 9, windDirection: 270, hours: [] };
const sun = { now: now.getTime(), ...sunTimes };
const scene = applySkyReading(reading, sun);
if (params.has('lite')) document.documentElement.dataset.wxLite = params.get('lite');
const theme = { ...resolveWeatherTheme(code), isNight: scene.isNight, temp: '17°C', hi: 21, lo: 12 };
if (scene.isNight) theme.weatherText = withNightWeatherText(theme.weatherText);
document.body.classList.toggle('night-mode', scene.isNight);
document.querySelector('#award-header-atmosphere header')?.classList.add(...headerClassesForTheme(theme, scene.isNight));

const picture = villagePicture(now.getMonth(), scene.light || 'day', scene.tone);
document.documentElement.style.setProperty('--hv-ground', VILLAGE_GROUND[picture]);
const head = document.getElementById('award-header-atmosphere');
if (head) document.documentElement.style.setProperty('--hv-head', `${head.offsetHeight}px`);

const GOAL = 200;
const lead = num('lead', 64);
const open = { open: true, completed: true };
const SCHOOL = [['Sky Foxes', '🦊', lead], ['River Owls', '🦉', lead * 0.84], ['Junior B', '🐼', num('at', 34)], ['Star Lions', '🦁', lead * 0.4], ['Little Bears', '🐻', lead * 0.38], ['Moon Cats', '🐱', 9]]
    .map(([name, logo, share], i) => ({ id: `pv-${i}`, name, logo, league: 'A', mine: i === 2, heroes: 10, stars: Math.round(share * GOAL / 100), goal: GOAL, portal: share >= 100 ? open : null }));
const kept = params.get('keep') ? keepsakesMarkup(['winter', 'carnival', 'summer'].map((season) => ({ rescueId: `${season}_2026`, season, outcome: params.get('keep'), names: SCHOOL.slice(0, 4).map((c) => c.name) })), on('phone') ? 'tall' : 'wide') : '';
// ?race=mix: one class in every place the race knows. ?race=locked: the leader in front of a locked gate.
const locked = { open: false, completed: false, state: 'sealed', runes: [] };
if (params.get('race') === 'mix') [[137, open], [104, open], [118, locked], [101, { open: true, completed: false, runes: [] }], [72, null], [9, null]].forEach(([share, portal], i) => Object.assign(SCHOOL[i], { stars: share * 2, portal }));
if (params.get('race') === 'locked') Object.assign(SCHOOL[2], { stars: 212, portal: locked });
if (params.get('race') === 'sky') [[196, open], [171, open], [148, open], [123, open], [102, open]].forEach(([share, portal], i) => Object.assign(SCHOOL[i], { stars: share * 2, portal }));
const mineIds = new Set(['pv-2', 'pv-3', 'pv-4', 'pv-5']);
SCHOOL.forEach((c, i) => { c.mine = mineIds.has(c.id); c.questLevel = ['A', 'B', 'Junior B', 'A', 'Pre-Junior', 'C'][i]; });
const lesson = (i, start, status) => ({ cls: { ...SCHOOL[i], timeStart: `${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`, createdBy: { name: 'Ms Elena' } }, status, next: status === 'later' && i === 1, start, end: start + 60, label: '35 min left' });
const lessons = [lesson(3, 540, 'past'), lesson(2, 600, 'now'), lesson(1, 990, 'later'), lesson(0, 1050, 'later'), lesson(5, 1110, 'later')];
const land = (view) => villageLandHtml(villageSrc(view, picture), picture, view);
const day = on('feast') ? { name: 'Spring Fair', scene: 'spring' } : null;
const oneClass = on('cls') ? SCHOOL[2] : null;
const parties = (oneClass ? [oneClass] : SCHOOL).map(realmParty);
const realm = { parties, shining: num('shining', 9), feast: on('feast') };
const greeting = composeHomeGreeting({ mode: oneClass ? 'class' : 'general', className: oneClass?.name || '', part: resolveDayPart(sun.now, sun.sunrise, sun.sunset), scene, reading, now });
const heroes = [['Alex', 6], ['Maria', 9], ['Nikos', 4], ['Eleni', 7], ['Robin', 3], ['Sofia', 5], ['Yannis', 2], ['Zoe', 8]].map(([name, monthlyStars], i) => ({ id: `pv-h${i}`, name, avatar: '', monthlyStars, pendingSkillChoice: i === 1 || i === 4 }));
if (on('intro')) requestDayRingIntro();
const dial = getDayRingEmblemHtml(oneClass ? oneClass.logo : '🏫', { ...sun, intro: on('intro'), lessons: oneClass ? lessons.filter((l) => l.cls.id === oneClass.id) : lessons, mineIds });
const weather = getWeatherCardHtml(theme, scene, { reading, sun, now });
const stepKind = params.get('step') || 'now';
const step = nextStepHtml({ kind: 'now', cls: oneClass || SCHOOL[2], lead: 'Lesson now', detail: '35 min left', act: 'stars', button: 'Award stars' });
const numbers = { heroes: 60, monthStars: 412, gold: 1890, todayStars: 23, todayHeroes: 9 };

// The lower half, from made-up lessons, homework and awards through the app's own rules.
const shift = (n, h = 12) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n, h);
const MEETS = { 'pv-2': [1, 3], 'pv-3': [1, 4], 'pv-4': [2, 5], 'pv-5': [3, 5] };
const TIMES = { 'pv-2': '16:00', 'pv-3': '17:00', 'pv-4': '16:00', 'pv-5': '18:10' };
const free = (d) => on('rest') && d < shift(11, 0);
const meets = (id, d) => !free(d) && (MEETS[id] || []).includes(d.getDay());
const myClasses = SCHOOL.filter((c) => c.mine).map((c) => ({ ...c, timeStart: TIMES[c.id] }));
const week = weekAhead({ now, lessonsOn: (d) => myClasses.filter((c) => meets(c.id, d)).sort((a, b) => a.timeStart.localeCompare(b.timeStart)), dayOf: (d) => (d.getDate() === shift(3).getDate() ? { name: 'Epiphany', icon: '🕊️', closed: false } : null) });
const dmy = (d) => `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
const parseDate = (text) => { const [d, m, y] = text.split('-').map(Number); return new Date(y, m - 1, d); };
const pupils = [['Alex Vale', 2], ['Maria Moss', 3], ['Nikos Reed', 5], ['Eleni Brook', 3], ['Robin Hale', 4]].map(([name, c], i) => ({ id: `pv-p${i}`, name, classId: `pv-${c}`, avatar: '' }));
const bare = on('bare');
const news = bare ? [] : goodNews({
    classes: myClasses, students: pupils, now, parseDate, bounties: [{ classId: 'pv-5', title: 'Twenty stars before Friday', status: 'completed', claimedAt: shift(-2) }],
    pages: [{ classId: 'pv-3', hero: 'Maria Moss', date: dmy(shift(0)) }], presses: [{ studentId: 'pv-p2', seal: Object.values(SEALS)[0], at: shift(-1).getTime() }],
    awardLogs: [{ studentId: 'pv-p0', reason: 'creativity', stars: 3, date: dmy(shift(-1)) }, { studentId: 'pv-p4', reason: 'teamwork', stars: 3, date: dmy(shift(-3)) }]
});
const board = bare ? [] : homeworkWaiting({ classes: myClasses, meets, now, assignments: [
    { classId: 'pv-2', text: "Student's Book page 42, exercises 3 and 4. Learn the new words on page 41.", createdAt: shift(-1) }, { classId: 'pv-3', text: 'Write five sentences about your favourite season.', createdAt: shift(-1), photocopies: { pages: [1, 2] } },
    { classId: 'pv-5', text: 'Workbook page 30', createdAt: shift(-1) }] });
const wonderTurn = { turn: num('wonder', 0), shown: on('shown') };
const wonderCls = oneClass || myClasses[1];
const makeWonder = () => ({ wonder: wonderOf(library, { league: wonderCls.questLevel, classId: wonderCls.id, date: now, turn: wonderTurn.turn }), cls: wonderCls, shown: wonderTurn.shown });
const facts = { week: bare ? null : week, news, board, wonder: makeWonder() };
const tale = 'The heroes opened their books and the whole room fell quiet. Maria found the lost word first, and everyone cheered. ';
const story = params.get('story') === '0' || bare ? null : { cls: SCHOOL[3], log: { id: 'pv-log', date: dmy(now), hero: 'Maria', title: 'The day of the lost word' }, date: now };
const home = { step: { kind: stepKind }, story, storyHtml: story ? Array.from({ length: params.get('story') === 'long' ? 6 : 2 }, () => `<p>${tale}</p>`).join('') : '', race: raceBoard(SCHOOL), soon: bare ? [] : [{ icon: '🎂', title: "Maria's birthday", when: 'Today', inDays: 0 }, { icon: '📝', title: 'Unit test, Star Lions', when: 'Friday', inDays: 3 }] };
const container = document.querySelector('#preview-main > div');

if (phone) {
    container.innerHTML = `<div class="hv-page hv-page--phone hv-page--school">${villageEarthHtml(villageSrc('foot', picture), picture)}
        <section class="greeting-panel hv hv--${oneClass ? 'class' : 'school'}">${getGreetingSkyHtml({ landHtml: currentFarRealmHtml(realm, 'tall') + land('tall') + land('glade') })}
            <div class="hv-words"><div class="hv-hello">${dial}<h1 class="greeting-title font-title">${greetingTitleInnerHtml(greeting)}</h1></div><p class="greeting-line">${greetingLineInnerHtml(greeting)}</p>${weather}</div>
            ${currentRealmHtml(realm, 'tall')}${kept}${buntingHtml(day, { slots: 0 })}</section>
        <div class="hv-flow">${step}${oneClass ? buildRoadPlaqueHtml(oneClass) : schoolMedalsHtml(numbers)}${raceCardHtml(home.race)}${story ? storyCardHtml(story, home.storyHtml, { landHtml: land('wide'), open: false }) : ''}${phoneListHtml(facts, { stepKind, oneClass: !!oneClass })}${soonCardHtml(home.soon, now)}</div></div>`;
} else {
    const tools = oneClass ? [awardStarsTool('pv-2'), ...getHomeClassActions({ classId: 'pv-2', heroCount: 8, absentToday: 1 })] : getHomeGlobalTools({ canUseFeature: () => true, myLessonsToday: 1, myClassCount: 1 });
    const edges = toolEdgesHtml(tools, oneClass ? { left: ['roll-call', 'award-stars'], right: ['team-maker', 'roster'] } : { left: tools.slice(0, 2).map((t) => t.id), right: tools.slice(2, 4).map((t) => t.id) });
    const village = villageLessonsHtml(lessons, mineIds);
    container.innerHTML = homePageHtml({
        kind: oneClass ? 'class' : 'school', part: 'morning', greeting, ringHtml: dial, ribbonHtml: nameRibbonHtml('The Great Class Quest', 'Ms. Papadaki', masterPicture), weatherHtml: weather,
        landHtml: currentFarRealmHtml(realm) + land('wide') + land('glade'), earthHtml: villageEarthHtml(villageSrc('foot', picture), picture, villageSrc('glade', picture), 4),
        life: oneClass ? '' : village.life,
        stage: currentRealmHtml(realm) + kept + (oneClass ? buildVillageHeroesHtml({ students: heroes, absentIds: new Set() }) : `<div class="hv-box hv-signs">${village.signs}</div>${buntingHtml(day)}`),
        words: `${oneClass ? buildRoadPlaqueHtml(oneClass) : schoolMedalsHtml(numbers)}<div class="hv-do">${step}</div>`, ...edges,
        cards: oneClass
            ? `<div class="hv-main"><section class="hv-chronicle" aria-label="The Chronicle"><p class="hv-card hv-card__body">The Chronicle's six pages</p></section>${classUnderHtml(facts, stepKind)}</div><div class="hv-aside">${soonCardHtml(home.soon, now)}</div>`
            : schoolColumnsHtml(home, facts, { now, landHtml: land('wide') })
    });
}
['card', 'greeting', 'header'].forEach((surface) => paintSkySurface(surface));
if (on('intro')) playGreetingIntro(container.querySelector('.greeting-panel'));
wakeRealm(container);

container.addEventListener('click', (event) => {
    const press = event.target.closest('[data-home-wonder]')?.dataset.homeWonder;
    if (!press) return;
    Object.assign(wonderTurn, press === 'next' ? { turn: wonderTurn.turn + 1, shown: false } : { shown: true });
    const now2 = makeWonder();
    container.querySelector('.hlc-wonder').innerHTML = wonderInnerHtml(now2.wonder, now2);
});

const link = (label, change) => { const next = new URLSearchParams(params); Object.entries(change).forEach(([k, v]) => (v == null ? next.delete(k) : next.set(k, v))); return `<a href="?${next}">${label}</a>`; };
document.getElementById('pv-bar').innerHTML = [
    link('School', { cls: null }), link('One class', { cls: 1 }), link('Day', { time: '11:00' }), link('Golden', { time: '18:05' }), link('Night', { time: '21:30' }),
    link('Snow month', { month: 12 }), link('May', { month: 5 }), link('Early', { lead: 20, at: 8 }), link('Portal', { lead: 104, at: 88 }), link('Palace', { lead: 200, at: 128 }),
    link('Every place', { race: 'mix' }), link('In the sky', { race: 'sky' }), link('No story', { story: 0 }), link('Holidays', { rest: 1 }), link('After lessons', { step: 'done' }),
    link('Feast', { feast: on('feast') ? null : 1 }), link('Light mode', { lite: params.get('lite') === '1' ? 0 : 1 }), link('Entrance', { intro: 1 })
].join('');
