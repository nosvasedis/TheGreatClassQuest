// Dev-only: the whole way from the loading screen into Home, with the app's own modules in the app's own order
// (app.js#openMainAppForTeacher) and made-up school data. tests/browser/home-arrival-smooth.test.mjs watches every frame of it.
//   ?cls=1 a class is open   ?late=0 no data after the first drawing   ?time=21:30   ?day=6 (a free day)
//   ?sky=1500 when the first live weather lands (ms after the lift-off)
//   ?wx=0 that weather (a WMO code; 3, overcast, without it)
//   ?low=1 the weak-laptop tier   Below 1024px it is the phone.
import { injectHTML } from '../templates/index.js';
import { stageLoadingPersonalization, playLoadingExit, setLoadingFilmCut } from '../templates/loading.js';
import * as state from '../state.js';
import { heroFromPreset } from '../features/heroArt/recipe.mjs';
import { updateDateTime, getActiveWeatherLocation } from '../utils.js';
import { applyLiveSky } from '../features/liveWeather.js';
import { playHeaderIntroWhenRevealed } from '../ui/headerClock.js';
import { applySubscriptionPreview } from '../utils/subscription.js';

const q = new URLSearchParams(location.search);
try { localStorage.removeItem('gcq-home-folds'); } catch { /* no storage */ }
if (q.get('low') === '1') Object.defineProperty(navigator, 'hardwareConcurrency', { value: 2 });
injectHTML();
document.getElementById('auth-screen')?.classList.add('hidden');
await import('../mobile/index.js');

