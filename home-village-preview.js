// Dev-only: Home's village and sundial with made-up classes, at any hour, month and point of the race.
// /home-village-preview.html under `npm run dev`. ?time=09:40 &month=12 &code=0 (weather) &cls=1 (one class)
// &at=34 (that class's %) &lead=64 (the leader's %) &feast=1 &lite=1 &phone=1 &shot=1 &intro=1 &from=20 (the
// balloons fly from there). Nothing is read from or written to a school.
import { headerHTML, svgFiltersHTML } from './templates/app/header.js';
import { resolveWeatherTheme, headerClassesForTheme, withNightWeatherText } from './features/weatherTheme.js';
import { applySkyReading, paintSkySurface } from './features/skyWeatherStage.js';
import { getWeatherCardHtml } from './features/weatherCard.js';
import { getGreetingSkyHtml } from './features/homeGreetingScene.js';
import { getDayRingEmblemHtml, requestDayRingIntro } from './features/homeSundial.js';
import { composeHomeGreeting } from './features/homeGreetingWords.mjs';
import { greetingTitleInnerHtml, greetingLineInnerHtml, playGreetingIntro } from './features/homeGreeting.js';
import { resolveDayPart } from './utils/dayPart.mjs';
import { homePageHtml } from './features/homePage.js';
import { villageLandHtml, villageEarthHtml, villagePicture, villageLessonsHtml, buntingHtml } from './features/homeVillage.mjs';
import { villageSrc } from './features/homeVillageArt.js';
import { VILLAGE_GROUND } from './features/homeVillageGround.mjs';
import { nextStepHtml, schoolMedalsHtml, toolEdgesHtml, raceCardHtml, soonCardHtml, awardStarsTool } from './features/homeVillageView.mjs';
import { raceBoard } from './features/homeSchoolFacts.mjs';
import { getHomeGlobalTools, getHomeClassActions } from './features/homeGlobalTools.mjs';
import { buildRoadPlaqueHtml } from './features/homeQuestRoadCard.mjs';
import { buildVillageHeroesHtml } from './features/homePartyCard.mjs';
import { realmParty } from './features/homeRealm.mjs';
import { currentRealmHtml, currentFarRealmHtml, wakeRealm } from './features/homeRealmLife.js';
import { keepSeen } from './features/homeRealmMemory.mjs';
import './features/homeScene.js';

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
if (phone) { await import('./mobile/styles/mobile.css'); document.body.classList.add('gcq-mobile'); }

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
const mineIds = new Set(['pv-2']);
const lesson = (i, start, status) => ({ cls: { ...SCHOOL[i], timeStart: `${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`, createdBy: { name: 'Ms Elena' } }, status, next: status === 'later' && i === 1, start, end: start + 60, label: '35 min left' });
const lessons = [lesson(3, 540, 'past'), lesson(2, 600, 'now'), lesson(1, 990, 'later'), lesson(0, 1050, 'later'), lesson(5, 1110, 'later')];
const land = (view) => villageLandHtml(villageSrc(view, picture), picture, view);
const day = on('feast') ? { name: 'Spring Fair', scene: 'spring' } : null;
const oneClass = on('cls') ? SCHOOL[2] : null;
const parties = (oneClass ? [oneClass] : SCHOOL).map(realmParty);
const realm = { parties, single: Boolean(oneClass), shining: num('shining', 9), feast: on('feast'), league: 'A' };
const greeting = composeHomeGreeting({ mode: oneClass ? 'class' : 'general', className: oneClass?.name || '', part: resolveDayPart(sun.now, sun.sunrise, sun.sunset), scene, reading, now });
const heroes = [['Alex', 6], ['Maria', 9], ['Nikos', 4], ['Eleni', 7], ['Robin', 3], ['Sofia', 5], ['Yannis', 2], ['Zoe', 8]].map(([name, monthlyStars], i) => ({ id: `pv-h${i}`, name, avatar: '', monthlyStars }));
if (on('intro')) requestDayRingIntro();
const dial = getDayRingEmblemHtml(oneClass ? oneClass.logo : '🏫', { ...sun, intro: on('intro'), lessons: oneClass ? lessons.filter((l) => l.cls.id === oneClass.id) : lessons, mineIds });
const weather = getWeatherCardHtml(theme, scene, { reading, sun, now });
const step = nextStepHtml({ kind: 'now', cls: oneClass || SCHOOL[2], lead: 'Lesson now', detail: '35 min left', act: 'stars', button: 'Award stars' });
const numbers = { heroes: 60, monthStars: 412, gold: 1890, todayStars: 23, todayHeroes: 9 };
const container = document.querySelector('#preview-main > div');

