// Dev-only: Projector Mode as the app opens it, over the app's own Home, with invented pupils.
//   ?wall=1 opens the projector at once (add &still=1 to skip the flight)   ?show=class_quest puts that card on first
//   ?grid=all or ?grid=type,type draws the cards side by side   ?class=0 the whole school   ?tier=pro   ?low=1 a weak laptop
//   ?from=0&to=30 a slice of the grid   ?date=2026-11-18&time=17:25 the clock (projector-preview.html)
import { injectHTML } from '../templates/index.js';
import * as state from '../state.js';
import { applySubscriptionPreview } from '../utils/subscription.js';
import { heroFromPreset } from '../features/heroArt/recipe.mjs';
import { heroPicture } from '../features/heroArt/element.js';

const q = new URLSearchParams(location.search);
if (q.get('low') === '1') Object.defineProperty(navigator, 'hardwareConcurrency', { value: 2 });
['gcq_wall_history', 'gcq_wall_session', 'gcq_wall_memory'].forEach((key) => { if (!q.has('keep')) localStorage.removeItem(key); });
if (!q.has('keep')) localStorage.removeItem('gcq_wall_prefs');
injectHTML();
['auth-screen', 'loading-screen'].forEach((id) => document.getElementById(id)?.classList.add('hidden'));

