// Dev-only preview of the header, Award sky and Home weather card in every weather.
// Open /weather-preview.html?code=63&time=23:00&sky=1 under `npm run dev`.
import './styles/award_stars.css';
import { headerHTML, svgFiltersHTML } from './templates/app/header.js';
import { awardImmersiveSkyHTML } from './templates/app/index.js';
import { awardTabHTML } from './templates/app/tabs/award.js';
import { buildAwardCloudCardHtml, AWARD_CLOUD_KEYS } from './features/awardCloudCard.mjs';
import { resolveWeatherTheme, headerClassesForTheme, withNightWeatherText, HEADER_WEATHER_CLASSES, wallpaperClassesForCode, WALLPAPER_WEATHER_CLASSES } from './features/weatherTheme.js';
import { syncAwardSkyWeather } from './utils.js';
import { applySkyReading, paintSkySurface } from './features/skyWeatherStage.js';
import { getWeatherCardHtml } from './features/weatherCard.js';
import { wallpaperHTML } from './templates/app/screens/wallpaper.js';
import './styles/home_sundial.css';
import { getGreetingSkyHtml } from './features/homeGreetingScene.js';
import { getDayRingEmblemHtml } from './features/homeSundial.js';
import { resolveDayPart } from './utils/dayPart.mjs';
import { composeHomeGreeting, questNudge } from './features/homeGreetingWords.mjs';
import { greetingTitleInnerHtml, greetingLineInnerHtml, greetingGlintHtml, playGreetingIntro } from './features/homeGreeting.js';

const params = new URLSearchParams(location.search);
const state = {
    code: Number(params.get('code') ?? 0),
    time: params.get('time') || '09:40',
    sky: params.get('sky') === '1',
    wall: params.get('wall') === '1',
    wind: Number(params.get('wind') ?? 9),
    windDir: Number(params.get('dir') ?? 270),
    cover: params.get('cover') === null ? undefined : Number(params.get('cover')),
    // ?cls=Owls greets a class (class view); without it the general view greets the school.
    cls: params.get('cls') || '',
    young: params.get('young') === '1',
    stars: Number(params.get('stars') ?? 31),
    goal: Number(params.get('goal') ?? 48),
    intro: params.get('intro') === '1'
};
if (params.get('shot') === '1') document.body.classList.add('pv-shot');

function card(name, cloud, i) {
    return buildAwardCloudCardHtml({
        id: name, name, firstName: name, avatar: null, guild: null,
        heroClass: { title: 'Scout', icon: '🛡️', aura: '#16a34a' },
        gold: 20 + i * 7, today: i % 3, month: 10 + i * 4, total: 60 + i * 9, todayReason: null,
        locked: false, isAbsent: false, attendanceMode: 'none', boon: { eligible: false },
        honours: {}, cloud, floatDelay: i * 900, riseDelay: 0
    }).replace(' tab-mount-rise', '');
}

document.getElementById('app-root').innerHTML = `
    ${svgFiltersHTML}
    <div id="app-screen" class="flex-1 flex flex-col h-full overflow-hidden">
        <div id="award-header-atmosphere" class="award-header-atmosphere relative z-[60] flex shrink-0 flex-col overflow-visible shadow-md">
        ${headerHTML}
        </div>
        ${awardImmersiveSkyHTML}
        <main id="preview-main">
            <div id="pv-home" class="w-full max-w-7xl mx-auto p-4${params.get('mobile') === '1' && params.get('heroes') ? ' hidden' : ''}"><div id="pv-home-grid" class="horizons-grid"></div></div>
            ${params.get('mobile') === '1' && params.get('heroes') ? awardTabHTML : `<div id="pv-award" class="hidden">${awardTabHTML}</div>`}
        </main>
    </div>
    ${wallpaperHTML}`;

if (params.get('mobile') === '1') {
    await import('./mobile/styles/mobile.css');
    const { injectMobileShells } = await import('./mobile/templates.js');
    document.body.classList.add('gcq-mobile');
    injectMobileShells();
}

