// Dev-only: every tab's header where it lives, under the app's sky and its gold cord. No Firebase.
// /tab-headers-preview.html?tab=quest|hero|market|guild|award|log|scroll|calendar|training
//   [&time=22:30][&peek=1][&league=Junior A][&frozen=1][&whole=1][&lite=1][&shot=1]
import '../styles/league_controls.css';
import '../styles/quest_header.css';
import '../styles/team_quest_cards.css';
import '../styles/hero_board.css';
import '../styles/guild_hall.css';
import '../styles/mystic_market.css';
import '../styles/quest_almanac.css';
import '../styles/scholar_study.css';
import '../styles/training_grounds.css';
import '../styles/diary_book.css';
import '../styles/award_stars.css';
import '../styles/award_board.css';
import '../styles/award_charms.css';
import { appHTML } from '../templates/app/index.js';
import * as state from '../state.js';
import * as constants from '../constants.js';
import { applySkyReading } from '../features/skyWeatherStage.js';
import { paintHeaderDateTime } from '../ui/headerClock.js';
import { monthSprigSvg } from '../features/questArt/mapTitle.mjs';
import { setQuestHeaderLeague, setQuestHeaderMonth } from '../ui/tabs/questHeader.mjs';
import { dressMarketFront } from '../ui/core/marketView.mjs';
import { buildAwardSkySummaryHtml } from '../features/awardCloudCard.mjs';
import { renderGuildsTab } from '../ui/tabs/guilds.js';
import { renderTrainingGrounds } from '../features/trainingGrounds.js';
import { chapterKeyFor } from '../features/guildScoringCore.js';

const TABS = {
    quest: 'class-leaderboard-tab', hero: 'student-leaderboard-tab', market: 'shop-tab', guild: 'guilds-tab', award: 'award-stars-tab',
    log: 'adventure-log-tab', scroll: 'scholars-scroll-tab', calendar: 'calendar-tab', training: 'reward-ideas-tab'
};
const q = new URLSearchParams(location.search);
const name = TABS[q.get('tab')] ? q.get('tab') : 'quest';
const $ = (id) => document.getElementById(id);
const text = (id, value) => { if ($(id)) $(id).textContent = value; };

if (q.has('shot')) document.body.classList.add('pv-shot');
if (q.has('lite')) document.documentElement.classList.add('gcq-perf-low');
$('app-root').innerHTML = appHTML;
$('app-screen').classList.remove('hidden');
if (window.innerWidth < 1024) {
    await import('../mobile/styles/mobile.css');
    const { injectMobileShells } = await import('../mobile/templates.js');
    document.body.classList.add('gcq-mobile');
    injectMobileShells();
}
$('pv-toolbar').innerHTML = Object.keys(TABS).map((t) => `<a href="?tab=${t}">${t}</a>`).join('') + `<a href="?tab=${name}&time=22:30">night</a>`;
document.querySelectorAll('.nav-button').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === TABS[name]);
    b.addEventListener('click', () => { const to = Object.keys(TABS).find((k) => TABS[k] === b.dataset.tab); if (to) location.search = `?tab=${to}`; });
});

const [h, m] = (q.get('time') || '10:20').split(':').map(Number);
const at = (hh, mm) => new Date(2026, 11, 14, hh, mm);
const scene = applySkyReading({ code: 1, temp: 14, windSpeed: 9, windDirection: 270, hours: [] }, { now: at(h, m).getTime(), sunrise: at(7, 20).getTime(), sunset: at(17, 30).getTime() });
document.body.classList.toggle('night-mode', scene.isNight);
document.querySelector('.gcq-sky-header').classList.toggle('header-night', scene.isNight);
paintHeaderDateTime(at(h, m));

document.querySelectorAll('.app-tab').forEach((t) => t.classList.toggle('hidden', t.id !== TABS[name]));