const uid = 'pv-teacher'; const year = '2026-2027'; const now = new Date();
const at = (days, h = 11) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, h);
const dmy = (d) => `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const stamp = (d) => ({ seconds: d.getTime() / 1000, toMillis: () => d.getTime(), toDate: () => d });
const by = { uid, name: 'Ms. Papadaki' };

const cls = (id, name, logo, questLevel, timeStart, timeEnd) => ({ id, name, logo, questLevel, difficultyLevel: 2, timeStart, timeEnd, scheduleDays: ['1', '3', '5'], schoolYearKey: year, createdBy: by, dayTreasures: {} });
const main = { ...cls('c1', q.get('name') || 'Sky Foxes', '🦊', q.get('league') || 'B', '17:00', '18:30'),
    teamMaker: { date: dmy(now), teams: [['s0', 's1', 's2'], ['s3', 's4', 's5'], ['s6', 's7', 's8'], ['s9', 's10', 's11']] },
    pendingStarfalls: [{ id: 'p1', studentId: 's2', bonusAmount: 1, kind: 'shine', trialType: 'test' }, { id: 'p2', studentId: 's5', bonusAmount: 0.5, kind: 'growth', trialType: 'dictation' }] };
const classes = [main, cls('c2', 'River Owls', '🦉', 'A', '18:30', '19:30'), cls('c3', 'Star Dolphins', '🐬', 'C', '16:00', '17:00'), cls('c4', 'Little Lions', '🦁', 'Junior B', '15:00', '16:00')];
const names = ['Maria Papadopoulou', 'Nikos Georgiou', 'Eleni Dimitriou', 'Kostas Ioannou', 'Sofia Nikolaou', 'Giorgos Pappas', 'Anna Vlachou', 'Dimitris Karras', 'Katerina Lazarou', 'Yannis Michail', 'Ioanna Christou', 'Petros Alexiou'];
const looks = ['fox', 'princess', 'knight', 'robot', 'owl', 'wizard', 'cat', 'fairy'];
const paths = ['Guardian', 'Sage', 'Vanguard', 'Paladin', 'Guardian', 'Artificer', 'Scholar', 'Vanguard', 'Patron', 'Nomad', 'Sage', 'Guardian'];
const guilds = ['dragon_flame', 'grizzly_might', 'owl_wisdom', 'phoenix_rising'];
const born = (days) => { const d = at(-days); return `2015-${iso(d).slice(5)}`; };
const students = await Promise.all(names.map(async (name, i) => {
    const base = { id: `s${i}`, name, classId: 'c1', heroClass: paths[i], guildId: guilds[i % 4], activeSchoolYearKey: year, schoolYearKey: year, createdBy: by, birthday: born(i === 6 ? 0 : 9 + i * 23), nameday: i === 9 ? iso(now) : '' };
    if (!looks[i] || q.get('living') === '0') return base;
    const hero = heroFromPreset(looks[i]); const url = URL.createObjectURL(await heroPicture(hero, 512));
    return { ...base, avatar: url, livingPortrait: url, livingHero: hero };
}));
const others = classes.slice(1).flatMap((c, k) => Array.from({ length: 7 }, (_, i) => ({ id: `${c.id}s${i}`, name: names[(k * 4 + i) % 12], classId: c.id, guildId: guilds[i % 4], activeSchoolYearKey: year, schoolYearKey: year, createdBy: by })));
const month = `${iso(now).slice(0, 7)}-01`;
const { FAMILIAR_TYPES } = await import('../features/familiars.js');
const kinds = Object.keys(FAMILIAR_TYPES);
const seal = (id, days) => ({ [id]: { date: iso(at(days)), found: at(days).getTime() } });
const earned = [seal('four_winds', 1), seal('open_hand', 2), seal('wild_early_light', 0), {}, seal('oathkeeper', 4), seal('path_vanguard', 1), {}, seal('steadfast', 2)];
const scores = students.map((s, i) => ({ id: s.id, monthlyStars: 8 + i, totalStars: 88 + i * 3, gold: 40 + i * 7, goldYearKey: year, heroLevel: i % 5, schoolYearKey: year, lastMonthlyResetDate: month, createdBy: by, heroSeals: { earned: earned[i] || {} },
    familiar: i < 9 ? { typeId: kinds[i % kinds.length], state: i % 3 ? 'alive' : 'egg', level: 1 + (i % 4), starsAtPurchase: 60, hatchThreshold: 40 } : null }));
const moreScores = others.map((s, i) => ({ id: s.id, monthlyStars: 5 + (i % 9), totalStars: 40 + i, gold: 20 + i, goldYearKey: year, schoolYearKey: year, lastMonthlyResetDate: month, createdBy: by }));
const reasons = ['teamwork', 'creativity', 'respect', 'focus'];
const logs = students.flatMap((s, i) => reasons.map((reason, j) => { const d = at(j * 2, 17); return { id: `l${i}${j}`, classId: 'c1', studentId: s.id, teacherId: uid, reason, stars: 1 + ((i + j) % 3), note: i === 2 && j === 1 ? 'Shared her pencils without being asked' : '', date: dmy(d), createdAt: stamp(d), schoolYearKey: year, createdBy: by }; }));

state.set('currentUserId', uid); state.set('currentUserRole', 'teacher'); state.set('currentTeacherName', 'Ms. Papadaki'); state.set('schoolName', 'The Great Class Quest');
state.setSchoolYearState({ activeYearKey: year, rolloverStatus: 'active', openedAt: '2026-09-07' }); state.set('allSchoolYears', [{ id: year, startsAt: '2026-09-07' }]);
applySubscriptionPreview({ tier: q.get('tier') || 'elite' });
state.setAllSchoolClasses(classes); state.setAllTeachersClasses(classes);
state.setAllStudents([...students, ...others]); state.setAllStudentScores([...scores, ...moreScores]); state.setAllAwardLogs(logs);
state.set('allQuestBounties', [
    { id: 'b1', classId: 'c1', status: 'active', type: 'standard', title: 'Forty stars before Friday', currentProgress: 26, target: 40, reward: 'A story outside under the trees', createdAt: stamp(at(2)) },
    { id: 'qd', classId: 'c1', source: 'quiet_dragon', status: 'completed', type: 'standard', title: 'The Quiet Dragon: 12 calm minutes', reward: '2 Gold for every hero', quietDragon: { minutes: 12, gift: {}, heroes: 12 }, claimedAt: stamp(at(1)) }]);
state.set('allQuestEvents', [{ id: 'e2', classId: 'c1', type: 'special', status: 'scheduled', date: dmy(at(-3)), details: { title: 'Pyjama Reading Day', instructions: 'Bring a book, a blanket and a very quiet voice.' } }]);
state.set('allAttendanceRecords', [3, 8].map((i) => ({ id: `a${i}`, classId: 'c1', studentId: `s${i}`, date: dmy(now) })));
state.set('currentStoryData', { c1: { currentSentence: 'The lighthouse keeper whispered a secret to the smallest whale.', currentWord: 'whispered', storyAdditionsCount: 7 } });
state.set('allAdventureLogs', [2, 5, 7].map((d, i) => ({ id: `d${i}`, classId: 'c1', date: dmy(at(d)), hero: names[[4, 1, 7][i]], heroStudentId: `s${[4, 1, 7][i]}`, title: 'The gate of adjectives', text: 'Today we built a castle out of adjectives, and Sofia found the word that opened the last gate.', learnedToday: { words: ['lantern', 'whisper', 'harbour', 'brave'], grammar: ['past simple'] }, createdAt: stamp(at(d)), createdBy: by, schoolYearKey: year })));
state.set('reigningHero', students[4]);
state.set('todaysStars', { s5: { stars: 3 } });
state.set('allQuestAssignments', [{ id: 'q1', classId: 'c1', text: 'Read page 24 to someone at home and learn the six sea words.', createdAt: stamp(at(1)), createdBy: by }]);
state.set('allWrittenScores', []);
state.setAllGuildScores(Object.fromEntries(guilds.map((g, i) => [g, { guildName: g, totalStars: 100 - i * 10, sealedChapters: { m2026_10: { place: i + 1, crowns: [5, 3, 2, 1][i], perMember: 9 - i } }, chronicles: i === 0 ? { m2026_10: { lines: ['The Phoenix rose at dawn and never looked back.', 'Owls kept watch, wise and patient, a step behind.', 'And the Dragon promised fire for November.'] } } : {} }])));
state.setSchoolHolidayRanges([]);
if (q.get('class') !== '0') state.set('globalSelectedClassId', 'c1');
try { localStorage.setItem('gcq.heroDuels.v1', JSON.stringify({ c1: { v: 1, id: 'g1', classId: 'c1', dateKey: dmy(now), createdAt: Date.now(), heroes: students.map((s) => s.id), teams: null, rules: {}, points: { s0: 7, s1: 5, s2: 5, s3: 2 }, wins: { s0: 3, s1: 2, s2: 1, s3: 1 }, played: { s0: 4, s1: 3, s2: 3, s3: 2, s4: 2 }, duels: [{ n: 1, ids: ['s0', 's1'], winners: ['s0'], scores: {}, gains: {}, at: Date.now() }], current: null, finished: false } })); } catch { /* fine */ }

const app = document.getElementById('app-screen'); app.classList.remove('hidden');
const wall = await import('../ui/wallpaper.js');
window.__pv = { state, wall, students };
const { startHeroMoments } = await import('../ui/core/heroMoments.js');

if (q.has('grid')) {
    const { listKnownCardTypes } = await import('../ui/wallpaperDeck.mjs');
    const ids = { stu_spotlight: 's0', stu_funfact: 's4', recent_award: 'l20', log: 'd0', bday: 's6', name: 's9', top_student_monthly: 's11', top_student_daily: 's5' };
    let types = q.get('grid') === 'all' ? listKnownCardTypes() : q.get('grid').split(',');
    types = types.slice(Number(q.get('from') || 0), Number(q.get('to') || 999));
    app.remove();
    const grid = document.createElement('div'); grid.id = 'pv-grid';
    grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:34px;padding:40px;align-items:flex-start;background:linear-gradient(#79c1f0,#d9eefb);position:absolute;inset:0;overflow:auto';
    document.body.append(grid); const missing = [];
    for (const type of types) {
        const full = type.includes(':') || !ids[type] ? type : `${type}:${ids[type]}`; let card = null;
        try { card = await wall.hydrateWallpaperCard(full, state.get('globalSelectedClassId')); } catch (error) { console.error(type, error); }
        if (!card) { missing.push(type); continue; }
        const el = wall.buildSkyCardElement(card); el.style.cssText += ';position:relative;animation:none'; el.title = type;
        el.querySelectorAll('.js-count-up').forEach((n) => { n.textContent = Number(n.dataset.target).toLocaleString('en-GB'); });
        grid.append(el); const scenes = await import('../ui/wallpaperScenes.js'); await scenes.setStage(el, 9000);
    }
    window.__pvMissing = missing; console.log('No card:', missing.join(', '));
} else {
    const [tabs, { renderHomeTab, initializeHeaderQuote }] = await Promise.all([import('../ui/tabs/index.js'), import('../features/home.js')]);
    initializeHeaderQuote(); renderHomeTab(); await tabs.showTab('about-tab');
    document.getElementById('projector-mode-btn')?.addEventListener('click', () => wall.toggleWallpaperMode());
    document.getElementById('exit-wallpaper-btn')?.addEventListener('click', () => wall.toggleWallpaperMode());
    if (q.get('show')) (await import('../ui/wallpaperQueue.mjs')).queueProjectorCard(q.get('show'), state.get('globalSelectedClassId'));
    if (q.get('wall') === '1') { document.documentElement.requestFullscreen = undefined; await new Promise((r) => setTimeout(r, 900)); wall.toggleWallpaperMode(); }
    startHeroMoments();
}
window.__pvReady = true;