const awardTab = document.getElementById('award-stars-tab');
awardTab?.classList.remove('hidden');
const list = document.getElementById('award-stars-student-list');
if (list && !params.get('heroes')) list.innerHTML = ['Alex', 'Maria', 'Nikos', 'Eleni'].map((n, i) => card(n, 'abcd'[i], i)).join('');
// ?heroes=12 fills the sky with a whole class in every state a cloud can be in.
function richCard(i) {
    const names = ['Alexandros Papadopoulos', 'Maria', 'Nikos Georgiou', 'Eleni Dimitriou', 'Konstantina Antonopoulou', 'Yiannis', 'Sofia Karra', 'Dimitris Vlachos', 'Ioanna', 'Petros Nikolaidis', 'Katerina Zografou', 'Giorgos'];
    const guilds = [{ name: 'Dragon Flame', color: '#dc2626' }, { name: 'Grizzly Might', color: '#92400e' }, { name: 'Owl Wisdom', color: '#4f46e5' }, { name: 'Phoenix Rising', color: '#ea580c' }];
    const name = names[i % names.length];
    const st = ['plain', 'hero', 'locked', 'absent', 'prodigy', 'birthday', 'returning', 'plain', 'nameday', 'locked', 'levelup', 'plain'][i % 12];
    const mode = st === 'absent' ? 'away-today' : st === 'returning' ? 'returning' : (st === 'locked' ? 'none' : 'absent-offer');
    return buildAwardCloudCardHtml({
        id: `h${i}`, name, firstName: name.split(' ')[0], avatar: null, guild: guilds[i % 4],
        heroClass: { title: ['Scout', 'Guardian', 'Sage', 'Bard'][i % 4], icon: ['🛡️', '⚔️', '📜', '🎵'][i % 4], aura: ['#16a34a', '#2563eb', '#7c3aed', '#db2777'][i % 4] },
        levelUp: st === 'levelup', gold: 12 + i * 7, today: st === 'locked' || st === 'hero' ? 2 : 0, month: 10 + i * 4, total: 60 + i * 9,
        todayReason: st === 'locked' ? 'teamwork' : null, locked: st === 'locked', isAbsent: st === 'absent' || st === 'returning', attendanceMode: mode,
        boon: { eligible: i % 3 === 0 },
        honours: { heroOfDay: st === 'hero', heroBonusReady: st === 'hero', prodigy: st === 'prodigy', occasion: st === 'birthday' ? 'birthday' : st === 'nameday' ? 'nameday' : null },
        cloud: AWARD_CLOUD_KEYS[(i * 3) % AWARD_CLOUD_KEYS.length], hue: ['snow', 'lilac', 'aqua', 'dawn', 'mist'][(i * 2) % 5], floatDelay: i * 900, riseDelay: 0
    }).replace(' tab-mount-rise', '');
}
if (list && params.get('heroes')) list.innerHTML = Array.from({ length: Number(params.get('heroes')) }, (_, i) => richCard(i)).join('');
if (list && params.get('heroes') && params.get('mobile') === '1') {
    // The phone dock over the one-cloud stage, fed from the same mock class.
    const { renderAwardPhoneStage, syncAwardPhoneStage } = await import('./ui/awardPhoneStage.js');
    const heroes = [...list.querySelectorAll('.aw-card')].map((c) => ({
        id: c.dataset.studentid,
        name: c.getAttribute('aria-label'),
        stars: c.classList.contains('is-locked') ? 2 : 0,
        status: c.classList.contains('is-locked') ? 'shining' : c.classList.contains('is-absent') ? 'away' : 'waiting'
    }));
    const { lessonChipHtml } = await import('./ui/lessonChangeMarks.js');
    const lessonHtml = params.get('lesson') ? lessonChipHtml(params.get('lesson'), '23-11-2026') : '';
    renderAwardPhoneStage({ classId: 'pv', heroes, starsToday: heroes.filter((h) => h.status === 'shining').length * 2, lessonHtml });
    syncAwardPhoneStage({ reset: true });
}
// ?lesson=makeup|off|ask puts today's lesson-change window on the star board (desktop).
if (list && params.get('lesson') && params.get('mobile') !== '1') {
    const { lessonChipHtml } = await import('./ui/lessonChangeMarks.js');
    const { buildAwardSkySummaryHtml } = await import('./features/awardCloudCard.mjs');
    const sum = document.getElementById('award-sky-summary');
    const heroes = [...list.querySelectorAll('.aw-card')].map((c, i) => ({ id: c.dataset.studentid, name: c.getAttribute('aria-label'), stars: i % 2 ? 2 : 0, status: i % 2 ? 'shining' : (i % 5 === 4 ? 'away' : 'waiting') }));
    sum.innerHTML = buildAwardSkySummaryHtml({ heroes, starsToday: 8, modifier: params.get('mod') ? { type: 'double' } : null });
    const slot = document.getElementById('award-lesson-slot');
    if (slot) { slot.innerHTML = lessonChipHtml(params.get('lesson'), '23-11-2026'); slot.classList.remove('hidden'); }
    sum.classList.remove('hidden');
    document.getElementById('open-teacher-boon-btn')?.classList.remove('hidden');
}
if (list) {
    // Same as ui/tabs/award.js: only clouds on screen count as afloat.
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-afloat', e.isIntersecting)), { rootMargin: '80px 0px' });
    list.querySelectorAll('.aw-card').forEach((c) => io.observe(c));
}