if (params.has('from')) keepSeen(Object.fromEntries(parties.map((p) => [p.id, num('from', 0)])), new Date());

if (phone) {
    container.innerHTML = `<div class="hv-page hv-page--phone hv-page--school">${villageEarthHtml(villageSrc('foot', picture), picture)}
        <section class="greeting-panel hv hv--${oneClass ? 'class' : 'school'}">${getGreetingSkyHtml({ landHtml: currentFarRealmHtml(realm, 'tall') + land('tall') + land('glade') })}
            <div class="hv-words"><div class="hv-hello">${dial}<h1 class="greeting-title font-title">${greetingTitleInnerHtml(greeting)}</h1></div><p class="greeting-line">${greetingLineInnerHtml(greeting)}</p>${weather}</div>
            ${currentRealmHtml(realm, 'tall')}${buntingHtml(day, { slots: 0 })}</section>
        <div class="hv-flow">${step}${oneClass ? buildRoadPlaqueHtml(oneClass) : schoolMedalsHtml(numbers)}${raceCardHtml(raceBoard(SCHOOL))}</div></div>`;
} else {
    const tools = oneClass ? [awardStarsTool('pv-2'), ...getHomeClassActions({ classId: 'pv-2', heroCount: 8, absentToday: 1 })] : getHomeGlobalTools({ canUseFeature: () => true, myLessonsToday: 1, myClassCount: 1 });
    const edges = toolEdgesHtml(tools, oneClass ? { left: ['roll-call', 'award-stars'], right: ['team-maker', 'roster'] } : { left: tools.slice(0, 2).map((t) => t.id), right: tools.slice(2, 4).map((t) => t.id) });
    const village = villageLessonsHtml(lessons, mineIds);
    container.innerHTML = homePageHtml({
        kind: oneClass ? 'class' : 'school', part: 'morning', greeting, ringHtml: dial, weatherHtml: weather,
        landHtml: currentFarRealmHtml(realm) + land('wide') + land('glade'), earthHtml: villageEarthHtml(villageSrc('foot', picture), picture, villageSrc('glade', picture), 2),
        life: oneClass ? '' : village.life,
        stage: currentRealmHtml(realm) + (oneClass ? buildVillageHeroesHtml({ students: heroes, absentIds: new Set() }) : `<div class="hv-box hv-signs">${village.signs}</div>${buntingHtml(day)}`),
        words: `${oneClass ? buildRoadPlaqueHtml(oneClass) : schoolMedalsHtml(numbers)}<div class="hv-do">${step}</div>`, ...edges,
        cards: `<div class="hv-aside">${raceCardHtml(raceBoard(SCHOOL), { landHtml: land('wide') })}</div><div class="hv-aside">${soonCardHtml([{ icon: '🎂', title: "Maria's birthday", when: 'Today', inDays: 0 }])}</div>`
    });
}
['card', 'greeting', 'header'].forEach((surface) => paintSkySurface(surface));
if (on('intro')) playGreetingIntro(container.querySelector('.greeting-panel'));
wakeRealm(container);

const link = (label, change) => { const next = new URLSearchParams(params); Object.entries(change).forEach(([k, v]) => (v == null ? next.delete(k) : next.set(k, v))); return `<a href="?${next}">${label}</a>`; };
document.getElementById('pv-bar').innerHTML = [
    link('School', { cls: null }), link('One class', { cls: 1 }), link('Day', { time: '11:00' }), link('Golden', { time: '18:05' }), link('Night', { time: '21:30' }),
    link('Snow month', { month: 12 }), link('May', { month: 5 }), link('Early', { lead: 20, at: 8 }), link('Portal', { lead: 104, at: 88 }), link('Palace', { lead: 200, at: 128 }),
    link('Feast', { feast: on('feast') ? null : 1 }), link('Light mode', { lite: params.get('lite') === '1' ? 0 : 1 }), link('Fly', { from: 5 }), link('Entrance', { intro: 1 })
].join('');