// ── made-up class, students and guild race ──
const year = '2026-2027';
const cls = { id: 'c1', name: 'Junior B', logo: '🦉', questLevel: 'Junior B', trainingGrounds: { hoard: { game: 'hoard', rounds: 5, pieces: 3, keepsakeIndex: 1, lastCountedDate: '2026-11-28', log: [], shelf: [], used: [], spoiled: [], current: [] } } };
const names = ['Maria', 'Alex', 'Eleni', 'Nikos', 'Sofia', 'Yannis', 'Zoe', 'Dimitra', 'Kostas', 'Anna', 'Petros', 'Ioanna'];
const students = []; const scores = []; const docs = {};
['dragon_flame', 'grizzly_might', 'owl_wisdom', 'phoenix_rising'].forEach((gid, gi) => {
    const members = {}; const memberGlory = {}; let glory = 0;
    names.slice(0, 6 + gi).forEach((n, i) => {
        const id = `pv_${gid}_${i}`;
        students.push({ id, name: `${n} ${'ABCD'[gi]}.`, classId: 'c1', guildId: gid, activeSchoolYearKey: year });
        scores.push({ id, totalStars: 9 + i, monthlyStars: 3, activeSchoolYearKey: year });
        memberGlory[id] = 20 + i; members[id] = 4 + ((i + gi) % 4); glory += members[id];
    });
    docs[gid] = { id: gid, guildId: gid, activeSchoolYearKey: year, memberGloryYear: year, memberGlory, totalGlory: 300, chapters: { [chapterKeyFor(new Date())]: { glory, members, standards: [] } }, sealedChapters: {} };
});
state.set('schoolYearState', { activeYearKey: year, rolloverStatus: q.has('frozen') ? 'september_setup' : 'active', openedAt: '2026-09-07' });
state.set('allSchoolYears', [{ id: year, startsAt: '2026-09-07' }]);
state.setAllTeachersClasses([cls]);
state.setAllSchoolClasses([cls]);
state.set('globalSelectedClassId', 'c1');

// ── each header's live parts ──
const league = q.get('league') || 'Junior B';
const peek = q.has('peek');
[['quest-month-name', 'leaderboard-league-picker-btn', 'leaderboard-league-match-btn'], ['hero-month-name', 'student-leaderboard-league-picker-btn', 'student-leaderboard-league-match-btn']].forEach(([month, pick, home]) => {
    setQuestHeaderMonth($(month), 'December', monthSprigSvg('december'));
    setQuestHeaderLeague($(pick), constants.getQuestLeagueDefinition(league)?.pickerIcon);
    $(pick).querySelector('.league-bar__pick-name').textContent = league;
    $(pick).classList.toggle('is-peeking', peek);
    $(home).classList.toggle('hidden', !peek);
});
['open-prodigy-btn', 'open-trophy-room-btn', 'hall-of-heroes-btn', 'log-adventure-btn'].forEach((id) => { $(id).disabled = false; });
document.querySelectorAll('.qh-switch').forEach((seg) => seg.querySelectorAll('.qh-switch__btn').forEach((btn, i) => btn.addEventListener('click', () => {
    seg.style.setProperty('--seg-i', String(i));
    seg.querySelectorAll('.qh-switch__btn').forEach((b, j) => b.classList.toggle('is-active', i === j));
})));
$('class-leaderboard-list').innerHTML = $('student-leaderboard-list').innerHTML = '<div class="pv-fake"></div>';

text('calendar-month-year', 'December 2026');
$('calendar-today-btn').classList.toggle('hidden', !peek);
const head = $('scroll-head-class');
head.querySelector('[data-ss-head="logo"]').textContent = '🦉';
head.querySelector('[data-ss-head="name"]').textContent = 'Junior B';
head.querySelector('[data-ss-head="note"]').textContent = '14 scholars';
document.querySelectorAll('#scholars-scroll-tab [data-ss-action]').forEach((b) => { b.disabled = false; });
$('adventure-log-month-name').textContent = 'December 2026';

if (name === 'market') dressMarketFront({ date: at(12, 0), monthLabel: 'December', collection: 'Chestnut Fire' });
if (name === 'guild') { state.set('allStudents', students); state.set('allStudentScores', scores); state.setAllGuildScores(docs); renderGuildsTab(); }
if (name === 'training') renderTrainingGrounds();
if (name === 'award') {
    $('app-screen').classList.add('award-sky-active');
    const heroes = students.slice(0, 14).map((s, i) => ({ id: s.id, name: s.name, stars: 1, status: q.has('whole') || i % 3 === 0 ? 'shining' : i === 7 ? 'away' : 'waiting' }));
    const sum = $('award-sky-summary');
    sum.innerHTML = buildAwardSkySummaryHtml({ heroes, starsToday: 8 });
    sum.classList.remove('hidden');
    sum.closest('.aw-board').classList.toggle('is-whole', q.has('whole'));
    $('open-teacher-boon-btn').classList.remove('hidden');
    $('award-stars-student-list').innerHTML = '<div class="pv-fake"></div>';
}
window.__pvReady = true;
