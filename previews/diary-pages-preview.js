// Dev-only: the Adventure Log with made-up pages. See diary-pages-preview.vite.mjs.
// ?view=log (the real tab) | pictures (many days, painted flat) | live (one large living page)
//   [&league=Junior B][&n=3][&again=1][&draw=1][&shot=1]
import { appHTML } from '../templates/app/index.js';
import * as state from '../state.js';
import { heroFromPreset } from '../features/heroArt/recipe.mjs';
import { heroPicture } from '../features/heroArt/element.js';
import { planLivingPage } from '../features/livingPage/director.mjs';
import { applySubscriptionPreview } from '../utils/subscription.js';

const q = new URLSearchParams(location.search); const view = q.get('view') || 'log'; const league = q.get('league') || 'Junior B'; const $ = (id) => document.getElementById(id);
if (q.has('shot')) document.body.classList.add('pv-shot');
$('pv-toolbar').innerHTML = ['log', 'pictures', 'live'].map((v) => `<a href="?view=${v}">${v}</a>`).join('');
const year = '2026-2027'; const uid = 'pv-teacher';
const who = [['Maria', 'fairy'], ['Alex', 'knight'], ['Eleni', 'astronaut'], ['Nikos', 'dragon'], ['Sofia', 'unicorn'], ['Yannis', 'pirate'], ['Zoe', 'cat'], ['Dimitra', ''], ['Kostas', 'robot'], ['Anna', 'princess'], ['Petros', ''], ['Ioanna', 'scientist']];
const students = await Promise.all(who.map(async ([name, preset], i) => { const base = { id: `s${i}`, name: `${name} ${'KPSDMA'[i % 6]}.`, classId: 'c1', activeSchoolYearKey: year }; if (!preset) return base; const hero = heroFromPreset(preset); const avatar = URL.createObjectURL(await heroPicture(hero, 200)); return { ...base, livingHero: hero, avatar, livingPortrait: avatar }; }));
const cls = { id: 'c1', name: 'Junior B', logo: '🦉', questLevel: league, createdBy: { uid }, schoolYearKey: year, scheduleDays: ['1', '3', '5'], timeStart: '17:00', timeEnd: '18:00' };
const S = (items) => ({ items }); const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`; };
const page = (n, title, text, sections, words = [], more = {}) => ({ id: `log${n}`, classId: 'c1', date: day(n), schoolYearKey: year, createdBy: { uid, name: 'Teacher' }, entryMode: 'ai', generationStatus: 'ready', title, text, hero: students[n % 12].name, heroStudentId: `s${n % 12}`, keywords: words.slice(0, 3), highlights: [], totalStars: 14 + n, learnedToday: { words }, chroniclerContext: { version: 4, sections }, artworkStatus: 'ready', artworkSource: 'living', ...more });
export const logs = [
    page(0, 'The Day the Farm Came to Class', 'Maria opened her eyes wide when the cow and the horse joined our lesson. Alex and Eleni worked together to build a farm of English words, and Nikos made everyone laugh with his duck. By the end, our whole team could name every animal in the field.', { virtues: S([{ virtue: 'Teamwork', heroes: [{ name: 'Alex P.', stars: 2 }, { name: 'Eleni S.', stars: 1 }] }]) }, ['cow', 'horse', 'duck', 'sheep', 'carrot'], { note: 'Bring the animal cards again on Monday.' }),
    page(2, 'Round the Fire', 'We sat together at the Hero Campfire and shared our best moment. Sofia told us about the moon and the owl.', { campfire: S([{ ritual: 'Hero Campfire' }]) }, ['moon', 'owl']),
    page(4, 'Under the Waves', 'Today the class learned about the sea. We met a whale, a dolphin and an octopus, and Zoe wrote a brave sentence about a shark.', { learning: S([{ words: ['whale', 'dolphin', 'octopus'] }]) }, ['whale', 'dolphin', 'octopus', 'fish', 'boat']),
    page(5, 'A Test of Courage', 'The heroes wrote their test on Unit 4. Kostas checked every answer twice.', { assessments: S([{ kind: 'Test', title: 'Unit 4' }]) }, ['computer', 'phone']),
    page(7, 'Happy Birthday, Dimitra!', 'We sang for Dimitra and shared cake and juice. Everybody wrote a kind word.', { occasions: S([{ name: 'Dimitra' }]) }, ['cake', 'juice', 'gift']),
    page(9, 'Starfall!', 'A Starfall came down on our class while we were reading. Anna caught the brightest star.', { starfall: S([{ stars: 3 }]) }, ['telescope', 'planet']),
    page(11, 'The Torn Map', 'We played The Torn Map and found every missing piece.', { training: S([{ game: 'The Torn Map' }]) }, ['bridge', 'castle', 'key']),
    page(12, 'The Art of Words', 'Creativity filled the room. We painted a monster and gave it a name.', { virtues: S([{ virtue: 'Creativity', heroes: [{ name: 'Petros K.', stars: 1 }] }]) }, ['paint', 'robot', 'hat']),
    page(14, 'We Reached the Frozen Peaks', 'Our class arrived at a new realm today.', { realmArrival: S([{ realm: 'Frozen Peaks' }]) }, ['penguin', 'snowman']),
    page(16, 'In the Kitchen', 'We learned to order food in English. Pizza was the favourite.', { learning: S([{ words: ['pizza'] }]) }, ['pizza', 'soup', 'cheese', 'banana', 'cookie']),
    page(18, 'Our Own Story', 'In Story Weavers our dragon met a kind knight.', { stories: S([{ word: 'dragon' }]) }, ['dragon']),
    page(19, 'Quiz of the Week', 'The big quiz! The whole class shouted the answers.', { quiz: S([{ focus: 'Past simple' }]) }, ['clock']),
    page(21, 'Quiet Work', 'A calm day of focus. Everybody finished the page.', { virtues: S([{ virtue: 'Focus', heroes: [{ name: 'Ioanna A.', stars: 1 }] }]) }, []),
    page(23, 'Off to the City', 'We learned how to give directions in town: turn left at the school, go past the shop.', { learning: S([{ words: ['bus'] }]) }, ['bus', 'school', 'shop', 'car', 'bicycle']),
    page(25, 'Ceremony of the Month', 'We celebrated our month with a grand ceremony.', { ceremonies: S([{ title: 'Ceremony' }]) }, ['trophy']),
    page(26, 'A Kind Day', 'Respect was everywhere. Yannis helped a friend with a hard word.', { virtues: S([{ virtue: 'Respect', heroes: [{ name: 'Yannis P.', stars: 1 }] }]) }, ['flower', 'tree', 'bee'])
];
// ?learn=full | homework | words | one | long : what the newest page says under its picture
const LEARN = {
    homework: { items: [['homework', 'Next quest: 1. Gram. Book: revision irregular verbs! 2. Stud. Book p.25 neighborhood project! 3. REVISION Unit 1 (all elabs)! MERRY']], words: [] },
    words: { items: [], words: ['cow', 'horse', 'duck', 'sheep'] },
    one: { items: [['quiz', 'Present Perfect']], words: [] },
    full: { items: [['quiz', 'Present Perfect'], ['story', 'Word of the Day: luminous'], ['council', 'We talked about: my favourite animal'], ['trial', 'Dictation: Animals'], ['homework', 'Next quest: Workbook page 42, exercises 1 and 2']], words: ['cow', 'horse', 'duck', 'luminous', 'have you ever'] },
    long: { items: [['quiz', 'Present Perfect'], ['map', 'Riddle we solved: What has four legs in the morning, two legs at noon and three legs in the evening?'], ['story', 'Word of the Day: luminous'], ['council', 'We talked about: my favourite animal'], ['hoard', 'Treasures we named: lantern, compass, rope, key'], ['quest', 'Vocabulary Vault: delicious, spicy, sour'], ['trial', 'Test: Unit 3 Past Simple'], ['teacher', 'Describing people with adjectives'], ['homework', 'Next quest: 1. Γραμματική σελ. 12 2. Λεξιλόγιο 3. Student Book p.25']], words: ['delicious', 'spicy', 'sour', 'lantern', 'compass', 'rope', 'unforgettable', 'neighbourhood'] }
}[q.get('learn')];
if (LEARN) logs[0].learnedToday = { words: LEARN.words, items: LEARN.items.map(([source, label]) => ({ source, label })) };
state.set('schoolYearState', { activeYearKey: year, rolloverStatus: 'active', openedAt: '2026-09-07' }); state.set('allSchoolYears', [{ id: year, startsAt: '2026-09-07' }]);
state.setAllTeachersClasses([cls]); state.setAllSchoolClasses([cls]); state.set('globalSelectedClassId', 'c1'); state.set('allStudents', students); state.set('allStudentScores', students.map((s, i) => ({ id: s.id, totalStars: 9 + i, monthlyStars: 3 }))); state.set('currentUserId', uid); state.set('currentUserRole', 'teacher');
const recent = []; [...logs].reverse().forEach((log) => { log.livingPage = planLivingPage(log, { students, league, recent: recent.slice(-3), again: Number(q.get('again')) || 0 }); recent.push(log.livingPage); });
window.__pv = { logs, students, state }; applySubscriptionPreview({ tier: 'elite' });

if (view === 'pictures') {
    const { paintPage } = await import('../features/livingPage/painter.js'); const root = $('app-root'); root.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:8px'; const times = [];
    for (const log of logs) { const t = performance.now(); const cv = await paintPage(log.livingPage, { width: 900 }); times.push(Math.round(performance.now() - t)); cv.style.width = '100%'; const box = document.createElement('div'); box.style.cssText = 'font:600 12px Fredoka'; box.append(cv, `${log.title} · ${log.livingPage.beat} · ${log.livingPage.place} · ${log.livingPage.shot}`); root.append(box); } window.__times = times;
} else if (view === 'live') {
    const { raisePage } = await import('../features/livingPage/stage.js'); const log = logs[Number(q.get('n')) || 0]; const host = document.createElement('div'); host.className = 'lp'; host.style.cssText = 'width:min(94vw,136vh);margin:10px auto'; $('app-root').append(host); window.__page = raisePage(host, log.livingPage, { names: (id) => students.find((s) => s.id === id)?.name || '', draw: q.has('draw') }); await window.__page.ready;
} else {
    const { paintPageUrl } = await import('../features/livingPage/painter.js'); if (view === 'log') { for (const log of logs.slice(0, Number(q.get('paint')) || 5)) log.imageUrl = await paintPageUrl(log.livingPage); logs.slice(Number(q.get('paint')) || 5).forEach((log) => { log.imageUrl = logs[1].imageUrl; }); } state.set('allAdventureLogs', logs);
    await Promise.all(['quest_header', 'diary_book', 'diary_learned', 'adventure_diary', 'diary_words', 'diary_log'].map((n) => import(`../styles/${n}.css`)));
    $('app-root').innerHTML = appHTML; $('app-screen').classList.remove('hidden'); document.querySelectorAll('.app-tab').forEach((t) => t.classList.toggle('hidden', t.id !== 'adventure-log-tab')); const { renderAdventureLogTab } = await import('../ui/tabs/log.js'); await renderAdventureLogTab();
    if (view === 'attendance') { // ?view=attendance&look=month
        const { attendanceModalsHTML } = await import('../templates/modals/attendance.js'); document.body.insertAdjacentHTML('beforeend', attendanceModalsHTML);
        state.set('allAttendanceRecords', [[1, '02'], [4, '02'], [2, '09'], [1, '16'], [6, '21'], [3, '23']].map(([n, d], i) => ({ id: 'a' + i, classId: 'c1', studentId: students[n].id, date: `${d}-12-2026` })));
        const { openAttendanceChronicle } = await import('../ui/modals/attendance.js'); await openAttendanceChronicle('c1'); if (q.get('look')) document.querySelector(`[data-ar-look="${q.get('look')}"]`).click();
    }
}
window.__pvReady = true;