// Same markup as features/home.js#reminderPill and #ceremonyPillHtml (?pills=0 shows one plain badge).
function pvPill({ tone, icon = '', emoji = '', avatarHtml = '', eyebrow, title, tag = '', trailingHtml = '', extraClass = '', attrs = '' }) {
    const lead = avatarHtml || `<span class="home-pill__icon" aria-hidden="true">${emoji || `<i class="fas ${icon}"></i>`}</span>`;
    return `<div class="date-pill home-pill home-pill--${tone} ${extraClass}" ${attrs}><span class="home-pill__shine" aria-hidden="true"></span>${lead}`
        + `<span class="home-pill__body"><span class="home-pill__eyebrow">${eyebrow}</span><span class="home-pill__title">${title}</span></span>`
        + `${tag ? `<span class="home-pill__tag">${tag}</span>` : ''}${trailingHtml}</div>`;
}
const PV_CEREMONY = `<button type="button" class="date-pill date-pill--ceremony"><span class="date-pill--ceremony__aurora"></span><span class="date-pill--ceremony__sheen"></span>`
    + `<span class="date-pill--ceremony__spark date-pill--ceremony__spark--a">✦</span><span class="date-pill--ceremony__spark date-pill--ceremony__spark--b">✧</span>`
    + `<span class="date-pill--ceremony__icon"><i class="fas fa-trophy"></i></span><span class="date-pill--ceremony__copy"><span class="date-pill--ceremony__kicker">Ceremony of the Month</span><span class="date-pill--ceremony__title">October</span></span></button>`;
const PV_PILLS = {
    ceremony: PV_CEREMONY,
    holiday: pvPill({ tone: 'celebration', emoji: '🇬🇷', eyebrow: 'Coming up', title: 'Ohi Day', tag: 'in 3 days', attrs: 'style="--pill-bg: linear-gradient(135deg, #dbeafe, #fff); --pill-fg: #1e3a8a; --pill-icon-bg: #1e3a8a; --pill-border: #1e3a8a55; --pill-shadow: #1e3a8a33;"' }),
    event: pvPill({ tone: 'event', icon: 'fa-magic', eyebrow: 'Quest Event', title: 'Vocabulary Vault', tag: 'Tomorrow!' }),
    star: pvPill({ tone: 'star-day', icon: 'fa-bolt-lightning', eyebrow: 'Quest Event', title: '2x Star Day', tag: 'Today!', extraClass: 'star-day-glow' }),
    nameday: pvPill({ tone: 'nameday', emoji: '🎈', eyebrow: 'Name day', title: "Dimitris's Nameday!" }),
    birthday: pvPill({ tone: 'birthday', emoji: '🎂', eyebrow: 'Birthday', title: 'Happy Birthday, Eleni!', extraClass: 'home-pill--party' }),
    rescue: pvPill({ tone: 'berry', icon: 'fa-hand-holding-heart', eyebrow: 'The Great Rescue', title: 'Somebody is stealing the carnival', tag: 'in 5 days' }),
    hero: pvPill({ tone: 'hero', avatarHtml: '<span class="home-pill__avatar home-pill__avatar--initial">M</span>', eyebrow: 'Reigning Hero', title: 'Maria',
        trailingHtml: '<span class="home-pill__perks"><i class="fas fa-shield-alt"></i><i class="fas fa-tags"></i></span>' }),
};
function previewPills() {
    const want = params.get('pills');
    if (want === '0') return '<span class="date-pill home-pill"><span class="home-pill__icon"><i class="fas fa-star"></i></span>Star Day</span>';
    const keys = want ? want.split(',') : ['ceremony', 'holiday', 'event', 'star', 'hero'];
    return keys.map((k) => PV_PILLS[k] || '').join('');
}
// A badge that turns up after the entrance (the Ceremony once its stars are checked, a live Quest Event).
window.__pvArrive = (key = 'nameday') => {
    document.querySelector('#pv-home-grid .greeting-top-row__reminders')?.insertAdjacentHTML('beforeend', PV_PILLS[key] || '');
};