const uid = 'pv-teacher'; const year = '2026-2027';
const dmy = (n = 0) => { const d = new Date(Date.now() + n * 86400000); return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`; };
const cls = (id, name, logo, questLevel, timeStart, timeEnd, mine) => ({ id, name, logo, questLevel, timeStart, timeEnd, scheduleDays: ['1', '2', '3', '4', '5'], schoolYearKey: year, createdBy: { uid: mine ? uid : 'other', name: mine ? 'Ms. Papadaki' : 'Mr. Reed' } });
const classes = [cls('c1', 'Sky Foxes', '🦊', 'A', '16:00', '17:00', true), cls('c2', 'River Owls', '🦉', 'B', '17:00', '18:00', true), cls('c3', 'Star Lions', '🦁', 'Junior B', '18:00', '19:00', true), cls('c4', 'Little Bears', '🐻', 'A', '17:00', '18:00', false)];
const names = ['Alex Vale', 'Maria Moss', 'Nikos Reed', 'Eleni Brook', 'Robin Hale', 'Sofia Lane', 'Zoe Marsh', 'Kostas Field'];
if (new URLSearchParams(location.search).get('many')) names.splice(0, names.length, ...Array.from({ length: Number(new URLSearchParams(location.search).get('many')) }, (_, i) => `${['Alex', 'Maria', 'Nikos', 'Eleni', 'Robin', 'Sofia', 'Zoe', 'Kostas', 'Iris', 'Petros', 'Dafne', 'Leo', 'Anna', 'Marko', 'Vera', 'Theo', 'Lydia', 'Stefanos', 'Nora', 'Pavlos', 'Rania', 'Orestis'][i % 22]} ${String.fromCharCode(65 + i)}`)); // ?many=20: a big class
// ?living=all|none|mix (the default): who has a Living Hero, who only a portrait, who not even that
const KINDS = ['fox', 'cat', 'dog', 'panda', 'bunny', 'lion', 'owl', 'penguin', 'otter', 'squirrel', 'robot', 'dinosaur', 'unicorn', 'yeti', 'alien']; const living = new URLSearchParams(location.search).get('living') || 'mix';
const painted = (i, more = '') => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="a"><stop stop-color="hsl(${i * 67} 80% 82%)"/><stop offset="1" stop-color="hsl(${i * 67 + 30} 55% 48%)"/></radialGradient></defs><rect width="100" height="100" fill="url(#a)"/><path d="M12 104q4-34 38-34t38 34z" fill="hsl(${i * 97} 60% 42%)"/><circle cx="50" cy="46" r="23" fill="hsl(28 60% ${58 + (i % 4) * 8}%)"/><path d="M25 46q-2-31 25-31t25 31q-9-17-25-17t-25 17" fill="hsl(${20 + i * 9} 45% ${20 + (i % 3) * 14}%)"/><circle cx="41" cy="47" r="3" fill="#321"/><circle cx="59" cy="47" r="3" fill="#321"/><path d="M42 56q8 7 16 0" stroke="#7a2c22" stroke-width="2.4" fill="none" stroke-linecap="round"/>${more}</svg>`)}`;
const looks = (i) => (living === 'all' || (living === 'mix' && i % 2) ? { livingHero: heroFromPreset(KINDS[i % KINDS.length]), avatar: painted(i, '<!--living-->'), livingPortrait: painted(i, '<!--living-->') } : i % 5 === 4 ? {} : { avatar: painted(i) });
const students = classes.flatMap((c) => names.map((name, i) => ({ id: `${c.id}-s${i}`, name, classId: c.id, schoolYearKey: year, activeSchoolYearKey: year, createdBy: c.createdBy, ...looks(i) })));
const monthKey = new Date().toISOString().slice(0, 7);
const scores = (more = 0) => students.map((s, i) => ({ id: s.id, monthlyStars: 6 + (i % 5) + more, totalStars: 30 + i + more, gold: 20 + i, schoolYearKey: year, lastMonthlyResetDate: `${monthKey}-01`, createdBy: s.createdBy }));
const award = (n) => ({ id: `a${n}`, studentId: students[n % 24].id, classId: students[n % 24].classId, teacherId: uid, reason: ['teamwork', 'creativity', 'respect', 'focus'][n % 4], stars: 1 + (n % 3), date: dmy(), schoolYearKey: year, createdBy: { uid } });

state.set('currentUserId', uid); state.set('currentUserRole', 'teacher'); if (new URLSearchParams(location.search).get('master')) state.set('teacherHero', { v: 1, gm: true, look: { outfit: 'story', hair: 'wavy', hairColour: 2, skin: 2, eye: 2, glasses: 'round_glasses', lash: true, cloth: 'wine', thing: new URLSearchParams(location.search).get('master') === 'book' ? 'book' : '', mood: 'happy' } }); // ?master=1: the teacher has a figure of their own
state.set('currentTeacherName', 'Ms. Papadaki'); state.set('schoolName', 'The Great Class Quest');
state.set('schoolYearState', { activeYearKey: year, rolloverStatus: 'active', openedAt: '2026-09-07' }); state.set('allSchoolYears', [{ id: year, startsAt: '2026-09-07' }]);
applySubscriptionPreview({ tier: 'elite' });
state.setAllSchoolClasses(classes); state.setAllTeachersClasses(classes.filter((c) => c.createdBy.uid === uid));
state.set('allStudents', students); state.set('allStudentScores', scores());
const event = (id, type, title) => ({ id, type, date: dmy(), title, details: { title }, schoolYearKey: year, createdBy: { uid } });
state.set('allQuestEvents', [event('e0', 'Vocabulary Vault', 'Vocabulary Vault')]);
if (q.get('cls') === '1') state.set('globalSelectedClassId', 'c2');

const log = (window.__pvLog = []);
const note = (what) => log.push([what, Math.round(performance.now())]);
const screen = document.getElementById('loading-screen');
setLoadingFilmCut('short');
stageLoadingPersonalization('Ms. Papadaki', 'teacher');

const [tabs, { renderHomeTab, initializeHeaderQuote }] = await Promise.all([import('../ui/tabs/index.js'), import('../features/home.js')]);
initializeHeaderQuote();
const app = document.getElementById('app-screen');
app.classList.remove('hidden');
app.classList.add('app-screen-in');
setTimeout(() => app.classList.remove('app-screen-in'), 500);
updateDateTime();
playHeaderIntroWhenRevealed(app.querySelector('header.gcq-sky-header'));
const ready = new Promise((resolve) => { document.addEventListener('home:rendered', resolve, { once: true }); });
renderHomeTab(); // the school's listeners draw Home first (db/listeners.js), then the app opens its tab
await tabs.showTab('about-tab');
await ready;
await new Promise((resolve) => requestAnimationFrame(resolve));
note('exit');
playLoadingExit(screen, { schoolName: 'The Great Class Quest', dayPart: 'afternoon', onHidden: () => note('hidden') });
window.addEventListener('gcq:lumi-home', () => note('settled'));
window.addEventListener('gcq:home-open', () => note('open'));

// What the school's listeners bring in while Lumi flies and while her light crosses Home (?late=0: nothing).
// Counted from the lift-off, so each lands in another part of the arrival, whatever the machine.
if (q.get('late') !== '0') {
    const fresh = (key, value) => { state.set(key, value); note(`data:${key}`); renderHomeTab(); };
    const parts = [
        [300, () => fresh('allAwardLogs', [0, 1, 2, 3].map(award))],
        [900, () => fresh('allStudentScores', scores(3))],
        [1500, () => fresh('allQuestAssignments', [{ id: 'q1', classId: 'c2', text: "Student's Book page 42, exercises 3 and 4.", createdAt: new Date(Date.now() - 86400000), schoolYearKey: year, createdBy: { uid } }])],
        [2150, () => fresh('allAdventureLogs', [{ id: 'l1', classId: 'c1', date: dmy(-1), title: 'The day of the lost word', text: 'The heroes opened their books. Maria found the lost word first.', hero: 'Maria Moss', heroStudentId: 'c1-s1', schoolYearKey: year, createdBy: { uid } }])],
        [2600, () => fresh('allStudentScores', scores(5))],
        [3100, () => fresh('allQuestEvents', [event('e0', 'Vocabulary Vault', 'Vocabulary Vault'), event('e1', '2x Star Day', 'Double stars')])],
        [Number(q.get('sky')) || (innerWidth < 1024 ? 1500 : 3050), () => { note('sky'); applyLiveSky({ code: Number(q.get('wx') ?? 3), temp: 14, hi: 17, lo: 9, windSpeed: 9, windDirection: 270, hours: [], location: getActiveWeatherLocation(), observedAt: Date.now() }); }],
        [3700, () => fresh('allAwardLogs', [0, 1, 2, 3, 4, 5, 6].map(award))]
    ];
    const start = () => parts.forEach(([ms, run]) => setTimeout(run, ms));
    const watch = new MutationObserver(() => { if (screen.classList.contains('loading-screen-exit')) { watch.disconnect(); note('liftoff'); start(); } });
    watch.observe(screen, { attributes: true, attributeFilter: ['class'] });
}
window.__pvReady = true;
