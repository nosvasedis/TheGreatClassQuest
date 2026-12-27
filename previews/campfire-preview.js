// Local preview of the Campfire scene, its veil and its hearth with made-up children. Nothing is saved.
// ?stage=kindling|words|talk|promises|sky|rise|glow|sleep|gaze|veil|entry|oaths & n=6 & league=A & tier=low & still=1 & empty=1 & plain=1
import { openCampfireScene } from '../features/campfire/campfireScene.js';
import { buildCampfireScript } from '../features/heroCampfireCore.mjs';
import { getLeagueBand } from '../features/languageScaffolds.mjs';
import { campfireChipMarkup, campfireHomePillMarkup, oathsButtonMarkup } from '../features/campfireEntry.js';
import { showCampfireVeil } from '../features/campfire/campfireVeil.js';

const q = new URLSearchParams(location.search), stage = q.get('stage') || 'kindling', league = q.get('league') || 'A', date = '2026-12-16';
const NAMES = ['Maria Vale', 'Alex Pine', 'Eleni Frost', 'Nikos Reed', 'Iris Stone', 'Leo Marsh', 'Anna Brook', 'Petros Hill', 'Zoe Winter', 'Orion Lake', 'Daphne Bloom', 'Theo Oak', 'Lydia Fern', 'Markos Bay', 'Ariadne Snow', 'Philip Dale', 'Ismini Rose', 'Jason Field', 'Kallia Moss', 'Stathis Cliff'];
const GUILDS = ['dragon_flame', 'owl_wisdom', 'grizzly_might', 'phoenix_rising'];
const face = (i) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="hsl(${i * 47} 62% 78%)"/><path d="M8 64q24-34 48 0z" fill="hsl(${i * 47 + 40} 55% 46%)"/><circle cx="32" cy="29" r="15" fill="${['#f6cfae', '#d9a27a', '#a8744f', '#f1c49c'][i % 4]}"/><path d="M16 27q2-18 16-18t16 18q-8-8-16-8t-16 8z" fill="${['#3b2418', '#8a4b20', '#20160f', '#c98f3a'][i % 4]}"/><circle cx="27" cy="30" r="1.8"/><circle cx="37" cy="30" r="1.8"/><path d="M27 35q5 5 10 0" fill="none" stroke="#7a3b2a" stroke-width="1.8"/></svg>`)}`;
const students = NAMES.slice(0, Number(q.get('n')) || 10).map((name, i) => ({ id: 's' + i, name, guildId: GUILDS[i % 4], avatar: i % 5 === 4 ? '' : face(i) }));
const TEXTS = [['speak', 'I share one idea in English in every lesson.'], ['words', 'I use two new words in sentences that are mine.'], ['habit', 'I pack my bag and check the timetable the night before.'], ['write', 'I check my work for capitals and full stops before I hand it in.'], ['virtue', 'I help our group finish together.'], ['read/listen', 'I read a page aloud and say what happened.']];
const oaths = q.get('empty') ? [] : students.slice(0, Number(q.get('oaths')) || Math.min(6, students.length)).map((s, i) => ({
    id: 'o' + i, studentId: s.id, status: 'active', category: TEXTS[i % 6][0], text: TEXTS[i % 6][1], startDate: '2026-12-02', dueDate: '2027-01-13', target: { kind: 'manual', count: 3, reason: '' },
    checkIns: i === 1 ? ['2026-12-09', '2026-12-11'].map((d) => ({ date: d, mood: 'flame' })) : i % 2 ? [{ date: '2026-12-09', mood: 'flame' }] : [],
    evidence: i === 1 ? [{ kind: 'manual', label: 'Shared an idea', date: '2026-12-04', refId: 'm1' }] : []
}));
if (!q.get('empty')) TEXTS.forEach(([category], k) => { for (let i = 0; i < 3 - (k % 3); i++) oaths.push({ id: `k${k}${i}`, studentId: students[(k + i) % students.length].id, status: 'kept', category, legendLine: 'Kept a promise: ' + TEXTS[k][1], keptAt: { seconds: 1e9 + k * 10 + i } }); });