function atTime(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d;
}

function render() {
    const now = atTime(state.time);
    const sun = { now: now.getTime(), sunrise: atTime('07:20').getTime(), sunset: atTime('20:30').getTime() };
    const hours = [1, 2, 3, 4].map((k) => {
        const t = new Date(now.getTime() + k * 3600000);
        t.setMinutes(0, 0, 0);
        return { time: t.toISOString(), code: k === 2 ? 3 : state.code, temp: 17 + k, pop: k * 15 };
    });
    const reading = { code: state.code, temp: 17, hi: 21, lo: 12, cloudCover: state.cover, windSpeed: state.wind, windDirection: state.windDir, hours };
    const scene = applySkyReading(reading, sun);
    const isNight = scene.isNight;
    const theme = { ...resolveWeatherTheme(state.code), isNight, temp: '17°C', hi: 21, lo: 12 };
    if (isNight) theme.weatherText = withNightWeatherText(theme.weatherText);
    document.body.classList.toggle('night-mode', isNight);

    const header = document.querySelector('#award-header-atmosphere header');
    header.classList.remove(...HEADER_WEATHER_CLASSES);
    header.classList.add(...headerClassesForTheme(theme, isNight));
    syncAwardSkyWeather(header);

    // Same markup as features/home.js#getLayout.
    const part = resolveDayPart(sun.now, sun.sunrise, sun.sunset);
    const g = composeHomeGreeting({ mode: state.cls ? 'class' : 'general', className: state.cls, young: state.young, part, scene, reading, now });
    const nudge = state.cls ? questNudge({ monthStars: state.stars, goal: state.goal, now }) : null;
    const badges = `<span class="greeting-chip greeting-chip--school" style="--ci:0"><span class="greeting-chip__icon"><i class="fas fa-university"></i></span><span data-school-name>Rentis English School</span></span>`
        + `<span class="greeting-chip greeting-chip--teacher" style="--ci:1"><span class="greeting-chip__crest">N</span><span class="greeting-chip__name">Nasos</span></span>`
        + (nudge
            ? `<span class="greeting-chip greeting-chip--quest greeting-chip--quest-${nudge.tone}" style="--ci:2"><span class="greeting-chip__icon"><i class="fas ${nudge.icon}"></i></span>${nudge.text}</span>`
            : '<span class="greeting-chip greeting-chip--today" style="--ci:2"><span class="greeting-chip__icon"><i class="fas fa-school"></i></span>4 classes today<small>2 yours</small></span>');
    const words = `data-greeting-key="${g.key}"`;
    const greetingHtml = `
        <div class="vibrant-card h-span-8 greeting-panel greeting-panel--${part}" ${words}>
            <div class="greeting-bg-mesh"></div>
            ${getGreetingSkyHtml()}
            ${greetingGlintHtml()}
            ${getDayRingEmblemHtml(state.cls ? '🦉' : '🏫', { now: sun.now, sunrise: sun.sunrise, sunset: sun.sunset, intro: false })}
            <div class="relative z-10 flex flex-col justify-between h-full">
                <div class="greeting-top-row">
                    <div class="greeting-top-row__reminders flex flex-wrap items-center gap-3 py-1">
                        ${previewPills()}
                    </div>
                </div>
                <div class="greeting-main">
                    <h1 class="greeting-title font-title text-4xl md:text-5xl text-slate-800" data-greeting-title data-text="${g.hello}|${g.name}">${greetingTitleInnerHtml(g)}</h1>
                    <p class="greeting-line" data-greeting-line data-text="${g.line}">${greetingLineInnerHtml(g)}</p>
                    <div class="greeting-chips">${badges}</div>
                </div>
            </div>
        </div>`;

    // Phone: same markup as mobile/home.js#heroHtml.
    const phoneHero = `
        <section class="m-home-hero m-home-card greeting-panel greeting-panel--${part}" style="grid-column: 1 / -1" ${words}>
            ${getGreetingSkyHtml()}
            ${greetingGlintHtml()}
            ${getDayRingEmblemHtml(state.cls ? '🦉' : '🏫', { now: sun.now, sunrise: sun.sunrise, sunset: sun.sunset, intro: false })}
            <p class="m-home-hero__greeting" data-greeting-title data-text="${g.hello}|${g.name}">${greetingTitleInnerHtml(g)}</p>
            <p class="greeting-line m-home-hero__line" data-greeting-line data-text="${g.line}">${greetingLineInnerHtml(g)}</p>
            <div class="greeting-chips m-home-hero__badges">${badges}</div>
        </section>`;
    const phone = params.get('mobile') === '1';
    document.getElementById('pv-home-grid').innerHTML = (phone ? phoneHero : greetingHtml) + getWeatherCardHtml(theme, scene, { reading, sun, now });
    paintSkySurface('card');
    paintSkySurface('greeting');
    if (state.intro) playGreetingIntro(document.querySelector('#pv-home-grid .greeting-panel'));

    const app = document.getElementById('app-screen');
    app.classList.toggle('award-sky-active', state.sky);
    document.getElementById('pv-home').classList.toggle('hidden', state.sky);
    document.getElementById('pv-award')?.classList.toggle('hidden', !state.sky);

    const wall = document.getElementById('dynamic-wallpaper-screen');
    wall.classList.toggle('hidden', !state.wall);
    wall.classList.remove(...WALLPAPER_WEATHER_CLASSES);
    wall.classList.add(...wallpaperClassesForCode(state.code));
    wall.classList.toggle('is-night', isNight);
    // Same sun placement as ui/wallpaper.js#placeSkySun.
    const p = (sun.now - sun.sunrise) / (sun.sunset - sun.sunrise);
    if (p >= 0 && p <= 1) {
        const x = 10 + 80 * p;
        wall.style.setProperty('--sun-x', `${x.toFixed(1)}vw`);
        wall.style.setProperty('--sun-y', `${(64 - 50 * Math.sin(Math.PI * p) - 14 * Math.exp(-(((x - 50) / 14) ** 2))).toFixed(1)}vh`);
    } else {
        wall.style.removeProperty('--sun-x');
        wall.style.removeProperty('--sun-y');
    }
    paintSkySurface('wall');
}

const codeSel = document.getElementById('pv-code');
const timeSel = document.getElementById('pv-time');
codeSel.value = String(state.code);
timeSel.value = state.time;
codeSel.addEventListener('change', () => { state.code = Number(codeSel.value); render(); });
timeSel.addEventListener('change', () => { state.time = timeSel.value; render(); });
document.getElementById('pv-sky').addEventListener('click', () => { state.sky = !state.sky; render(); });

render();
window.__pvRender = (next) => { Object.assign(state, next); render(); };
// The live path: a new reading melts in and the greeting follows it in place (general view).
window.__pvShift = async (code) => {
    const { refreshGreetingsInPlace } = await import('./features/homeGreeting.js');
    const now = atTime(state.time);
    applySkyReading({ code, temp: 17, cloudCover: undefined, windSpeed: state.wind, windDirection: state.windDir }, { now: now.getTime(), sunrise: atTime('07:20').getTime(), sunset: atTime('20:30').getTime() });
    refreshGreetingsInPlace();
};