if (stage === 'veil') { const v = showCampfireVeil({ held: Boolean(q.get('held')) }); setTimeout(() => v.step(q.get('step') || 'seats'), 700); window.__veil = v; }
else if (stage === 'entry') {
    document.body.style.background = '#fbf6ea';
    const row = (html) => `<div class="al-primary-actions" style="max-width:520px;margin:18px auto"><div class="campfire-entry">${html}</div></div>`;
    document.getElementById('app-screen').innerHTML = row(campfireChipMarkup({ igniting: true }) + oathsButtonMarkup({ ready: 2 })) + row(campfireChipMarkup({ line: 'The last fire before the Christmas holidays' })) + row(campfireChipMarkup({ held: true })) +
        `<div style="display:flex;gap:10px;justify-content:center;padding:20px;background:#fbcf9d">${campfireHomePillMarkup()}${campfireHomePillMarkup({ held: true })}</div>`;
} else if (stage === 'oaths') {
    // The Ember Oaths window on the same children; every save stays in this page.
    const state = await import('../state.js'), { addOathCheckIn, createOathDraft } = await import('../features/emberOathCore.mjs');
    const { openOathBoard } = await import('../ui/modals/emberOaths.js');
    state.set('allTeachersClasses', [{ id: 'c1', name: 'Starlight A', questLevel: league, scheduleDays: ['1', '3', '5'] }]);
    state.set('allStudents', students.map((s) => ({ ...s, classId: 'c1' })));
    const find = (id) => oaths.find((o) => o.id === id);
    await openOathBoard('c1', { preview: { api: {
        oathContext: () => ({ teacherId: 'me', schoolYearKey: '2026-2027' }), loadEmberOaths: async () => oaths.map((o) => ({ ...o })), ensureEmberOathsListener() {},
        createEmberOath: async (tpl, o) => { const oath = { id: 'n' + oaths.length, ...createOathDraft(tpl, { classId: 'c1', teacherId: 'me', schoolYearKey: '2026-2027', date, studentId: o.studentId, text: o.text }) }; oaths.push(oath); return oath; },
        checkInEmberOath: async (id, mood, { date: on = date } = {}) => { const o = find(id); o.checkIns = addOathCheckIn(o, mood, on); return { ...o }; },
        addEmberEvidence: async (id, label) => { find(id).evidence.push({ kind: 'manual', label, date, refId: 'm' + label }); },
        getOathFacts: async () => ({ awards: [], writtenScores: [], quizzes: [], today: date }),
        keepEmberOath: async (id) => Object.assign(find(id), { status: 'kept', legendLine: 'Kept a promise.', keptAt: { seconds: Date.now() / 1000 } }),
        releaseEmberOath: async (id) => { find(id).status = 'released'; }
    } } });
} else {
    const words = [['lantern', 'I carry a lantern at night.'], ['explore', 'We explore the forest.'], ['curious', 'A curious cat opens the box.'], ['storm', 'The storm was very loud.'], ['brave', 'She was brave on the stage.']].map(([w, example]) => ({ w, example, pos: 'n' }));
    const script = buildCampfireScript({ league, date, words, kinds: ['quiz', 'words'], presentIds: students.map((s) => s.id), recentQuestionKeys: [] });
    script.readyOathIds = q.get('empty') ? [] : ['o1'];
    const moments = q.get('plain') ? [] : [['🏆', 'We played the Quiz of the Week'], ['📖', 'Our story met the word “lantern”'], ['🤝', 'We worked as a team'], ['🎨', 'We had new ideas']].map(([icon, text]) => ({ icon, text }));
    const scene = openCampfireScene({
        session: { id: 'p', classId: 'c1', date, league, band: getLeagueBand(league), status: 'lit', script, heroStudentId: 's0', stars: 15, starsToday: 15, day: { moments, wordsFrom: q.get('plain') ? 'league' : 'today', wordTopic: 'Weather and seasons' } },
        students, oaths, preview: true, day: { today: date, meets: true, prev: '2026-12-11', next: '2026-12-18', kind: 'lesson', name: '' },
        performance: { ...(q.get('tier') ? { tier: q.get('tier') } : {}), ...(q.get('still') ? { reducedMotion: true } : {}) }
    });
    window.__scene = scene;
    const press = (sel) => scene.element.querySelector(sel)?.click(), later = (fn, ms) => setTimeout(fn, ms);
    if (stage !== 'kindling') scene.goTo({ talk: 'talk', pick: 'talk', promises: 'promises', check: 'promises', rise: 'promises', sky: 'promises', glow: 'glow', sleep: 'sleep', gaze: 'talk', words: 'words' }[stage] || stage);
    if (stage === 'pick') later(() => press('[data-pick]'), 600);
    if (stage === 'check') later(() => press('[data-mood=flame]'), 900);
    if (stage === 'rise') { later(() => press('[data-focus=s1]'), 500); later(() => press('[data-keep]'), 1000); }
    if (stage === 'sky') students.forEach((s, i) => { later(() => press(`[data-focus=s${i}]`), 300 + i * 60); later(() => press('[data-mood=candle]'), 330 + i * 60); });
    if (stage === 'glow' && q.get('mood')) later(() => press(`[data-mood=${q.get('mood')}]`), 600);
    if (stage === 'gaze') later(() => press('[data-action=telescope]'), 500);
}
